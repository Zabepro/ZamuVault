import {
  AppWindow, ArrowRight, ArrowUp, CloudDownload, Compass, FileChartColumn, FolderSearch, Globe2, KeyRound, Lock, MessageSquarePlus, Power,
  Settings2, ShieldCheck, Timer, X, type LucideIcon,
} from 'lucide-react';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { answer, leadAndRest, replyFor, starters, type AssistantReply, type AssistantSuggestion } from '../shared/assistant/engine';
import type { AssistantAction, AssistantContext, AssistantTopic } from '../shared/assistant/knowledge';
import { DICTIONARIES, type Dictionary } from '../shared/i18n';
import type { Language } from '../shared/types';
import { BuddyAvatar, BuddyGreeting, prefersReducedMotion } from './BuddyFace';

const TOPIC_ICONS: Record<AssistantTopic, LucideIcon> = {
  general: Compass,
  shift: Timer,
  files: FolderSearch,
  apps: AppWindow,
  browsers: Globe2,
  lock: Lock,
  pin: KeyRound,
  reports: FileChartColumn,
  updates: CloudDownload,
  startup: Power,
  privacy: ShieldCheck,
  settings: Settings2,
};

function Suggestions({ items, onAsk }: { items: AssistantSuggestion[]; onAsk: (item: AssistantSuggestion) => void }) {
  return (
    <div className="zv-chat-chips">
      {items.map((item) => {
        const Icon = TOPIC_ICONS[item.topic];
        return (
          <button key={item.id} type="button" className="zv-chat-chip" onClick={() => onAsk(item)}>
            <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
            {item.question}
          </button>
        );
      })}
    </div>
  );
}

type Message =
  | { id: number; from: 'user'; text: string }
  | { id: number; from: 'assistant'; reply: AssistantReply; streaming: boolean };

// ── Answer markup: paragraphs, "- " bullets, "1. " steps, **bold** and `code` ───────────────────
type Inline = { text: string; bold?: boolean; code?: boolean };
type Block = { kind: 'p'; parts: Inline[] } | { kind: 'ul' | 'ol'; items: Inline[][] };

function parseInline(line: string): Inline[] {
  const parts: Inline[] = [];
  const pattern = /\*\*(.+?)\*\*|`(.+?)`/g;
  let last = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: line.slice(last, match.index) });
    parts.push(match[1] !== undefined ? { text: match[1], bold: true } : { text: match[2], code: true });
    last = match.index + match[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last) });
  return parts;
}

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of text.split(/\n{2,}/)) {
    const lines = chunk.split('\n').filter(Boolean);
    if (lines.length && lines.every((line) => line.startsWith('- '))) {
      blocks.push({ kind: 'ul', items: lines.map((line) => parseInline(line.slice(2))) });
    } else if (lines.length && lines.every((line) => /^\d+\.\s/.test(line))) {
      blocks.push({ kind: 'ol', items: lines.map((line) => parseInline(line.replace(/^\d+\.\s/, ''))) });
    } else {
      blocks.push({ kind: 'p', parts: parseInline(lines.join(' ')) });
    }
  }
  return blocks;
}

function blockLength(blocks: Block[]): number {
  const count = (parts: Inline[]) => parts.reduce((sum, part) => sum + part.text.length, 0);
  return blocks.reduce((sum, block) => sum + (block.kind === 'p' ? count(block.parts) : block.items.reduce((s, item) => s + count(item), 0)), 0);
}

/** Renders the answer, showing only its first `limit` characters while it is being "written". */
function RichText({ blocks, limit, caret = false }: { blocks: Block[]; limit: number; caret?: boolean }) {
  let left = limit;
  let caretPlaced = !caret;
  const caretNode = (key: string) => <span key={key} className="zv-assistant-caret" aria-hidden="true" />;
  const inline = (parts: Inline[], key: string): ReactNode[] => {
    const out: ReactNode[] = [];
    parts.forEach((part, index) => {
      if (left <= 0) return;
      const text = part.text.slice(0, left);
      left -= text.length;
      const k = `${key}-${index}`;
      if (part.bold) out.push(<strong key={k} className="font-semibold text-ink">{text}</strong>);
      else if (part.code) out.push(<code key={k} className="zv-assistant-code">{text}</code>);
      else out.push(<span key={k}>{text}</span>);
      // Keep the caret on the same line as the last letter written.
      if (left <= 0 && !caretPlaced) {
        caretPlaced = true;
        out.push(caretNode(`${k}-caret`));
      }
    });
    return out;
  };

  const nodes: ReactNode[] = [];
  blocks.forEach((block, index) => {
    if (left <= 0) return;
    if (block.kind === 'p') {
      nodes.push(<p key={index}>{inline(block.parts, `p${index}`)}</p>);
      return;
    }
    const items: ReactNode[] = [];
    block.items.forEach((item, itemIndex) => {
      if (left <= 0) return;
      items.push(<li key={itemIndex}>{inline(item, `l${index}-${itemIndex}`)}</li>);
    });
    nodes.push(block.kind === 'ul'
      ? <ul key={index} className="zv-assistant-list">{items}</ul>
      : <ol key={index} className="zv-assistant-steps">{items}</ol>);
  });
  if (!caretPlaced) nodes.push(caretNode('caret-end'));
  return <>{nodes}</>;
}

