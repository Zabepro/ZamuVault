/**
 * What is new in each public version, shown once after an update and in Settings.
 * Keep it short: three things, a few words each. Details belong in CHANGELOG.md.
 * Only public releases are listed, newest first: 2.0.0 is the first version that users receive as an update.
 */
export type ReleaseIcon = 'assistant' | 'update' | 'scan' | 'signOut' | 'pin' | 'setup' | 'safety' | 'person';

export interface ReleaseNote {
  version: string;
  items: Array<{ icon: ReleaseIcon; sw: string; en: string }>;
}

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '2.0.5',
    items: [
      { icon: 'signOut', sw: 'Akaunti iliyosahaulika inatolewa kwanza', en: 'A forgotten account is signed out first' },
      { icon: 'person', sw: 'Aliyetangulia hatajwi', en: 'The person before you is never named' },
      { icon: 'scan', sw: 'Maliza Zamu inaweza kufuta kabisa', en: 'End Shift can delete for good' },
    ],
  },
  {
    version: '2.0.4',
    items: [
      { icon: 'pin', sw: 'Zamu zilizopita zinalindwa kwa PIN', en: 'Past shifts protected by your PIN' },
      { icon: 'scan', sw: 'Kumbukumbu za kila zamu zinaonekana', en: 'The record of every shift opens' },
      { icon: 'assistant', sw: 'Msaidizi anaanza upya kila zamu', en: 'A fresh Assistant for every shift' },
    ],
  },
  {
    version: '2.0.3',
    items: [
      { icon: 'assistant', sw: 'Msaidizi mpya, hai na mwerevu', en: 'A new, livelier Assistant' },
      { icon: 'safety', sw: 'Usalama wa Windows unaangaliwa', en: 'Windows safety is watched' },
      { icon: 'person', sw: 'Zamu zenye jina na ripoti mpya', en: 'Named shifts and new reports' },
    ],
  },
  {
    version: '2.0.2',
    items: [
      { icon: 'assistant', sw: 'Msaidizi wa kuuliza chochote', en: 'An Assistant for your questions' },
      { icon: 'scan', sw: 'Ukaguzi unaoonyesha hatua', en: 'Scans that show each step' },
      { icon: 'signOut', sw: 'Kutoka kwenye vivinjari kirahisi', en: 'Easy sign-out from browsers' },
    ],
  },
  {
    version: '2.0.0',
    items: [
      { icon: 'update', sw: 'Sasisho ndani ya ZamuVault', en: 'Updates inside ZamuVault' },
      { icon: 'setup', sw: 'Mwongozo mpya wa kuanza', en: 'A new setup guide' },
      { icon: 'pin', sw: 'PIN imara zaidi', en: 'A stronger PIN' },
    ],
  },
];

export function releaseNoteFor(version: string): ReleaseNote | null {
  return RELEASE_NOTES.find((note) => note.version === version) ?? null;
}
