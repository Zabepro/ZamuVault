import {
  AppWindow,
  ArrowUpRight,
  Bot,
  ChevronRight,
  CloudDownload,
  FolderSearch,
  Globe2,
  KeyRound,
  LifeBuoy,
  MessageCircleQuestion,
  Play,
  Power,
  RotateCcw,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
  TimerReset,
  X,
  FileChartColumn,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { answer, detectLanguage, replyFor, starters, type AssistantReply, type AssistantSuggestion } from '../shared/assistant/engine';
import type { AssistantAction, AssistantContext, AssistantTopic } from '../shared/assistant/knowledge';
import { DICTIONARIES, type Dictionary } from '../shared/i18n';
import type { Language } from '../shared/types';

const TOPIC_ICONS: Record<AssistantTopic, LucideIcon> = {
  general: Sparkles,
  shift: Play,
  files: FolderSearch,
  apps: AppWindow,
  browsers: Globe2,
  lock: TimerReset,
  pin: KeyRound,
  reports: FileChartColumn,
  updates: CloudDownload,
  startup: Power,
  privacy: ShieldCheck,
  settings: Settings2,
};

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

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function AssistantAvatar({ size = 32, active = false }: { size?: number; active?: boolean }) {
  return (
    <span className="zv-assistant-avatar" data-active={active || undefined} style={{ width: size, height: size }} aria-hidden="true">
      <Bot size={Math.round(size * 0.56)} strokeWidth={1.9} />
    </span>
  );
}

function AssistantBubble({
  message,
  dict,
  onDone,
  onAsk,
  onAction,
}: {
  message: Extract<Message, { from: 'assistant' }>;
  dict: Dictionary;
  onDone: (id: number) => void;
  onAsk: (item: AssistantSuggestion) => void;
  onAction: (action: AssistantAction) => void;
}) {
  // Labels follow the language the answer is written in, not the UI language.
  const a = (DICTIONARIES[message.reply.lang] ?? dict).assistant;
  const blocks = useMemo(() => parseBlocks(message.reply.text), [message.reply.text]);
  const total = useMemo(() => blockLength(blocks), [blocks]);
  const [shown, setShown] = useState(message.streaming ? 0 : total);

  useEffect(() => {
    if (!message.streaming) return;
    if (prefersReducedMotion()) {
      setShown(total);
      onDone(message.id);
      return;
    }
    // Writes the answer at a natural pace: about 1.2 seconds for a typical answer.
    const step = Math.max(3, Math.ceil(total / 70));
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
  const { reply } = message;
  const TopicIcon = TOPIC_ICONS[reply.topic];

  return (
    <li className="zv-assistant-row" data-from="assistant">
      <AssistantAvatar size={30} />
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="zv-assistant-bubble" data-from="assistant">
          {reply.topic !== 'general' && (
            <p className="zv-assistant-topic">
              <TopicIcon size={12} strokeWidth={2.4} aria-hidden="true" />
              {a.topics[reply.topic]}
            </p>
          )}
          <div className="zv-assistant-text">
            <RichText blocks={blocks} limit={shown} caret={!finished} />
          </div>
        </div>
        {finished && reply.action && (
          <button type="button" className="zv-assistant-action" onClick={() => onAction(reply.action!)}>
            {reply.action.label}
            <ArrowUpRight size={15} strokeWidth={2.3} aria-hidden="true" />
          </button>
        )}
        {finished && reply.related.length > 0 && (
          <div className="zv-assistant-related">
            <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
              {reply.confidence === 'none' ? a.tryTheseTitle : a.relatedTitle}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {reply.related.map((item) => {
                const Icon = TOPIC_ICONS[item.topic];
                return (
                  <button key={item.id} type="button" className="zv-assistant-chip" onClick={() => onAsk(item)}>
                    <Icon size={13} aria-hidden="true" />
                    {item.question}
                  </button>
                );
              })}
            </div>
          </div>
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
  const [thinkingStep, setThinkingStep] = useState(0);
  const [thinkingLang, setThinkingLang] = useState<Language>(lang);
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
    setThinkingStep(0);
    // The thinking steps are shown in the language of the question, like the answer.
    setThinkingLang(detectLanguage(userText, lang));
    // The Assistant "thinks" for a moment and shows its steps, so an answer never appears abruptly.
    const delay = prefersReducedMotion() ? 0 : 1500 + Math.min(700, userText.length * 8);
    if (delay > 0) {
      window.setTimeout(() => setThinkingStep(1), Math.round(delay * 0.35));
      window.setTimeout(() => setThinkingStep(2), Math.round(delay * 0.72));
    }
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
    deliver(() => answer(text, contextRef.current, lang), text);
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

  // The welcome view keeps it simple: one frequently asked question from each area.
  const popular = useMemo(() => starters(lang).flatMap((group) => group.items.slice(0, 1)), [lang]);

  if (!open) {
    return (
      <button
        type="button"
        className="zv-assistant-fab"
        onClick={() => onOpenChange(true)}
        aria-label={a.launcherLabel}
        title={a.launcherLabel}
      >
        <MessageCircleQuestion size={24} strokeWidth={2} aria-hidden="true" />
        <span className="zv-assistant-fab-label">{a.launcherShort}</span>
      </button>
    );
  }

  return (
    <section
      className="zv-assistant"
      role="dialog"
      aria-modal="false"
      aria-labelledby="assistant-title"
      onKeyDown={(event) => { if (event.key === 'Escape') onOpenChange(false); }}
    >
      <header className="zv-assistant-header">
        <span className="relative">
          <AssistantAvatar size={40} active={busy} />
          <span className="zv-assistant-online" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="assistant-title" className="truncate text-[15px] font-semibold text-ink">{a.title}</h2>
          <p className="truncate text-xs text-ink-3">{busy ? a.typing : a.statusOnline}</p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="zv-assistant-head-btn" onClick={() => { if (!busy) setMessages([]); }} aria-label={a.newChat} title={a.newChat}>
            <RotateCcw size={16} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="zv-assistant-head-btn" onClick={() => onOpenChange(false)} aria-label={dict.ui.closeLabel} title={dict.ui.closeLabel}>
          <X size={17} aria-hidden="true" />
        </button>
      </header>

      <div ref={listRef} className="zv-assistant-body" role="log" aria-live="polite" aria-label={a.title}>
        {messages.length === 0 ? (
          <div className="zv-assistant-welcome">
            <div className="zv-assistant-hello">
              <AssistantAvatar size={56} />
              <p className="mt-4 text-[17px] font-semibold text-ink">{a.welcomeTitle}</p>
              <p className="mt-1.5 max-w-[32ch] text-[13px] leading-relaxed text-ink-3">{a.welcomeDesc}</p>
              <p className="zv-assistant-trust">
                <ShieldCheck size={13} aria-hidden="true" />
                {a.subtitle}
              </p>
            </div>
            <div className="zv-assistant-card">
              <p className="zv-assistant-card-title">{a.popularTitle}</p>
              {popular.map((item) => {
                const Icon = TOPIC_ICONS[item.topic];
                return (
                  <button key={item.id} type="button" className="zv-assistant-starter" onClick={() => askSuggestion(item)}>
                    <span className="zv-assistant-starter-icon"><Icon size={14} strokeWidth={2.2} aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1 text-left">{item.question}</span>
                    <ChevronRight size={16} className="shrink-0 opacity-50" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <ol className="space-y-4">
            {messages.map((message) =>
              message.from === 'user' ? (
                <li key={message.id} className="zv-assistant-row" data-from="user">
                  <div className="zv-assistant-bubble" data-from="user">{message.text}</div>
                </li>
              ) : (
                <AssistantBubble
                  key={message.id}
                  message={message}
                  dict={dict}
                  onDone={finishStreaming}
                  onAsk={askSuggestion}
                  onAction={onAction}
                />
              ))}
            {thinking && (
              <li className="zv-assistant-row" data-from="assistant" aria-label={a.typing}>
                <AssistantAvatar size={30} active />
                <div className="zv-assistant-bubble zv-assistant-thinking" data-from="assistant">
                  <span className="zv-assistant-typing" aria-hidden="true"><span /><span /><span /></span>
                  <span key={thinkingStep} className="zv-assistant-thinking-label">{(DICTIONARIES[thinkingLang] ?? dict).assistant.thinkingSteps[thinkingStep]}</span>
                  <span className="zv-assistant-thinking-bar" aria-hidden="true" />
                </div>
              </li>
            )}
          </ol>
        )}
      </div>

      <form className="zv-assistant-composer" onSubmit={submit}>
        <div className="zv-assistant-input">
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
          <button type="submit" className="zv-assistant-send" disabled={!draft.trim() || busy} aria-label={a.send} title={a.send}>
            <SendHorizontal size={17} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-ink-3">
          <LifeBuoy size={12} aria-hidden="true" />
          {a.footnote}
        </p>
      </form>
    </section>
  );
}