function AssistantBubble({
  message,
  dict,
  last,
  onDone,
  onAsk,
  onAction,
}: {
  message: Extract<Message, { from: 'assistant' }>;
  dict: Dictionary;
  /** Suggestions are only offered under the newest answer. */
  last: boolean;
  onDone: (id: number) => void;
  onAsk: (item: AssistantSuggestion) => void;
  onAction: (action: AssistantAction) => void;
}) {
  const { reply } = message;
  // Labels follow the language the answer is written in, not the UI language.
  const a = (DICTIONARIES[reply.lang] ?? dict).assistant;
  const { lead, rest } = useMemo(
    () => (reply.whole ? { lead: reply.text, rest: '' } : leadAndRest(reply.text)),
    [reply.whole, reply.text],
  );
  const [expanded, setExpanded] = useState(false);
  const blocks = useMemo(() => parseBlocks(lead), [lead]);
  const restBlocks = useMemo(() => parseBlocks(rest), [rest]);
  const total = useMemo(() => blockLength(blocks), [blocks]);
  const [shown, setShown] = useState(message.streaming ? 0 : total);

  useEffect(() => {
    if (!message.streaming) return;
    if (prefersReducedMotion()) {
      setShown(total);
      onDone(message.id);
      return;
    }
    // Writes the answer at a natural pace: under a second for a typical answer.
    const step = Math.max(3, Math.ceil(total / 50));
    let written = 0;
    const timer = window.setInterval(() => {
      written = Math.min(total, written + step);
      setShown(written);
      if (written >= total) {
        window.clearInterval(timer);
        onDone(message.id);
      }
    }, 16);
    return () => window.clearInterval(timer);
  }, [message.streaming, message.id, total, onDone]);

  const finished = shown >= total;

  return (
    <li className="zv-chat-answer">
      <BuddyAvatar size={30} />
      <div className="min-w-0 flex-1">
        <div className="zv-assistant-text">
          <RichText blocks={blocks} limit={shown} caret={!finished} />
          {expanded && <RichText blocks={restBlocks} limit={Infinity} />}
        </div>
        {finished && ((rest && !expanded) || reply.action) && (
          <div className="zv-chat-actions">
            {reply.action && (
              <button type="button" className="zv-chat-go" onClick={() => onAction(reply.action!)}>
                {reply.action.label}
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </button>
            )}
            {rest && !expanded && (
              <button type="button" className="zv-chat-more" onClick={() => setExpanded(true)}>{a.more}</button>
            )}
          </div>
        )}
        {finished && last && reply.related.length > 0 && (
          <Suggestions items={reply.related.slice(0, reply.entryId ? 2 : 3)} onAsk={onAsk} />
        )}
      </div>
    </li>
  );
}

/**
 * The ZamuVault Assistant: answers questions about every part of ZamuVault, in Kiswahili or
 * English, from knowledge built into the app. It never sends anything online and it only opens
 * places in the app; it never changes a setting by itself.
 */
