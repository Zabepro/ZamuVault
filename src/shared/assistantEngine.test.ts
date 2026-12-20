import assert from 'node:assert/strict';
import test from 'node:test';
import { answer, detectLanguage, rank, replyFor, starters } from './assistant/engine';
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
