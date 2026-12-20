import {
  KNOWLEDGE,
  STARTERS,
  type AssistantAction,
  type AssistantContext,
  type AssistantLang,
  type AssistantTopic,
  type KnowledgeEntry,
} from './knowledge';

/**
 * The ZamuVault Assistant's understanding: it finds the answer that best matches a question in
 * Kiswahili or English, fills it with the live state of this computer and suggests what to ask
 * next. It runs entirely on this computer; no question leaves it.
 */

export interface AssistantSuggestion {
  id: string;
  question: string;
  topic: AssistantTopic;
}

export interface AssistantReply {
  entryId: string | null;
  topic: AssistantTopic;
  lang: AssistantLang;
  text: string;
  action?: AssistantAction & { label: string };
  related: AssistantSuggestion[];
  /** high: clear match. low: probable match. none: not understood, suggestions offered. */
  confidence: 'high' | 'low' | 'none';
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const SW_WORDS = new Set([
  'nini', 'vipi', 'jinsi', 'namna', 'gani', 'je', 'kwa', 'ya', 'na', 'ni', 'kuna', 'naweza', 'nawezaje', 'ninaweza',
  'wapi', 'lini', 'habari', 'asante', 'yangu', 'wangu', 'hii', 'hiyo', 'kwanini', 'sasa', 'nifanyeje', 'sijui',
  'tafadhali', 'hapana', 'ndiyo', 'zamu', 'faili', 'programu', 'mipangilio', 'kompyuta', 'iko', 'inafanya', 'kazi',
  'nataka', 'ninataka', 'naomba', 'mimi', 'wewe', 'hapa', 'kuhusu', 'kama', 'bado', 'kiotomatiki', 'kufunga', 'ikoje',
]);
const EN_WORDS = new Set([
  'how', 'what', 'where', 'when', 'why', 'can', 'i', 'do', 'the', 'is', 'my', 'to', 'does', 'a', 'an', 'hello',
  'thanks', 'which', 'turn', 'set', 'shift', 'file', 'files', 'settings', 'computer', 'please', 'it', 'of', 'in',
  'on', 'you', 'me', 'want', 'need', 'about', 'still', 'are', 'this', 'there', 'work', 'works', 'open', 'close',
]);

/** The language of the question; the interface language when it is unclear. */
export function detectLanguage(text: string, fallback: AssistantLang): AssistantLang {
  let sw = 0;
  let en = 0;
  for (const word of normalize(text).split(' ')) {
    if (SW_WORDS.has(word)) sw += 1;
    if (EN_WORDS.has(word)) en += 1;
  }
  if (sw > en) return 'sw';
  if (en > sw) return 'en';
  return fallback;
}

interface CompiledKey {
  text: string;
  weight: number;
  wholeWord: boolean;
}

const COMPILED: Array<{ entry: KnowledgeEntry; keys: CompiledKey[] }> = KNOWLEDGE.map((entry) => ({
  entry,
  keys: entry.keywords.map((keyword) => {
    const raw = typeof keyword === 'string' ? keyword : keyword[0];
    const wholeWord = raw.startsWith('=');
    const text = normalize(wholeWord ? raw.slice(1) : raw);
    const words = text.split(' ').length;
    const weight = typeof keyword === 'string' ? (words > 1 ? 1.5 + 0.5 * words - 0.5 : 1) : keyword[1];
    // Very short keywords (pin, msi, hi) only count as whole words, so "hii" is not "hi".
    return { text, weight, wholeWord: wholeWord || (words === 1 && text.length <= 3) };
  }),
}));

const BY_ID = new Map(KNOWLEDGE.map((entry) => [entry.id, entry]));

function score(question: string, keys: CompiledKey[]): number {
  const padded = ` ${question} `;
  let total = 0;
  for (const key of keys) {
    if (key.wholeWord ? padded.includes(` ${key.text} `) : question.includes(key.text)) total += key.weight;
  }
  return total;
}

/** Every entry with its score for this question, best first. */
export function rank(question: string): Array<{ id: string; score: number }> {
  const normalized = normalize(question);
  if (!normalized) return [];
  return COMPILED
    .map(({ entry, keys }) => ({ id: entry.id, score: score(normalized, keys) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

function suggestion(id: string, lang: AssistantLang): AssistantSuggestion | null {
  const entry = BY_ID.get(id);
  return entry ? { id, question: entry.question[lang], topic: entry.topic } : null;
}

function render(entry: KnowledgeEntry, ctx: AssistantContext, lang: AssistantLang): string {
  const text = entry.answer[lang];
  return typeof text === 'function' ? text(ctx, lang) : text;
}

function replyFromEntry(
  entry: KnowledgeEntry,
  ctx: AssistantContext,
  lang: AssistantLang,
  confidence: AssistantReply['confidence'],
  alsoRelated: string[] = [],
): AssistantReply {
  const relatedIds = [...new Set([...alsoRelated, ...(entry.related ?? [])])].filter((id) => id !== entry.id).slice(0, 3);
  return {
    entryId: entry.id,
    topic: entry.topic,
    lang,
    text: render(entry, ctx, lang),
    action: entry.action ? { ...entry.action, label: entry.action.label[lang] } : undefined,
    related: relatedIds.map((id) => suggestion(id, lang)).filter((item): item is AssistantSuggestion => item !== null),
    confidence,
  };
}

/** The answer for a starter or related question that was clicked. */
export function replyFor(id: string, ctx: AssistantContext, lang: AssistantLang): AssistantReply | null {
  const entry = BY_ID.get(id);
  return entry ? replyFromEntry(entry, ctx, lang, 'high') : null;
}

const FALLBACK_IDS = ['shift-status', 'shift-start', 'files-review', 'pin', 'privacy', 'updates'];

/** Answers a typed question. */
export function answer(question: string, ctx: AssistantContext, interfaceLang: AssistantLang): AssistantReply {
  const lang = detectLanguage(question, interfaceLang);
  const ranked = rank(question);
  const best = ranked[0];

  if (best && best.score >= 1) {
    const entry = BY_ID.get(best.id)!;
    // A close second answer is offered first among the related questions.
    const runnersUp = ranked.slice(1, 3).filter((item) => item.score >= best.score * 0.6).map((item) => item.id);
    return replyFromEntry(entry, ctx, lang, best.score >= 1.5 ? 'high' : 'low', runnersUp);
  }

  const near = ranked.slice(0, 3).map((item) => item.id);
  const ids = [...new Set([...near, ...FALLBACK_IDS])].slice(0, 4);
  return {
    entryId: null,
    topic: 'general',
    lang,
    text: lang === 'sw'
      ? 'Samahani, sijapata jibu la uhakika kwa swali hilo. Jaribu kuuliza kwa maneno mengine, au chagua mojawapo ya haya.\n\nNinaweza kukusaidia kuhusu **zamu**, **faili**, **programu**, **vivinjari**, **kujifunga**, **PIN**, **ripoti**, **sasisho** na **faragha**.'
      : 'Sorry, I could not find a sure answer to that. Try asking in other words, or pick one of these.\n\nI can help with **shifts**, **files**, **apps**, **browsers**, **auto-lock**, the **PIN**, **reports**, **updates** and **privacy**.',
    related: ids.map((id) => suggestion(id, lang)).filter((item): item is AssistantSuggestion => item !== null),
    confidence: 'none',
  };
}

/** Starter questions for an empty chat, grouped by subject. */
export function starters(lang: AssistantLang): Array<{ topic: AssistantTopic; items: AssistantSuggestion[] }> {
  return STARTERS.map((group) => ({
    topic: group.topic,
    items: group.ids.map((id) => suggestion(id, lang)).filter((item): item is AssistantSuggestion => item !== null),
  }));
}
