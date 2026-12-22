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
  /** high: clear match. low: probable match. none: not understood. outside: not about ZamuVault. */
  confidence: 'high' | 'low' | 'none' | 'outside';
  /** Shown in full: the answer has no details to hold back. */
  whole?: boolean;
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

const FALLBACK_IDS = ['next-step', 'how-it-works', 'capabilities'];

type OutsideKind = 'device' | 'health' | 'study' | 'live' | 'other';

/** Words of questions that ZamuVault cannot answer. A word ending in * also matches longer words. */
const OUTSIDE_WORDS = Object.entries({
  device: ['wifi', 'wi fi', 'printer', 'printa', 'chaji', 'charger', 'bluetooth', 'sauti haitoki', 'no sound'],
  health: ['naumwa', 'dawa', 'daktari', 'hospitali', 'sick', 'doctor', 'medicine', 'headache'],
  study: ['homework', 'hesabu', 'math*', 'insha', 'essay*', 'mtihani', 'exam', 'exams', 'barua', 'cv', 'translate*', 'tafsiri', 'tafsiria', 'shairi', 'poem*', 'hadithi', 'story'],
  live: [
    'hali ya hewa', 'mvua', 'weather', 'rain', 'forecast', 'mechi', 'mpira', 'simba', 'yanga', 'kombe', 'football', 'soccer', 'world cup',
    'dola', 'dollar*', 'bitcoin', 'habari za dunia', 'news',
  ],
  other: [
    'rais', 'waziri', 'siasa', 'president', 'politics', 'capital of', 'mji mkuu', 'tanzania', 'kenya', 'nyimbo', 'wimbo', 'muziki', 'song*', 'music',
    'filamu', 'movie*', 'tamthilia', 'kupika', 'mapishi', 'pika', 'cook*', 'recipe*', 'chakula', 'food', 'mkopo', 'loan',
    'mapenzi', 'mpenzi', 'unanipenda', 'nakupenda', 'love', 'girlfriend', 'boyfriend', 'utani', 'kichekesho', 'joke*',
    'youtube', 'tiktok', 'instagram', 'whatsapp', 'netflix', 'kununua', 'buy', 'hack*', 'chatgpt', 'gemini', 'ajira', 'job*', 'safari', 'hoteli', 'hotel*',
  ],
} satisfies Record<OutsideKind, string[]>).flatMap(([kind, words]) =>
  words.map((word) => ({ kind: kind as OutsideKind, text: normalize(word.replace('*', '')), prefix: word.endsWith('*') })));

/** What an outside question is about, or null when it concerns ZamuVault and this computer's shift. */
function outsideKind(question: string, bestScore: number): OutsideKind | null {
  const padded = ` ${normalize(question)} `;
  if (/ zamuvault | zamu | ripoti | report| faili | file| chrome | edge | kivinjari | browser/.test(padded) || bestScore > 2) return null;
  return OUTSIDE_WORDS.find(({ text, prefix }) => padded.includes(prefix ? ` ${text}` : ` ${text} `))?.kind ?? null;
}

/** Each reply says where the person can get help, then what the Assistant can do. */
const OUTSIDE_TEXT: Record<OutsideKind, Record<AssistantLang, string>> = {
  device: {
    sw: 'Hilo ni la Windows yenyewe, si la ZamuVault. Fungua **Mipangilio ya Windows** (Windows + I), kisha utafute kifaa hicho kwenye sehemu ya kutafuta.',
    en: 'That belongs to Windows itself, not ZamuVault. Open **Windows Settings** (Windows + I) and search for that device there.',
  },
  health: {
    sw: 'Pole sana. Kwa afya, mtu sahihi ni daktari au kituo cha afya kilicho karibu nawe, na kama ni dharura usisubiri.',
    en: 'I am sorry to hear that. For health, a doctor or the nearest clinic is the right help, and in an emergency do not wait.',
  },
  study: {
    sw: 'Kila la heri na kazi yako! Hiyo iko nje ya ninachokijua, ila mwalimu wako au intaneti itakusaidia vizuri.',
    en: 'Good luck with your work! It is outside what I know, but your teacher or the internet will help you well.',
  },
  live: {
    sw: 'Swali zuri! Hilo linahitaji habari za sasa hivi, na mimi siunganishwi na mtandao. Kivinjari chako kitakupa jibu la uhakika.',
    en: 'Good question! It needs live information and I am not connected to the internet. Your browser will give you a sure answer.',
  },
  other: {
    sw: 'Swali zuri! Hilo liko nje ya ninachokijua, kwa hiyo intaneti au mtu anayelijua itakusaidia vizuri zaidi.',
    en: 'Good question! It is outside what I know, so the internet or someone who knows it will serve you better.',
  },
};