export function AssistantPanel({
  dict,
  lang,
  open,
  context,
  onOpenChange,
  onAction,
}: {
  dict: Dictionary;
  lang: Language;
  open: boolean;
  context: AssistantContext;
  onOpenChange: (open: boolean) => void;
  onAction: (action: AssistantAction) => void;
}) {
  const a = dict.assistant;
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const contextRef = useRef(context);
  contextRef.current = context;
  const busy = thinking || messages.some((message) => message.from === 'assistant' && message.streaming);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [open]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (messages.length === 0) {
      list.scrollTop = 0;
      return;
    }
    const follow = () => list.scrollTo({ top: list.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    follow();
    // Follows the answer while it is being written.
    const observer = new MutationObserver(() => list.scrollTo({ top: list.scrollHeight }));
    observer.observe(list, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [messages.length, thinking, open]);

  const deliver = (makeReply: () => AssistantReply | null, userText: string) => {
    const userId = nextId.current++;
    setMessages((current) => [...current, { id: userId, from: 'user', text: userText }]);
    setThinking(true);
    // A short pause, so an answer never appears abruptly.
    const delay = prefersReducedMotion() ? 0 : 650;
    window.setTimeout(() => {
      const reply = makeReply();
      setThinking(false);
      if (!reply) return;
      setMessages((current) => [...current, { id: nextId.current++, from: 'assistant', reply, streaming: true }]);
    }, delay);
  };

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || busy) return;
    setDraft('');
    // Short follow-ups such as "more" or "take me there" are about the answer just given.
    const previous = [...messages].reverse().find((message) => message.from === 'assistant');
    const previousId = previous?.from === 'assistant' ? previous.reply.entryId : null;
    deliver(() => answer(text, contextRef.current, lang, previousId), text);
  };

  const askSuggestion = (item: AssistantSuggestion) => {
    if (busy) return;
    deliver(() => replyFor(item.id, contextRef.current, lang), item.question);
  };

  const finishStreaming = useMemo(
    () => (id: number) => setMessages((current) => current.map((message) =>
      message.id === id && message.from === 'assistant' && message.streaming ? { ...message, streaming: false } : message)),
    [],
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft);
  };

  const onInputKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask(draft);
    }
  };

  // One question from each of the first areas, for a person who does not know what to ask.
  const popular = useMemo(() => starters(lang).flatMap((group) => group.items.slice(0, 1)).slice(0, 3), [lang]);

  if (!open) return null;

  return (
    <section
      className="zv-assistant"
      role="dialog"
      aria-modal="false"
      aria-labelledby="assistant-title"
      onKeyDown={(event) => { if (event.key === 'Escape') onOpenChange(false); }}
    >
      <header className="zv-chat-header">
        {messages.length > 0 && <BuddyAvatar size={36} active={busy} follow />}
        <h2 id="assistant-title" className={messages.length > 0 ? undefined : 'sr-only'}>{a.title}</h2>
        <span className="flex-1" />
        {messages.length > 0 && (
          <button type="button" className="zv-assistant-head-btn" onClick={() => { if (!busy) setMessages([]); }} aria-label={a.newChat} title={a.newChat}>
            <MessageSquarePlus size={18} strokeWidth={1.9} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="zv-assistant-head-btn" onClick={() => onOpenChange(false)} aria-label={dict.ui.closeLabel} title={dict.ui.closeLabel}>
          <X size={18} strokeWidth={1.9} aria-hidden="true" />
        </button>
      </header>

      <div ref={listRef} className="zv-assistant-body" role="log" aria-live="polite" aria-label={a.title}>
        {messages.length === 0 ? (
          <div className="zv-chat-welcome">
            <BuddyGreeting size={84} />
            <p>{a.welcomeTitle}</p>
            <Suggestions items={popular} onAsk={askSuggestion} />
          </div>
        ) : (
          <ol className="space-y-5">
            {messages.map((message, index) =>
              message.from === 'user' ? (
                <li key={message.id} className="zv-chat-question">{message.text}</li>
              ) : (
                <AssistantBubble
                  key={message.id}
                  message={message}
                  dict={dict}
                  last={index === messages.length - 1 && !thinking}
                  onDone={finishStreaming}
                  onAsk={askSuggestion}
                  onAction={onAction}
                />
              ))}
            {thinking && (
              <li className="zv-chat-answer" aria-label={a.typing}>
                <BuddyAvatar size={30} active />
                <span className="zv-assistant-typing" aria-hidden="true"><span /><span /><span /></span>
              </li>
            )}
          </ol>
        )}
      </div>

      <form className="zv-chat-composer" onSubmit={submit}>
        <textarea
          ref={inputRef}
          rows={1}
          value={draft}
          maxLength={400}
          placeholder={a.placeholder}
          aria-label={a.placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onInputKey}
        />
        <button type="submit" disabled={!draft.trim() || busy} aria-label={a.send} title={a.send}>
          <ArrowUp size={19} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
