import assert from 'node:assert/strict';
import test from 'node:test';
import { answer, detectLanguage, leadAndRest, rank, replyFor, starters } from './assistant/engine';
import { KNOWLEDGE, type AssistantContext } from './assistant/knowledge';

const ctx: AssistantContext = {
  shiftActive: true,
  startedAt: '2026-12-20T07:30:00.000Z',
  pendingFiles: 3,
  pendingApps: 1,
  openBrowsers: ['Chrome'],
  watchedFolders: 2,
  autoLockEnabled: true,
  autoLockMinutes: 5,
  pinEnabled: false,
  runAtStartup: true,
  version: '2.0.1',
  updateAvailable: false,
  completedShifts: 4,
};

const top = (question: string) => rank(question)[0]?.id ?? null;

test('assistant: Kiswahili questions find the right answer', () => {
  const cases: Array<[string, string]> = [
    ['Habari yako', 'greeting'],
    ['asante sana', 'thanks'],
    ['ZamuVault ni nini?', 'what-is'],
    ['Ninaanzaje zamu?', 'shift-start'],
    ['nataka kumaliza zamu na kukabidhi kompyuta', 'shift-end'],
    ['hali ya zamu ikoje sasa', 'shift-status'],
    ['kwa nini faili haionekani kwenye ukaguzi', 'files-missing'],
    ['nawezaje kuongeza folda nyingine', 'folders'],
    ['ninafutaje faili kwenye recycle bin', 'files-delete'],
    ['nimesahau pin yangu', 'pin-forgot'],
    ['pin ya mmiliki inafanya nini', 'pin'],
    ['kwa nini pin imefungwa dakika 5', 'pin-locked'],
    ['kujifunga kiotomatiki kunafanyaje kazi', 'lock-auto'],
    ['nifunge skrini sasa hivi', 'lock-now'],
    ['ripoti ya csv ninaipataje', 'reports'],
    ['nifute historia yote', 'history-clear'],
    ['ninasasishaje zamuvault', 'updates'],
    ['nina toleo gani', 'version'],
    ['data yangu iko salama', 'privacy'],
    ['inahitaji intaneti?', 'offline'],
    ['chrome bado iko wazi nifanyeje', 'browsers-close'],
    ['nitaweka aikoni kwenye desktop vipi', 'desktop-icon'],
    ['ianze yenyewe pc ikiwaka', 'startup'],
    ['ninahifadhi nakala rudufu ya mipangilio', 'backup'],
    ['badilisha lugha kuwa kiingereza', 'language'],
    ['programu mpya zinaonekanaje', 'apps'],
  ];
  for (const [question, expected] of cases) assert.equal(top(question), expected, question);
});

test('assistant: English questions find the right answer', () => {
  const cases: Array<[string, string]> = [
    ['hi', 'greeting'],
    ['What is ZamuVault?', 'what-is'],
    ['How do I start a shift?', 'shift-start'],
    ['how do i end the shift and hand over', 'shift-end'],
    ['I forgot my PIN', 'pin-forgot'],
    ['how do I set a pin', 'pin'],
    ['how to lock the screen', 'lock-now'],
    ['how does autolock work', 'lock-auto'],
    ['is my data safe', 'privacy'],
    ['start with windows', 'startup'],
    ['which version do I have', 'version'],
    ['why is my file not showing', 'files-missing'],
    ['uninstall zamuvault', 'uninstall'],
    ['dark mode', 'theme'],
  ];
  for (const [question, expected] of cases) assert.equal(top(question), expected, question);
});

test('assistant: answers in the language of the question and uses live state', () => {
  assert.equal(detectLanguage('How do I start a shift?', 'sw'), 'en');
  assert.equal(detectLanguage('Ninaanzaje zamu?', 'en'), 'sw');
  assert.equal(detectLanguage('PIN', 'sw'), 'sw');

  const status = answer('hali ya zamu ikoje', ctx, 'sw');
  assert.equal(status.entryId, 'shift-status');
  assert.equal(status.lang, 'sw');
  assert.match(status.text, /Faili zinazosubiri: \*\*3\*\*/);
  assert.match(status.text, /Chrome/);

  const version = answer('which version do I have', ctx, 'sw');
  assert.equal(version.lang, 'en');
  assert.match(version.text, /2\.0\.1/);
  assert.equal(version.action?.kind, 'updates');
});

test('assistant: an unknown question gets suggestions, never a guess', () => {
  const reply = answer('xyz qwerty', ctx, 'sw');
  assert.equal(reply.confidence, 'none');
  assert.equal(reply.entryId, null);
  assert.ok(reply.related.length >= 3);
});