const CAN_HELP: Record<AssistantLang, string> = {
  sw: 'Kwa **ZamuVault** na kompyuta hii, nipo hapa. Tuanze na mojawapo ya haya:',
  en: 'For **ZamuVault** and this computer, I am here. We could start with one of these:',
};

const NOT_CLEAR: Record<AssistantLang, string> = {
  sw: 'Nataka kukupa jibu sahihi, ila sijalielewa swali vizuri. Niambie unataka kufanya nini, au chagua hapa:',
  en: 'I want to give you the right answer, but I did not quite understand. Tell me what you want to do, or pick one of these:',
};

function noAnswer(confidence: 'none' | 'outside', text: string, lang: AssistantLang, ids: string[]): AssistantReply {
  return {
    entryId: null,
    topic: 'general',
    lang,
    text,
    related: [...new Set(ids)].slice(0, 3).map((id) => suggestion(id, lang)).filter((item): item is AssistantSuggestion => item !== null),
    confidence,
    whole: true,
  };
}

/**
 * Splits an answer into its short beginning and the details that are shown on request. A first
 * paragraph that is very short or introduces a list keeps the part after it, so the beginning
 * always makes sense alone.
 */
export function leadAndRest(text: string): { lead: string; rest: string } {
  const parts = text.split(/\n{2,}/);
  const count = parts.length > 1 && (/:(\*\*)?$/.test(parts[0]) || parts[0].length < 70) ? 2 : 1;
  return { lead: parts.slice(0, count).join('\n\n'), rest: parts.slice(count).join('\n\n') };
}

/** The words the Assistant knows, for finding the word a person meant to type. */
const VOCABULARY = [...new Set(COMPILED.flatMap(({ keys }) => keys.flatMap((key) => key.text.split(' '))))].filter((word) => word.length >= 5);

