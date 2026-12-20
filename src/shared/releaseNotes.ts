/**
 * What is new in each public version, shown once after an update and in Settings.
 * Only public releases are listed, newest first: 2.0.0 is the first version that users receive as an update.
 */
export interface ReleaseNote {
  version: string;
  sw: { title: string; items: string[] };
  en: { title: string; items: string[] };
}

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '2.0.1',
    sw: {
      title: 'Msaidizi wa ZamuVault',
      items: [
        'Msaidizi mpya: bonyeza Msaada chini kulia au F1 na uulize lolote kuhusu ZamuVault. Majibu yanatoka ndani ya kompyuta hii, bila mtandao.',
        'Kitufe kipya cha Sasisha juu kulia, chenye alama ya wingu kama ya Microsoft Store, kinaonekana sasisho jipya likitoka.',
        'Kagua Sasa inaonyesha hatua za ukaguzi, kisha muhtasari wa faili, programu na vivinjari vilivyopatikana.',
        'Vivinjari: kitufe kipya cha Toka kinamsaidia mtumiaji kutoka kwenye Google au Microsoft na kufuta data ya kuvinjari moja kwa moja kutoka ZamuVault.',
        'Sasisho linaonyesha hatua na asilimia tu, kisha ZamuVault inajifungua upya yenyewe na kukuonyesha mapya.',
      ],
    },
    en: {
      title: 'ZamuVault Assistant',
      items: [
        'A new assistant: press Help at the bottom right or F1 and ask anything about ZamuVault. Answers come from this computer, with no internet.',
        'A new Update button at the top right, with a cloud icon like the Microsoft Store, appears when an update is out.',
        'Scan Now shows the steps of the scan, then a summary of the files, apps and browsers it found.',
        'Browsers: a new Sign out button helps a person sign out of Google or Microsoft and clear browsing data, straight from ZamuVault.',
        'Updating shows only the steps and a percentage, then ZamuVault reopens by itself and shows what is new.',
      ],
    },
  },
  {
    version: '2.0.0',
    sw: {
      title: 'Toleo la Krismasi',
      items: [
        'Sasisho sasa linafanyika ndani ya ZamuVault: bonyeza alama ya sasisho, fuatilia maendeleo, na app inajifungua upya yenyewe.',
        'Mwonekano wa sikukuu: nembo yenye kofia ya Krismasi na salamu za msimu (hadi 6 Januari).',
        'Mwongozo mpya wa kuanza: lugha, makubaliano ya matumizi na ulinzi kwa PIN.',
        'PIN imara zaidi: visanduku vipya vya kuandika na kufungwa kwa muda baada ya majaribio mengi yasiyo sahihi.',
        'ZamuVault ni nyepesi na safi zaidi: faili za ziada zimeondolewa kwenye usakinishaji.',
      ],
    },
    en: {
      title: 'Holiday edition',
      items: [
        'Updates now happen inside ZamuVault: press the update icon, follow the progress and the app reopens by itself.',
        'Holiday look: a Christmas hat on the logo and seasonal greetings (until January 6).',
        'A new setup guide: language, terms of use and PIN protection.',
        'Stronger PIN: new entry boxes and a short lock after too many wrong attempts.',
        'A lighter, cleaner ZamuVault: unneeded files were removed from the installation.',
      ],
    },
  },
];

export function releaseNoteFor(version: string): ReleaseNote | null {
  return RELEASE_NOTES.find((note) => note.version === version) ?? null;
}