test('assistant: every entry renders in both languages and links only to known entries', () => {
  const ids = new Set(KNOWLEDGE.map((entry) => entry.id));
  assert.equal(ids.size, KNOWLEDGE.length, 'entry ids are unique');
  for (const entry of KNOWLEDGE) {
    for (const lang of ['sw', 'en'] as const) {
      const reply = replyFor(entry.id, ctx, lang);
      assert.ok(reply && reply.text.length > 20, `${entry.id} ${lang}`);
      assert.doesNotMatch(reply.text, /undefined|NaN|\[object/, `${entry.id} ${lang}`);
    }
    for (const id of entry.related ?? []) assert.ok(ids.has(id), `${entry.id} → ${id}`);
  }
  for (const group of starters('sw')) assert.ok(group.items.length > 0);
});

test('assistant: signing out of a browser and Scan Now have their own answers', () => {
  const cases: Array<[string, string]> = [
    ['nitamtoaje mtu kwenye gmail aliyesahau kutoka', 'browsers-signout'],
    ['mtumiaji amesahau ku logout facebook', 'browsers-signout'],
    ['how do I sign out of chrome account', 'browsers-signout'],
    ['kitufe cha kagua sasa kinafanya nini', 'scan-now'],
    ['what does scan now do', 'scan-now'],
    ['chrome na edge zinaangaliwa vipi', 'browsers'],
  ];
  for (const [question, expected] of cases) assert.equal(top(question), expected, question);
});

test('assistant: a question outside ZamuVault gets a kind reply, never a wrong answer', () => {
  const outside = [
    'hali ya hewa leo ikoje', 'nani rais wa Tanzania', 'nisaidie kufanya homework ya hesabu', 'printer haifanyi kazi',
    'password ya wifi ni ipi', 'nifundishe kupika wali', 'what is the capital of France', 'tell me a joke',
  ];
  for (const question of outside) {
    const reply = answer(question, ctx, 'sw');
    assert.equal(reply.confidence, 'outside', question);
    assert.equal(reply.related.length, 3, question);
    assert.doesNotMatch(reply.text, /samahani|sorry/i, question);
  }
  // The same words inside a question about ZamuVault still get the real answer.
  const inside: Array<[string, string]> = [
    ['ninachapisha ripoti kwenye printer', 'reports'],
    ['ZamuVault inafanya kazi bila wifi?', 'offline'],
    ['mtumiaji amesahau ku logout facebook', 'browsers-signout'],
  ];
  for (const [question, id] of inside) assert.equal(answer(question, ctx, 'sw').entryId, id, question);
});

test('assistant: it knows the idea of ZamuVault, not only its pages', () => {
  const cases: Array<[string, string]> = [
    ['mfumo huu unafanyaje kazi', 'how-it-works'], ['how does it work', 'how-it-works'],
    ['nifanye nini sasa', 'next-step'], ['what should i do now', 'next-step'],
    ['inamfaa nani', 'who-for'], ['faida za zamuvault ni zipi', 'benefits'],
    ['ni antivirus?', 'compare-antivirus'], ['tofauti yake na ccleaner ni nini', 'compare-other'],
    ['can it block websites', 'limits'], ['inaona tovuti alizotembelea mtu?', 'limits'],
    ['nimeona faili silijui', 'suspicious-file'], ['nataka kurudisha faili nililofuta', 'file-restore'],
    ['nani ametumia kompyuta', 'who-used'], ['umeme ukikatika zamu inapotea?', 'restart'],
    ['ni bure?', 'cost'], ['nahitaji akaunti?', 'account'], ['hujanielewa', 'not-understood'],
  ];
  for (const [question, expected] of cases) assert.equal(answer(question, ctx, 'sw').entryId, expected, question);
});

test('assistant: advice follows the state of this computer', () => {
  const during = answer('nifanye nini sasa', ctx, 'sw').text;
  assert.match(during, /faili 3/);
  assert.match(during, /Chrome/);
  assert.match(during, /PIN ya mmiliki/);
  const calm = answer('nifanye nini sasa', { ...ctx, shiftActive: false, pinEnabled: true }, 'sw').text;
  assert.match(calm, /1\. Bonyeza \*\*Anza Zamu/);
  assert.doesNotMatch(calm, /PIN|Chrome|faili 3/);
});

test('assistant: small typing mistakes, two questions and short follow-ups are understood', () => {
  assert.equal(answer('mipangilo', ctx, 'sw').entryId, 'settings-tour');
  assert.equal(answer('vivinajri', ctx, 'sw').entryId, 'browsers');

  const both = answer('ninaanzaje zamu na kuweka pin', ctx, 'sw');
  assert.match(both.text, /Ninaanzaje zamu\?[\s\S]*PIN ya mmiliki inafanya nini/);
  assert.equal(answer('nataka kumaliza zamu na kukabidhi kompyuta', ctx, 'sw').entryId, 'shift-end');

  const start = replyFor('shift-start', ctx, 'sw')!;
  assert.equal(answer('zaidi', ctx, 'sw', 'shift-start').text, leadAndRest(start.text).rest);
  assert.equal(answer('nipeleke', ctx, 'sw', 'reports').action?.kind, 'section');
  const english = answer('kwa kiingereza', ctx, 'sw', 'shift-start');
  assert.equal(english.lang, 'en');
  assert.equal(english.text, replyFor('shift-start', ctx, 'en')!.text);
  assert.equal(answer('zaidi', ctx, 'sw').confidence, 'none');
});

test('assistant: every answer starts short and keeps the rest one press away', () => {
  assert.deepEqual(leadAndRest('Moja kwa moja, sentensi hii ina urefu wa kutosha kusimama yenyewe kabisa.\n\nZaidi.'),
    { lead: 'Moja kwa moja, sentensi hii ina urefu wa kutosha kusimama yenyewe kabisa.', rest: 'Zaidi.' });
  assert.deepEqual(leadAndRest('Fanya hivi:\n\n1. A\n2. B\n\nKumbuka.'), { lead: 'Fanya hivi:\n\n1. A\n2. B', rest: 'Kumbuka.' });
  for (const entry of KNOWLEDGE) {
    for (const lang of ['sw', 'en'] as const) {
      const { text } = replyFor(entry.id, ctx, lang)!;
      const { lead, rest } = leadAndRest(text);
      assert.equal([lead, rest].filter(Boolean).join('\n\n'), text, entry.id);
      assert.doesNotMatch(lead, /:(\*\*)?$/, `${entry.id} ${lang}`);
    }
  }
});