/** True when one letter was added, left out, changed, or swapped with its neighbour. */
function oneSlip(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** The question with small typing mistakes corrected, used only when the original finds nothing. */
function corrected(question: string): string {
  return normalize(question).split(' ')
    .map((word) => (word.length < 5 || VOCABULARY.includes(word) ? word : VOCABULARY.find((known) => oneSlip(word, known)) ?? word))
    .join(' ');
}

const FOLLOW_UPS: Array<{ kind: 'more' | 'open' | 'sw' | 'en'; words: string[] }> = [
  { kind: 'more', words: ['zaidi', 'endelea', 'fafanua', 'fafanua zaidi', 'eleza zaidi', 'nieleze zaidi', 'niambie zaidi', 'kwa nini', 'kwanini', 'kivipi', 'more', 'tell me more', 'explain', 'explain more', 'why', 'go on', 'continue'] },
  { kind: 'open', words: ['nipeleke', 'nipeleke huko', 'fungua', 'nifungulie', 'ndiyo', 'ndio', 'sawa nipeleke', 'nionyeshe', 'open it', 'take me there', 'yes', 'show me', 'open'] },
  { kind: 'sw', words: ['kwa kiswahili', 'kiswahili', 'in swahili', 'swahili'] },
  { kind: 'en', words: ['kwa kiingereza', 'kiingereza', 'in english', 'english'] },
];

/** "More", "take me there" and "in English" are about the answer just given. */
function followUp(question: string, ctx: AssistantContext, lang: AssistantLang, previousId: string): AssistantReply | null {
  const text = normalize(question).replace(/ (tafadhali|please)$/, '');
  const kind = FOLLOW_UPS.find((item) => item.words.includes(text))?.kind;
  const entry = BY_ID.get(previousId);
  if (!kind || !entry) return null;
  if (kind === 'sw' || kind === 'en') return replyFromEntry(entry, ctx, kind, 'high');
  const reply = replyFromEntry(entry, ctx, lang, 'high');
  if (kind === 'open') {
    if (!entry.action) return null;
    return { ...reply, whole: true, related: [], text: lang === 'sw' ? 'Haya, bonyeza hapa nikupeleke:' : 'Sure, press here and I will take you:' };
  }
  const { rest } = leadAndRest(reply.text);
  if (rest) return { ...reply, whole: true, text: rest };
  return { ...reply, whole: true, action: undefined, text: lang === 'sw' ? 'Hayo ndiyo yote ninayoyajua kuhusu hilo. Labda haya yatakusaidia:' : 'That is all I know about it. These may help:' };
}

/** Two clear questions in one message, such as "how do I start a shift and how do I set a PIN". */
function twoAnswers(question: string, ctx: AssistantContext, lang: AssistantLang): AssistantReply | null {
  const parts = question.split(/\s+(?:na pia|kisha|halafu|pia|na|and also|and then|and|then)\s+|[?;]\s+/i).filter((part) => part.trim());
  if (parts.length !== 2) return null;
  const best = parts.map((part) => rank(part)[0]);
  if (!best[0] || !best[1] || best[0].id === best[1].id || Math.min(best[0].score, best[1].score) < 2) return null;
  const entries = best.map((item) => BY_ID.get(item.id)!);
  // A single subject that covers the whole sentence at least as well as both parts is one question.
  if (rank(question)[0].score > best[0].score + best[1].score) return null;
  return {
    ...replyFromEntry(entries[1], ctx, lang, 'high'),
    whole: true,
    action: undefined,
    text: entries.map((entry) => `**${entry.question[lang]}**\n\n${leadAndRest(render(entry, ctx, lang)).lead}`).join('\n\n'),
  };
}

/** Answers a typed question. `previousId` is the answer given just before, for short follow-ups. */
export function answer(question: string, ctx: AssistantContext, interfaceLang: AssistantLang, previousId: string | null = null): AssistantReply {
  const lang = detectLanguage(question, interfaceLang);
  const more = previousId ? followUp(question, ctx, lang, previousId) : null;
  if (more) return more;

  let ranked = rank(question);
  const outside = outsideKind(question, ranked[0]?.score ?? 0);
  if (outside) return noAnswer('outside', `${OUTSIDE_TEXT[outside][lang]}\n\n${CAN_HELP[lang]}`, lang, FALLBACK_IDS);

  const both = twoAnswers(question, ctx, lang);
  if (both) return both;

  if (!ranked[0] || ranked[0].score < 1) ranked = rank(corrected(question));
  const best = ranked[0];
  if (best && best.score >= 1) {
    const entry = BY_ID.get(best.id)!;
    // A close second answer is offered first among the related questions.
    const runnersUp = ranked.slice(1, 3).filter((item) => item.score >= best.score * 0.6).map((item) => item.id);
    return replyFromEntry(entry, ctx, lang, best.score >= 1.5 ? 'high' : 'low', runnersUp);
  }

  return noAnswer('none', NOT_CLEAR[lang], lang, [...ranked.slice(0, 1).map((item) => item.id), ...FALLBACK_IDS]);
}

/** Starter questions for an empty chat, grouped by subject. */
export function starters(lang: AssistantLang): Array<{ topic: AssistantTopic; items: AssistantSuggestion[] }> {
  return STARTERS.map((group) => ({
    topic: group.topic,
    items: group.ids.map((id) => suggestion(id, lang)).filter((item): item is AssistantSuggestion => item !== null),
  }));
}
