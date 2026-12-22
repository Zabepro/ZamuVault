import type { NavSection } from '../types';
import { GUIDE } from './guide';

/**
 * What the ZamuVault Assistant knows. Every answer describes how this version of ZamuVault really
 * works; nothing here is sent anywhere. Answers use a small markup: blank lines between paragraphs,
 * "- " for bullet points, "1. " for steps and **bold** for names of buttons and pages.
 */

export type AssistantLang = 'sw' | 'en';

export type AssistantTopic =
  | 'general'
  | 'shift'
  | 'files'
  | 'apps'
  | 'browsers'
  | 'lock'
  | 'pin'
  | 'reports'
  | 'updates'
  | 'startup'
  | 'privacy'
  | 'settings';

/** What an answer's button does. The assistant only opens places; it never changes anything itself. */
export type AssistantAction =
  | { kind: 'section'; section: NavSection; anchor?: string }
  | { kind: 'updates' }
  | { kind: 'endShift' };

/** Live facts from this computer, so answers can speak about the current state. */
export interface AssistantContext {
  shiftActive: boolean;
  startedAt: string | null;
  pendingFiles: number;
  pendingApps: number;
  openBrowsers: string[];
  watchedFolders: number;
  autoLockEnabled: boolean;
  autoLockMinutes: number;
  pinEnabled: boolean;
  runAtStartup: boolean;
  version: string;
  updateAvailable: boolean;
  completedShifts: number;
}

type Text = string | ((ctx: AssistantContext, lang: AssistantLang) => string);

export interface KnowledgeEntry {
  id: string;
  topic: AssistantTopic;
  /**
   * Words or phrases, matched anywhere in the question so Swahili verb forms match their stem
   * ("nitaanzaje" contains "anza"). "=word" matches only a whole word. A number is the weight;
   * phrases weigh more than single words by default.
   */
  keywords: Array<string | [string, number]>;
  question: Record<AssistantLang, string>;
  answer: Record<AssistantLang, Text>;
  action?: AssistantAction & { label: Record<AssistantLang, string> };
  related?: string[];
}

const time = (iso: string | null, lang: AssistantLang) =>
  iso ? new Date(iso).toLocaleTimeString(lang === 'sw' ? 'sw-TZ' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : '';

const PAGES: KnowledgeEntry[] = [
  // ── General ─────────────────────────────────────────────────────────────────────────────────
  {
    id: 'greeting',
    topic: 'general',
    keywords: ['habari', 'mambo', 'hujambo', 'shikamoo', 'salamu', 'hello', '=hi', '=hey', 'good morning', 'good afternoon', 'good evening', 'niaje', 'mambo vipi'],
    question: { sw: 'Habari!', en: 'Hello!' },
    answer: {
      sw: (ctx) =>
        `Nzuri sana, karibu! ${ctx.shiftActive ? '**Zamu inaendelea** sasa.' : 'Kwa sasa **hakuna zamu**.'} Nikusaidie nini?`,
      en: (ctx) =>
        `Hello and welcome! ${ctx.shiftActive ? 'A **shift is running** now.' : 'There is **no shift** right now.'} How can I help?`,
    },
    related: ['what-is', 'shift-start', 'capabilities'],
  },
  {
    id: 'thanks',
    topic: 'general',
    keywords: ['asante', 'ahsante', 'shukrani', 'nashukuru', 'thanks', 'thank you', 'thx', 'poa sana', 'safi sana', 'great', 'perfect'],
    question: { sw: 'Asante!', en: 'Thank you!' },
    answer: {
      sw: 'Karibu sana! Nipo hapa wakati wowote ukihitaji msaada mwingine kuhusu ZamuVault.',
      en: 'You are very welcome! I am here whenever you need more help with ZamuVault.',
    },
    related: ['shift-status', 'capabilities'],
  },
  {
    id: 'capabilities',
    topic: 'general',
    keywords: ['wewe ni nani', 'unaweza nini', 'unaweza kunisaidia', 'unafanya nini', 'msaidizi', 'nisaidie', 'saidia', 'who are you', 'what can you do', 'help', 'assistant', 'msaada wa nini'],
    question: { sw: 'Unaweza kunisaidia nini?', en: 'What can you help me with?' },
    answer: {
      sw: 'Mimi ni **Msaidizi wa ZamuVault**. Niulize kuhusu:\n\n- **Zamu** na kukabidhi kompyuta\n- **Faili**, **programu** na **vivinjari**\n- **Kujifunga**, **PIN** na usalama\n- **Ripoti** na **sasisho**\n\nNajibu ndani ya kompyuta hii, bila intaneti. Bonyeza **F1** kunifungua wakati wowote.',
      en: 'I am the **ZamuVault Assistant**. Ask me about:\n\n- **Shifts** and handing over the computer\n- **Files**, **apps** and **browsers**\n- **Auto-lock**, the **PIN** and security\n- **Reports** and **updates**\n\nI answer inside this computer, without the internet. Press **F1** to open me at any time.',
    },
    related: ['what-is', 'shift-status', 'privacy'],
  },
  {
    id: 'what-is',
    topic: 'general',
    keywords: ['zamuvault ni nini', 'ni nini zamuvault', 'what is zamuvault', 'kazi ya zamuvault', 'zamuvault inafanya nini', 'what does zamuvault', 'madhumuni', 'lengo la', 'inafanya kazi gani', 'kuhusu zamuvault', 'about zamuvault', ['zamuvault', 0.5]],
    question: { sw: 'ZamuVault ni nini?', en: 'What is ZamuVault?' },
    answer: {
      sw: '**ZamuVault** ni msaidizi wa kukabidhi kompyuta ya pamoja kwa usalama, kwa mfano kompyuta ya ofisi, maktaba au stesheni ya kazi inayotumiwa na watu kwa zamu.\n\nUnapoanza **zamu**, ZamuVault inafuatilia:\n\n- **Faili mpya** kwenye Downloads, Desktop, Documents na folda nyingine\n- **Programu** zinazosakinishwa au kuondolewa\n- **Mipangilio ya usalama ya Windows**, kama firewall na kinga ya virusi\n- **Chrome na Edge** zilizo wazi na wasifu wake\n\nKabla ya kumkabidhi mtu mwingine, unakagua vilivyoongezeka, unamaliza zamu, na anayefuata anaanza na kompyuta safi. Data yote inabaki kwenye kompyuta hii.',
      en: '**ZamuVault** helps you hand over a shared computer safely, for example an office, library or workstation PC that people use in shifts.\n\nWhen you start a **shift**, ZamuVault keeps track of:\n\n- **New files** in Downloads, Desktop, Documents and other folders\n- **Apps** that get installed or uninstalled\n- **Windows safety settings**, such as the firewall and virus protection\n- **Chrome and Edge** windows that are open, and their profiles\n\nBefore handing over, you review what was added, end the shift, and the next person starts with a clean computer. All data stays on this computer.',
    },
    related: ['shift-start', 'shift-end', 'privacy'],
  },

  // ── Shift ───────────────────────────────────────────────────────────────────────────────────
  {
    id: 'shift-status',
    topic: 'shift',
    keywords: ['hali ya zamu', 'hali ya sasa', 'hali ikoje', 'hali gani', 'zamu inaendelea', 'zamu ya sasa', 'imeanza saa', 'status', 'current shift', 'what is happening', 'whats happening', 'kinasubiri', 'vinasubiri', 'zinasubiri', 'pending', 'muhtasari', 'summary', 'overview', ['hali', 1]],
    question: { sw: 'Hali ya kompyuta hii ikoje sasa?', en: 'What is the status of this computer now?' },
    answer: {
      sw: (ctx, lang) => {
        if (!ctx.shiftActive) {
          return `Kwa sasa **hakuna zamu inayoendelea**, kwa hiyo ufuatiliaji umesimama.\n\n- Folda zinazofuatiliwa: **${ctx.watchedFolders}**\n- Kujifunga kiotomatiki: **${ctx.autoLockEnabled ? `baada ya dakika ${ctx.autoLockMinutes}` : 'kumezimwa'}**\n- PIN ya mmiliki: **${ctx.pinEnabled ? 'imewekwa' : 'haijawekwa'}**\n- Zamu zilizokamilika: **${ctx.completedShifts}**\n\nBonyeza **Anza Zamu** ukiwa tayari kumkabidhi mtu kompyuta.`;
        }
        const browsers = ctx.openBrowsers.length ? `**${ctx.openBrowsers.join(' na ')}** bado iko wazi` : 'Chrome na Edge **zimefungwa**';
        const ready = ctx.pendingFiles === 0 && ctx.pendingApps === 0 && ctx.openBrowsers.length === 0;
        return `**Zamu inaendelea** tangu saa **${time(ctx.startedAt, lang)}**.\n\n- Faili zinazosubiri: **${ctx.pendingFiles}**\n- Programu zinazosubiri: **${ctx.pendingApps}**\n- Vivinjari: ${browsers}\n- Kujifunga kiotomatiki: **${ctx.autoLockEnabled ? `baada ya dakika ${ctx.autoLockMinutes}` : 'kumezimwa'}**\n\n${ready ? 'Kila kitu kimekaguliwa. Kompyuta iko **tayari kukabidhiwa**: maliza zamu.' : 'Kagua vilivyosalia, kisha maliza zamu kabla ya kukabidhi.'}`;
      },
      en: (ctx, lang) => {
        if (!ctx.shiftActive) {
          return `There is **no shift running** right now, so monitoring is paused.\n\n- Watched folders: **${ctx.watchedFolders}**\n- Auto-lock: **${ctx.autoLockEnabled ? `after ${ctx.autoLockMinutes} min` : 'off'}**\n- Owner PIN: **${ctx.pinEnabled ? 'set' : 'not set'}**\n- Completed shifts: **${ctx.completedShifts}**\n\nPress **Start Shift** when you are ready to hand the computer to someone.`;
        }
        const browsers = ctx.openBrowsers.length ? `**${ctx.openBrowsers.join(' and ')}** still open` : 'Chrome and Edge are **closed**';
        const ready = ctx.pendingFiles === 0 && ctx.pendingApps === 0 && ctx.openBrowsers.length === 0;
        return `A **shift is running** since **${time(ctx.startedAt, lang)}**.\n\n- Files waiting: **${ctx.pendingFiles}**\n- Apps waiting: **${ctx.pendingApps}**\n- Browsers: ${browsers}\n- Auto-lock: **${ctx.autoLockEnabled ? `after ${ctx.autoLockMinutes} min` : 'off'}**\n\n${ready ? 'Everything is reviewed. The computer is **ready for handover**: end the shift.' : 'Review what is left, then end the shift before handing over.'}`;
      },
    },
    action: { kind: 'section', section: 'overview', label: { sw: 'Fungua Nyumbani', en: 'Open Home' } },
    related: ['shift-end', 'files-review', 'readiness'],
  },
  {
    id: 'shift-what',
    topic: 'shift',
    keywords: ['zamu ni nini', 'maana ya zamu', 'zamu inamaanisha', 'what is a shift', 'shift means', 'shift ni nini', 'kwa nini zamu'],
    question: { sw: 'Zamu ni nini?', en: 'What is a shift?' },
    answer: {
      sw: '**Zamu** ni kipindi ambacho mtu mmoja anatumia kompyuta. Inaanza unapobonyeza **Anza Zamu** na inaisha unapobonyeza **Maliza Zamu**.\n\nWakati wa zamu ZamuVault inakusanya kila kitu kipya: faili, programu na vivinjari vilivyofunguliwa. Mwisho wa zamu unaamua cha kufanya na kila kimoja, na zamu inahifadhiwa kwenye **Ripoti**.',
      en: 'A **shift** is the period one person uses the computer. It begins when you press **Start Shift** and ends when you press **End Shift**.\n\nDuring a shift ZamuVault collects everything new: files, apps and opened browsers. At the end you decide what to do with each one, and the shift is saved in **Reports**.',
    },
    related: ['shift-start', 'shift-end', 'reports'],
  },
  {
    id: 'shift-start',
    topic: 'shift',
    keywords: ['anza zamu', 'kuanza zamu', 'kuanzisha zamu', 'nianze zamu', 'ninaanzaje', 'nitaanzaje', 'zamu mpya', 'start shift', 'start a shift', 'begin shift', 'begin a shift', 'new shift', ['anza', 1.2], ['=start', 1.2], ['=begin', 1]],
    question: { sw: 'Ninaanzaje zamu?', en: 'How do I start a shift?' },
    answer: {
      sw: '1. Bonyeza **Anza Zamu**: iko kwenye **Nyumbani**, juu ya menyu ya kushoto, au kwenye menyu ya tray.\n2. Andika **jina la anayeshika zamu** ukitaka lionekane kwenye ripoti (si lazima), kisha bonyeza **Anza Zamu**.\n3. Kuanzia hapo ZamuVault inafuatilia faili mpya, programu, mipangilio ya usalama ya Windows na vivinjari.\n4. Mkabidhi mtumiaji kompyuta.\n\nUnaweza pia kubofya kulia aikoni ya ZamuVault kwenye taskbar na kuchagua **Anza zamu**.\n\nFolda za kawaida za Windows (Downloads, Desktop, Documents, Pictures, Videos na Music) zimewashwa tayari. Nyingine unaziongeza kwenye **Mipangilio → Folda Zinazofuatiliwa**.',
      en: '1. Press **Start Shift**: it is on **Home**, at the top of the left menu, or in the tray menu.\n2. Type **who is taking the shift** if you want the name in the report (optional), then press **Start Shift**.\n3. From then on ZamuVault tracks new files, apps, Windows safety settings and browsers.\n4. Hand the computer to the user.\n\nYou can also right-click the ZamuVault icon on the taskbar and choose **Start shift**.\n\nThe usual Windows folders (Downloads, Desktop, Documents, Pictures, Videos and Music) are already on. Add others in **Settings → Watched folders**.',
    },
    action: { kind: 'section', section: 'overview', label: { sw: 'Nenda Nyumbani', en: 'Go to Home' } },
    related: ['shift-end', 'folders', 'shift-status'],
  },
  {
    id: 'shift-end',
    topic: 'shift',
    keywords: ['maliza zamu', 'kumaliza zamu', 'nimalize zamu', 'funga zamu', 'kufunga zamu', 'end shift', 'end the shift', 'finish shift', 'close shift', 'stop shift', 'kukabidhi', 'kabidhi', 'handover', 'hand over', 'nakabidhi', ['maliza', 1.5], ['=finish', 1]],
    question: { sw: 'Ninamalizaje zamu na kukabidhi?', en: 'How do I end a shift and hand over?' },
    answer: {
      sw: '1. Bonyeza **Maliza Zamu** (juu kulia, au kwenye **Nyumbani**).\n2. Mwongozo unakuonyesha **faili mpya**, **programu**, **mipangilio ya Windows iliyobadilika** na **Chrome & Edge**.\n3. Chagua cha kufanya na faili zinazosubiri: ziache, zihamishe kwenye **Recycle Bin**, au **zifute kabisa**. Kama kuna akaunti ambayo haijatoka, itoe hapohapo.\n4. Kama unataka, weka programu mpya kwenye orodha ya vinavyoaminika, omba Windows ifunge vivinjari, na ufunge skrini ya Windows.\n5. Bonyeza **Maliza zamu**.\n\nZamu inahifadhiwa kwenye **Ripoti**. Kama PIN ya mmiliki imewekwa, utaombwa PIN.',
      en: '1. Press **End Shift** (top right, or on **Home**).\n2. The guide shows **new files**, **apps**, **changed Windows settings** and **Chrome & Edge**.\n3. Choose what to do with waiting files: keep them, move them to the **Recycle Bin**, or **delete them for good**. If an account is still signed in, sign it out right there.\n4. Optionally trust the new apps, ask Windows to close the browsers, and lock the Windows screen.\n5. Press **End shift**.\n\nThe shift is saved in **Reports**. If an owner PIN is set, you are asked for it.',
    },
    action: { kind: 'endShift', label: { sw: 'Fungua Maliza Zamu', en: 'Open End Shift' } },
    related: ['readiness', 'files-delete', 'reports'],
  },
  {
    id: 'readiness',
    topic: 'shift',
    keywords: ['utayari', 'tayari kukabidhi', 'orodha ya kukabidhi', 'checklist', 'ready to hand', 'readiness', 'kompyuta safi', 'clean computer', 'asilimia'],
    question: { sw: 'Utayari wa kukabidhi unamaanisha nini?', en: 'What does handover readiness mean?' },
    answer: {
      sw: '**Utayari wa kukabidhi** kwenye Nyumbani unaonyesha kama kompyuta iko safi kwa mtu anayefuata. Unakamilika pale:\n\n- Hakuna **faili** inayosubiri uamuzi\n- Hakuna **programu mpya** inayosubiri ukaguzi\n- Hakuna **mpangilio wa Windows** uliobadilika bila kukaguliwa\n- **Chrome na Edge** zimefungwa na wasifu wake umekaguliwa\n- Angalau **folda** moja inafuatiliwa\n\nKila hatua ina kitufe cha kuifungua moja kwa moja.',
      en: '**Handover readiness** on Home shows whether the computer is clean for the next person. It is complete when:\n\n- No **file** is waiting for a decision\n- No **new app** is waiting for review\n- No changed **Windows setting** is waiting for review\n- **Chrome and Edge** are closed and their profiles reviewed\n- At least one **folder** is watched\n\nEach step has a button that opens it directly.',
    },
    action: { kind: 'section', section: 'overview', label: { sw: 'Tazama orodha', en: 'View the checklist' } },
    related: ['shift-end', 'files-review', 'lock-auto'],
  },

  // ── Files ───────────────────────────────────────────────────────────────────────────────────
  {
    id: 'files-review',
    topic: 'files',
    keywords: ['faili mpya', 'new files', 'new file', 'ukaguzi', 'review', 'kukagua faili', 'kagua faili', 'faili zinaonekana', 'kugundua faili', 'detect', 'downloads', 'vilivyopakuliwa', 'files page', ['faili', 1], ['=file', 1], ['=files', 1]],
    question: { sw: 'Faili mpya zinakaguliwaje?', en: 'How are new files reviewed?' },
    answer: {
      sw: 'Wakati wa zamu, kila faili jipya kwenye folda zinazofuatiliwa (kwa mfano **Downloads**, **Desktop** na **Documents**) linaonekana kwenye ukurasa wa **Ukaguzi**, sekunde chache baada ya kumaliza kuandikwa.\n\nKwa kila faili unaweza:\n\n- **Iache**: faili linabaki na linawekwa kama limekaguliwa\n- **Ondoa**: kuhamisha kwenye **Recycle Bin** au kufuta kabisa\n- **Amini jina hili**: lisiletewe arifa tena\n\nUnaweza kuchagua faili nyingi kwa pamoja, kutafuta kwa jina, na kuchuja: Zote, Zinazosubiri, Zilizohifadhiwa, Zilizofutwa. **Kagua Sasa** inalazimisha ukaguzi wa haraka.',
      en: 'During a shift, every new file in a watched folder (for example **Downloads**, **Desktop** and **Documents**) appears on the **Review** page a few seconds after it finishes writing.\n\nFor each file you can:\n\n- **Keep**: the file stays and is marked as reviewed\n- **Remove**: move it to the **Recycle Bin** or delete it permanently\n- **Trust this name**: no more alerts for it\n\nYou can select many files at once, search by name and filter: All, Pending, Kept, Deleted. **Scan Now** forces a quick check.',
    },
    action: { kind: 'section', section: 'files', label: { sw: 'Fungua Ukaguzi', en: 'Open Review' } },
    related: ['files-delete', 'files-missing', 'folders'],
  },
  {
    id: 'files-delete',
    topic: 'files',
    keywords: ['futa faili', 'kufuta faili', 'ondoa faili', 'kuondoa faili', 'delete file', 'delete files', 'remove file', 'recycle bin', 'recycle', 'futa kabisa', 'delete permanently', 'permanently', 'kurejesha faili', 'restore file', 'nimefuta', 'fute faili', ['futa', 1], ['=fute', 0.8], ['delete', 1]],
    question: { sw: 'Ninaondoaje faili, na linaweza kurudi?', en: 'How do I remove a file, and can it come back?' },
    answer: {
      sw: 'Kwenye **Ukaguzi**, bonyeza **Ondoa** kwenye faili, au chagua faili kadhaa kisha **Futa Zilizochaguliwa**. Utapata njia mbili:\n\n- **Hamisha kwenye Recycle Bin** (inapendekezwa): faili linaweza kurejeshwa kutoka Recycle Bin ya Windows\n- **Futa kabisa**: haliwezi kurejeshwa, na utaombwa kuthibitisha\n\nKwa usalama, ZamuVault inakataa kufuta faili lililobadilika au kuhamishwa baada ya kugunduliwa, au lililo nje ya folda zinazofuatiliwa. Kama faili bado liko wazi kwenye programu nyingine, lifunge kwanza.',
      en: 'On **Review**, press **Remove** on a file, or select several files and press **Delete Selected**. You get two choices:\n\n- **Move to Recycle Bin** (recommended): the file can be restored from the Windows Recycle Bin\n- **Delete permanently**: it cannot be restored, and you must confirm\n\nFor safety, ZamuVault refuses to delete a file that changed or moved after it was detected, or one outside the watched folders. If the file is still open in another app, close it first.',
    },
    action: { kind: 'section', section: 'files', label: { sw: 'Fungua Ukaguzi', en: 'Open Review' } },
    related: ['files-review', 'shift-end', 'trusted'],
  },
  {
    id: 'files-missing',
    topic: 'files',
    keywords: ['haionekani', 'haionyeshi', 'sioni faili', 'faili haionekani', 'haijaonekana', 'haigunduliwi', 'haigundui', 'not showing', 'not appearing', 'not detected', 'doesnt show', 'cant see', 'missing file', 'haipo kwenye ukaguzi'],
    question: { sw: 'Kwa nini faili halionekani kwenye Ukaguzi?', en: 'Why is a file not showing in Review?' },
    answer: {
      sw: 'Angalia mambo haya kwa mpangilio:\n\n1. **Zamu imeanza?** Faili zinafuatiliwa wakati wa zamu tu.\n2. **Folda imewashwa?** Fungua **Mipangilio → Folda Zinazofuatiliwa** na uhakikishe folda hiyo inasema **Inafuatiliwa**.\n3. **Faili limemaliza kupakuliwa?** Linaonekana sekunde chache baada ya kutulia.\n4. **Liko kwenye orodha ya vinavyoaminika?** Majina yaliyoaminiwa hayaletewi arifa.\n5. Bonyeza **Kagua Sasa** kwenye Ukaguzi ili kukagua mara moja.',
      en: 'Check these in order:\n\n1. **Is a shift running?** Files are tracked only during a shift.\n2. **Is the folder switched on?** Open **Settings → Watched folders** and make sure it says **Watching**.\n3. **Has the file finished downloading?** It appears a few seconds after it settles.\n4. **Is it on the trusted list?** Trusted names do not raise alerts.\n5. Press **Scan Now** on Review to check immediately.',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-folders', label: { sw: 'Fungua Folda Zinazofuatiliwa', en: 'Open Watched folders' } },
    related: ['folders', 'trusted', 'shift-start'],
  },
  {
    id: 'folders',
    topic: 'files',
    keywords: ['ongeza folda', 'folda nyingine', 'kuongeza folda', 'add folder', 'add a folder', 'watch folder', 'watch a folder', 'fuatilia folda', 'folda zinazofuatiliwa', 'watched folders', 'chagua folda', 'ondoa folda', 'remove folder', 'washa downloads', ['folda', 1.5], ['folder', 1.5], ['folders', 1.5]],
    question: { sw: 'Ninaongezaje folda ya kufuatiliwa?', en: 'How do I add a folder to watch?' },
    answer: {
      sw: '1. Fungua **Mipangilio → Folda Zinazofuatiliwa**.\n2. Bonyeza **Chagua folda** na uchague folda, au andika njia yake na jina fupi kisha **Ongeza**.\n3. Tumia kitufe cha kila folda kuiwasha au kuisitisha.\n\n**Downloads, Desktop, Documents, Pictures, Videos na Music** zimewashwa tayari: unaweza kuzizima lakini huwezi kuziondoa. Kwa usalama ZamuVault inakataa diski nzima au folda za programu. Wakati wa zamu, kusitisha au kuondoa folda kunahitaji PIN ya mmiliki kama imewekwa.',
      en: '1. Open **Settings → Watched folders**.\n2. Press **Choose folder** and pick a folder, or type its path and a short name, then **Add**.\n3. Use each folder\'s switch to turn it on or pause it.\n\n**Downloads, Desktop, Documents, Pictures, Videos and Music** are already on: you can switch them off but not remove them. For safety ZamuVault refuses a whole drive or program folders. During a shift, pausing or removing a folder needs the owner PIN if one is set.',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-folders', label: { sw: 'Fungua Folda Zinazofuatiliwa', en: 'Open Watched folders' } },
    related: ['files-review', 'files-missing', 'trusted'],
  },
  {
    id: 'trusted',
    topic: 'files',
    keywords: ['vinavyoaminika', 'orodha ya vinavyoaminika', 'trusted', 'trusted list', 'amini jina', 'trust', 'whitelist', 'allow list', 'sitaki arifa', 'ignore', 'puuza', 'isilete arifa', ['amini', 1]],
    question: { sw: 'Orodha ya vinavyoaminika ni nini?', en: 'What is the trusted list?' },
    answer: {
      sw: '**Orodha ya Vinavyoaminika** ni majina ya faili au programu unazozijua, ambazo hazitaletewa arifa wala kusubiri ukaguzi. Mfano: `InvoiceTemplate.pdf` au programu ya kazi mnayoitumia kila siku.\n\n- Ongeza kwenye **Mipangilio → Orodha ya Vinavyoaminika**: andika jina kisha **Ongeza**\n- Au bonyeza **Amini jina hili** kwenye faili, au **Amini** kwenye programu\n- Ondoa jina lolote kwenye orodha hiyo hiyo wakati wowote',
      en: 'The **trusted list** holds names of files or apps you know, which raise no alerts and wait for no review. Example: `InvoiceTemplate.pdf` or a work app you use every day.\n\n- Add in **Settings → Trusted list**: type the name and press **Add**\n- Or press **Trust this name** on a file, or **Trust** on an app\n- Remove any name from the same list at any time',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-trusted', label: { sw: 'Fungua orodha', en: 'Open the list' } },
    related: ['files-review', 'apps', 'notifications'],
  },

  // ── Apps ────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'apps',
    topic: 'apps',
    keywords: ['programu mpya', 'new app', 'new apps', 'installed app', 'imesakinishwa', 'zimesakinishwa', 'kusakinisha', 'installer', 'installers', 'kisakinishi', 'visakinishi', 'msi', 'msix', 'exe', 'software', 'apps page', ['programu', 1.2], ['=app', 0.6], ['=apps', 1]],
    question: { sw: 'ZamuVault inagunduaje programu mpya?', en: 'How does ZamuVault detect new apps?' },
    answer: {
      sw: 'Wakati wa zamu, ukurasa wa **Programu** unaonyesha:\n\n- **Programu zilizosakinishwa** kwenye Windows tangu zamu ianze, pamoja na mchapishaji na njia yake\n- **Visakinishi** vipya (MSI, MSIX, EXE) vilivyohifadhiwa kwenye folda zinazofuatiliwa\n- **Programu zilizoondolewa** kwenye Windows wakati wa zamu\n- **Mipangilio ya usalama ya Windows** na mabadiliko yake\n\nKwa kila moja chagua **Amini** (ni sawa kubaki) au **Ondoa**. Programu ya Windows huondolewa kupitia **Fungua mipangilio ya Windows**, kwa sababu Windows ndiyo inayoiondoa.',
      en: 'During a shift, the **Apps** page shows:\n\n- **Apps installed** on Windows since the shift started, with publisher and path\n- New **installers** (MSI, MSIX, EXE) saved in watched folders\n- **Apps uninstalled** from Windows during the shift\n- **Windows safety settings** and their changes\n\nFor each one choose **Trust** (fine to keep) or **Remove**. A Windows app is removed through **Open Windows settings**, because Windows itself uninstalls it.',
    },
    action: { kind: 'section', section: 'apps', label: { sw: 'Fungua Programu', en: 'Open Apps' } },
    related: ['apps-remove', 'trusted', 'shift-end'],
  },
  {
    id: 'apps-remove',
    topic: 'apps',
    keywords: ['ondoa programu', 'kuondoa programu', 'futa programu', 'uninstall', 'uninstall app', 'remove app', 'remove an app', 'ondoa app'],
    question: { sw: 'Ninaondoaje programu iliyosakinishwa wakati wa zamu?', en: 'How do I remove an app installed during a shift?' },
    answer: {
      sw: '1. Fungua **Programu**.\n2. Kwenye programu husika bonyeza **Ondoa**.\n3. Kama ni programu iliyosakinishwa, ZamuVault inafungua **Mipangilio ya Windows → Installed apps**; ichague hapo na ubonyeze **Uninstall**.\n4. Kama ni kisakinishi (faili), kinahamishwa kama faili jingine.\n\nBaada ya hapo programu inaonekana kama **Imeondolewa**.',
      en: '1. Open **Apps**.\n2. On the app, press **Remove**.\n3. For an installed app, ZamuVault opens **Windows Settings → Installed apps**; select it there and press **Uninstall**.\n4. For an installer (a file), it is removed like any other file.\n\nAfterwards the app shows as **Removed**.',
    },
    action: { kind: 'section', section: 'apps', label: { sw: 'Fungua Programu', en: 'Open Apps' } },
    related: ['apps', 'files-delete'],
  },

  // ── Browsers ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'browsers',
    topic: 'browsers',
    keywords: ['chrome', '=edge', 'microsoft edge', 'kivinjari', 'vivinjari', 'browser', 'browsers', 'wasifu', ['profile', 2], 'akaunti', 'account', 'ameingia', 'signed in', 'gmail'],
    question: { sw: 'ZamuVault inaangalia nini kwenye Chrome na Edge?', en: 'What does ZamuVault check in Chrome and Edge?' },
    answer: {
      sw: 'Ukurasa wa **Vivinjari** unaonyesha:\n\n- Kama dirisha la **Chrome** au **Edge** liko wazi\n- **Wasifu** (profiles) uliopo kwenye Windows hii, na utambulisho wa akaunti **uliofichwa** sehemu\n\nAkaunti mpya ikiingia wakati wa zamu, unapata arifa. Kabla ya kukabidhi, mwambie mtumiaji ahifadhi kazi na afunge vivinjari, au tumia chaguo la kufunga kwenye **Maliza Zamu**.\n\nZamuVault **haisomi manenosiri, cookies, tokeni wala historia** ya kuvinjari. Programu za wavuti kama TikTok au YouTube hazihesabiwi kama kivinjari kilicho wazi.',
      en: 'The **Browsers** page shows:\n\n- Whether a **Chrome** or **Edge** window is open\n- The **profiles** on this Windows, with the account identity **partly masked**\n\nWhen a new account signs in during a shift, you get an alert. Before handover, ask the user to save their work and close the browsers, or use the close option in **End Shift**.\n\nZamuVault **never reads passwords, cookies, tokens or browsing history**. Web apps such as TikTok or YouTube do not count as an open browser.',
    },
    action: { kind: 'section', section: 'browsers', label: { sw: 'Fungua Vivinjari', en: 'Open Browsers' } },
    related: ['browsers-signout', 'browsers-close', 'privacy'],
  },
  {
    id: 'browsers-close',
    topic: 'browsers',
    keywords: ['funga chrome', 'funga edge', 'funga kivinjari', 'kufunga kivinjari', 'close browser', 'close chrome', 'close edge', 'browser still open', 'bado iko wazi', 'bado wazi', 'kivinjari kiko wazi'],
    question: { sw: 'Kivinjari bado kiko wazi, nifanyeje?', en: 'A browser is still open, what do I do?' },
    answer: {
      sw: 'Njia bora ni mtumiaji **ahifadhi kazi yake** kisha afunge madirisha yote ya Chrome au Edge mwenyewe.\n\nKama bado yako wazi wakati wa kumaliza zamu, kwenye **Maliza Zamu → Chrome & Edge** chagua **Omba Windows ifunge madirisha ya Chrome na Edge**. Windows inaomba kivinjari kifunge kwa utaratibu wa kawaida. Kama kazi haijahifadhiwa, kivinjari kinaweza kukataa, na utaonyeshwa hivyo.',
      en: 'The best way is for the user to **save their work** and close all Chrome or Edge windows themselves.\n\nIf they are still open when you end the shift, in **End Shift → Chrome & Edge** choose **Ask Windows to close Chrome and Edge windows**. Windows asks the browser to close normally. If work is unsaved, the browser may refuse, and you will be told.',
    },
    action: { kind: 'section', section: 'browsers', label: { sw: 'Fungua Vivinjari', en: 'Open Browsers' } },
    related: ['browsers', 'shift-end'],
  },
  {
    id: 'browsers-signout',
    topic: 'browsers',
    keywords: [['toka', 2], 'kutoka', 'kujitoa', 'jitoa', ['logout', 3], ['log out', 3], ['sign out', 3], ['signout', 3], 'logout gmail', 'toka gmail', 'toka google', 'futa data ya kuvinjari', 'clear browsing data', 'kusahau kutoka', 'forgot to sign out', 'amesahau', 'facebook', 'instagram', 'mgeni', 'guest', 'inprivate'],
    question: { sw: 'Nitamtoaje mtumiaji kwenye akaunti ya kivinjari?', en: 'How do I sign someone out of a browser account?' },
    answer: {
      sw: 'Kwenye ukurasa wa **Vivinjari**, kila wasifu wenye akaunti una kitufe cha **Toka**. Kinafungua dirisha lenye njia tatu:\n\n1. **Toka kwenye Google/Microsoft mtandaoni**: mbofyo mmoja, inafungua ukurasa rasmi wa kutoka kwenye wasifu huo huo (Gmail, YouTube, Outlook...).\n2. **Futa data ya kuvinjari**: inafungua dirisha la wasifu huo; bonyeza **Ctrl + Shift + Delete**, chagua **Cookies** na **Muda wote**. Hii inatoa tovuti zote, kama Facebook na Instagram.\n3. **Ondoa akaunti kwenye kivinjari**: bofya picha ya wasifu juu kulia, kisha **Sign out**.\n\nUkimaliza, bonyeza **Kagua Tena** kuthibitisha, au **Nimemaliza**.\n\nZamuVault yenyewe **haisomi wala haifuti** manenosiri, cookies au historia: kivinjari ndicho kinachofanya kazi hiyo. Kwa wateja wa muda, tumia dirisha la **Mgeni** (Chrome) au **InPrivate** (Edge).',
      en: 'On the **Browsers** page, every profile with an account has a **Sign out** button. It opens a dialog with three ways:\n\n1. **Sign out of Google/Microsoft on the web**: one click opens the official sign-out page in that same profile (Gmail, YouTube, Outlook...).\n2. **Clear browsing data**: opens a window of that profile; press **Ctrl + Shift + Delete**, choose **Cookies** and **All time**. This signs out of every website, such as Facebook and Instagram.\n3. **Remove the account from the browser**: select the profile picture at the top right, then **Sign out**.\n\nWhen done, press **Scan Browsers** to confirm, or **Done**.\n\nZamuVault itself **never reads or deletes** passwords, cookies or history: the browser does that work. For short-term visitors, use a **Guest** window (Chrome) or **InPrivate** (Edge).',
    },
    action: { kind: 'section', section: 'browsers', label: { sw: 'Fungua Vivinjari', en: 'Open Browsers' } },
    related: ['browsers', 'browsers-close', 'privacy'],
  },
  {
    id: 'left-accounts',
    topic: 'browsers',
    keywords: [['akaunti iko wazi', 4], ['akaunti ya aliyetangulia', 4], ['akaunti imesahaulika', 4], ['haiwezi kuanza zamu', 4], ['siwezi kuanza zamu', 4], 'zamu haianzi', ['toa akaunti zote', 4], ['ni ya kompyuta hii', 4], ['account still signed in', 4], ['forgotten account', 4], ['cannot start shift', 4], ['cannot start a shift', 4], ['sign out all accounts', 4], ['belongs to this pc', 4]],
    question: { sw: 'Kwa nini zamu haianzi, inasema akaunti iko wazi?', en: 'Why does the shift not start and say an account is signed in?' },
    answer: {
      sw: 'Mtu aliyetangulia **hakutoka kwenye akaunti yake** ya Chrome au Edge. Kumlinda, zamu mpya inasubiri mpaka itoke.\n\n1. Bonyeza **Toa akaunti**. Ukurasa rasmi wa kutoka unafunguka.\n2. Akaunti ikibaki, fungua kivinjari, bofya picha ya wasifu, kisha **Sign out**.\n3. Ikitoka, zamu inaweza kuanza.\n\nKama ni akaunti ya mmiliki, chagua **Ni ya kompyuta hii**. Ukiwa umeweka PIN, itaombwa. Akaunti zilizokuwepo tangu mwanzo haziguswi.\n\nHii inafanya kazi ukaguzi wa Chrome na Edge ukiwa umewashwa.',
      en: 'The person before you **did not sign out** of their Chrome or Edge account. To protect them, a new shift waits until it is gone.\n\n1. Press **Sign out the account**. The official sign-out page opens.\n2. If the account stays, open the browser, select the profile picture, then **Sign out**.\n3. Once it is gone, the shift can start.\n\nIf it is the account of the owner, choose **Belongs to this PC**. When a PIN is set, it is asked for. Accounts that were here from the beginning are not touched.\n\nThis works while the Chrome and Edge check is on.',
    },
    action: { kind: 'section', section: 'browsers', label: { sw: 'Fungua Vivinjari', en: 'Open Browsers' } },
    related: ['browsers-signout', 'pin', 'shift-end'],
  },
  {
    id: 'scan-now',
    topic: 'files',
    keywords: [['kagua sasa', 3], ['scan now', 3], 'scan', 'ukaguzi wa haraka', 'kagua kompyuta', 'scan computer', 'check now'],
    question: { sw: 'Kitufe cha Kagua Sasa kinafanya nini?', en: 'What does Scan Now do?' },
    answer: {
      sw: '**Kagua Sasa** inakagua kompyuta mara moja badala ya kusubiri ukaguzi wa kawaida. Dirisha la ukaguzi linaonyesha hatua tatu:\n\n1. **Folda zinazofuatiliwa** (mfano Downloads)\n2. **Programu zilizosakinishwa**\n3. **Vivinjari na wasifu**\n\nUkimaliza unaona muhtasari: faili, programu na wasifu unaosubiri ukaguzi, na vipya vimewekwa alama **Mpya**. Bonyeza **Kagua** kwenda moja kwa moja kwenye kipengele husika.\n\nFaili na programu hukaguliwa wakati wa **zamu** tu.',
      en: '**Scan Now** checks the computer right away instead of waiting for the regular check. The scan dialog shows three steps:\n\n1. **Watched folders** (for example Downloads)\n2. **Installed apps**\n3. **Browsers and profiles**\n\nWhen it finishes you see a summary: files, apps and profiles waiting for review, with new ones marked **New**. Press **Review** to go straight to them.\n\nFiles and apps are checked only during a **shift**.',
    },
    related: ['files-review', 'apps', 'browsers'],
  },

  // ── Lock ────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'lock-auto',
    topic: 'lock',
    keywords: ['kujifunga', 'kujifunga kiotomatiki', 'auto lock', ['autolock', 2], 'auto-lock', 'idle', 'kutotumika', 'bila matumizi', 'funga baada', 'lock after', 'muda wa kufunga', 'timeout', 'inactivity', 'automatic lock', 'inajifunga'],
    question: { sw: 'Kujifunga kiotomatiki kunafanyaje kazi?', en: 'How does auto-lock work?' },
    answer: {
      sw: (ctx) => `Kompyuta isipotumika kwa muda ulioweka, ZamuVault inakuonyesha **onyo lenye saa ya kuhesabu**, kisha **Windows inafunga skrini**. Kompyuta haizimwi na kazi haipotei.\n\n- Muda: dakika **1, 2, 5, 10, 15 au 30**\n- Onyo: sekunde **10, 15 au 30** kabla ya kufunga\n- Kwenye onyo, bonyeza **Endelea kutumia PC** ili kuahirisha\n\nKwa sasa kujifunga ${ctx.autoLockEnabled ? `**kumewashwa: baada ya dakika ${ctx.autoLockMinutes}**` : '**kumezimwa**'}. Badilisha kwenye **Nyumbani → Kujifunga kiotomatiki**, na muda wa onyo kwenye **Mipangilio**. Wakati wa zamu, kuzima kujifunga kunahitaji PIN ya mmiliki kama imewekwa.`,
      en: (ctx) => `When the computer is not used for the time you set, ZamuVault shows a **countdown warning**, then **Windows locks the screen**. The computer is not switched off and no work is lost.\n\n- Time: **1, 2, 5, 10, 15 or 30** minutes\n- Warning: **10, 15 or 30** seconds before locking\n- On the warning, press **Keep using the PC** to postpone\n\nRight now auto-lock is ${ctx.autoLockEnabled ? `**on: after ${ctx.autoLockMinutes} min**` : '**off**'}. Change it on **Home → Auto-lock**, and the warning time in **Settings**. During a shift, switching auto-lock off needs the owner PIN if one is set.`,
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-lock', label: { sw: 'Fungua mipangilio ya kujifunga', en: 'Open auto-lock settings' } },
    related: ['lock-now', 'pin', 'readiness'],
  },
  {
    id: 'lock-now',
    topic: 'lock',
    keywords: ['funga skrini', 'kufunga skrini', 'lock screen', 'lock the screen', 'lock now', 'funga sasa', 'funga kompyuta', 'lock computer', 'lock pc', 'win l', 'funge skrini', ['skrini', 1.5], ['=lock', 1]],
    question: { sw: 'Ninafungaje skrini mara moja?', en: 'How do I lock the screen right away?' },
    answer: {
      sw: 'Bonyeza **Funga Skrini** juu kulia. Windows inafunga skrini mara moja, na inafunguliwa kwa nenosiri au PIN ya Windows ya mtumiaji.\n\nNjia nyingine:\n\n- Bofya kulia aikoni ya ZamuVault kwenye taskbar au tray → **Funga kompyuta**\n- Kibodi: **Windows + L**\n\nKila kufunga kunahesabiwa kwenye **Ripoti** ya zamu.',
      en: 'Press **Lock Screen** at the top right. Windows locks the screen at once, and it opens with the user\'s Windows password or PIN.\n\nOther ways:\n\n- Right-click the ZamuVault icon on the taskbar or tray → **Lock computer**\n- Keyboard: **Windows + L**\n\nEvery lock is counted in the shift **Report**.',
    },
    related: ['lock-auto', 'jumplist'],
  },

  // ── PIN ─────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'pin',
    topic: 'pin',
    keywords: ['weka pin', 'kuweka pin', 'pin ya mmiliki', 'owner pin', 'set pin', 'set a pin', 'badilisha pin', 'change pin', 'ondoa pin', 'remove pin', 'usalama wa mmiliki', 'linda mipangilio', 'protect settings', ['=pin', 1.5]],
    question: { sw: 'PIN ya mmiliki inafanya nini, na ninaiwekaje?', en: 'What does the owner PIN do, and how do I set it?' },
    answer: {
      sw: (ctx) => `**PIN ya mmiliki** inazuia mtumiaji kubadilisha mambo muhimu bila ruhusa yako. Ikiwekwa, inahitajika ili:\n\n- **Kumaliza zamu**\n- Kuzima ufuatiliaji wa folda au vivinjari, kuzima kujifunga au **kuongeza muda wake**, wakati wa zamu\n- Kuzima **kujifungua Windows ikiwaka**\n- **Kuona na kufuta historia** ya zamu zilizopita\n- **Kuhifadhi nakala rudufu** na **kurejesha mipangilio**\n- Kubadilisha au kuondoa PIN yenyewe\n\nIweke kwenye **Mipangilio → Usalama wa mmiliki**: tarakimu **4 hadi 8**, kisha uirudie. PIN haihifadhiwi kama ilivyo wala haionyeshwi popote.\n\nKwa sasa PIN ${ctx.pinEnabled ? '**imewekwa** ✓' : '**haijawekwa**. Inapendekezwa uiweke.'}`,
      en: (ctx) => `The **owner PIN** stops a user from changing important things without your permission. When set, it is needed to:\n\n- **End a shift**\n- Switch off folder or browser monitoring, or switch off or **lengthen auto-lock**, during a shift\n- Stop ZamuVault from **opening with Windows**\n- **See and clear** the history of past shifts\n- **Save a backup** and **restore settings**\n- Change or remove the PIN itself\n\nSet it in **Settings → Owner security**: **4 to 8** digits, then repeat it. The PIN is never stored as typed and is never shown anywhere.\n\nRight now the PIN is ${ctx.pinEnabled ? '**set** ✓' : '**not set**. Setting one is recommended.'}`,
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-security', label: { sw: 'Fungua Usalama wa mmiliki', en: 'Open Owner security' } },
    related: ['pin-locked', 'pin-forgot', 'shift-end'],
  },
  {
    id: 'pin-locked',
    topic: 'pin',
    keywords: ['pin imefungwa', 'pin locked', 'majaribio', 'attempts', 'wrong pin', 'pin si sahihi', 'pin imekataa', 'pin inakataa', 'subiri dakika', 'too many', 'locked out', 'dakika 5'],
    question: { sw: 'Kwa nini PIN imefungwa kwa muda?', en: 'Why is the PIN locked for a while?' },
    answer: {
      sw: 'Kwa usalama, baada ya **majaribio 5 ya PIN yasiyo sahihi**, PIN inafungwa kwa **dakika 5**. Hii inazuia mtu kujaribu namba moja baada ya nyingine hadi aipate.\n\nSubiri dakika hizo ziishe, kisha andika PIN sahihi. Muda ukiisha, majaribio yanaanza upya.',
      en: 'For safety, after **5 wrong PIN attempts** the PIN is locked for **5 minutes**. This stops anyone from trying number after number until they guess it.\n\nWait for those minutes to pass, then enter the correct PIN. After the wait, the attempts start again.',
    },
    related: ['pin', 'pin-forgot'],
  },
  {
    id: 'pin-forgot',
    topic: 'pin',
    keywords: ['nimesahau pin', 'sahau pin', 'nimesahau', 'forgot pin', 'forgot my pin', 'forget pin', 'lost pin', 'reset pin', 'kurejesha pin', 'pin imesahaulika'],
    question: { sw: 'Nimesahau PIN ya mmiliki, nifanyeje?', en: 'I forgot the owner PIN, what can I do?' },
    answer: {
      sw: 'Kwa usalama, **PIN haiwezi kuonyeshwa wala kurejeshwa** ndani ya ZamuVault, kwa sababu imehifadhiwa kwa njia isiyoweza kusomeka. Hii ndiyo inayomzuia mtu mwingine kuipita.\n\n- Jaribu PIN unazokumbuka kwa utulivu. Baada ya makosa 5, subiri dakika 5.\n- Kama huikumbuki kabisa, mmiliki wa kompyuta anaweza kuweka ZamuVault upya kupitia **Mipangilio ya Windows → Apps → Installed apps → ZamuVault → Advanced options → Reset**. Hii inafuta data ya ZamuVault kwenye kompyuta hii, ikiwemo PIN na historia.\n\nKidokezo: hifadhi **nakala rudufu ya mipangilio** mara kwa mara. Nakala haina PIN, kwa hiyo unaweza kuirejesha baadaye na kuweka PIN mpya.',
      en: 'For safety, **the PIN cannot be shown or recovered** inside ZamuVault, because it is stored in a form that cannot be read back. That is what stops anyone from getting around it.\n\n- Calmly try the PINs you remember. After 5 mistakes, wait 5 minutes.\n- If you cannot remember it at all, the computer\'s owner can reset ZamuVault in **Windows Settings → Apps → Installed apps → ZamuVault → Advanced options → Reset**. This erases ZamuVault\'s data on this computer, including the PIN and history.\n\nTip: save a **settings backup** regularly. A backup has no PIN, so you can restore it later and set a new PIN.',
    },
    related: ['pin', 'backup'],
  },

  // ── Reports ─────────────────────────────────────────────────────────────────────────────────
  {
    id: 'reports',
    topic: 'reports',
    keywords: ['ripoti', 'report', 'reports', 'historia', 'history', 'csv', 'pdf', 'chapisha', 'print', 'excel', 'zamu zilizopita', 'previous shifts', 'past shifts', 'takwimu', 'statistics', 'zilizopita', 'zamu za jana', '=jana', 'yesterday', 'zamu zilizokamilika'],
    question: { sw: 'Ninapataje ripoti ya zamu?', en: 'How do I get a shift report?' },
    answer: {
      sw: 'Ukurasa wa **Ripoti** unaonyesha **zamu ya sasa** na **historia ya zamu zilizopita**: muda, faili zilizoachwa na zilizoondolewa, programu, vivinjari na mara skrini ilipofungwa. **Kumbukumbu za matumizi** zinaonyesha kila tukio na saa yake, hata kwa zamu iliyopita.\n\n- **Hifadhi CSV**: faili la kufungua kwenye Excel\n- **Chapisha / PDF**: chapisha au hifadhi kama PDF\n\nZamu **8** za karibuni zinaonekana kwanza, na hadi **25** zinahifadhiwa kwenye kompyuta hii. PIN ya mmiliki ikiwekwa, zamu zilizopita zinafunguliwa kwa PIN na zinajifunga ukiondoka. Ripoti zinatengenezwa hapa hapa na hazitumwi mtandaoni.',
      en: 'The **Reports** page shows the **current shift** and the **history of past shifts**: duration, files kept and removed, apps, browsers and how often the screen was locked. The **activity record** shows every event with its time, for past shifts too.\n\n- **Save CSV**: a file to open in Excel\n- **Print / PDF**: print or save as PDF\n\nThe latest **8** shifts show first, and up to **25** are kept on this computer. With an owner PIN, past shifts open with the PIN and close again when you leave. Reports are made right here and never sent online.',
    },
    action: { kind: 'section', section: 'reports', label: { sw: 'Fungua Ripoti', en: 'Open Reports' } },
    related: ['history-clear', 'backup', 'shift-end'],
  },
  {
    id: 'safety-settings',
    topic: 'apps',
    keywords: ['firewall', 'tamper', 'tamper protection', 'antivirus', 'defender', 'kinga ya virusi', 'mipangilio ya usalama', 'safety settings', 'windows settings changed', 'mpangilio umebadilika', 'uac', 'remote desktop', 'dns', 'proxy', 'hosts', 'startup programs', 'programu zinazojiwasha', 'si salama', 'at risk'],
    question: { sw: 'ZamuVault inalindaje mipangilio ya Windows?', en: 'How does ZamuVault protect the Windows settings?' },
    answer: {
      sw: 'Zamu ikianza, ZamuVault inakumbuka hali ya mipangilio kumi ya usalama: firewall, kinga ya virusi, Tamper Protection, UAC, Remote Desktop, programu zinazojiwasha, proxy, DNS, faili la hosts na kivinjari chaguo-msingi.\n\n- Kitu **kikibadilika**, unapata arifa inayoonyesha kilivyokuwa na kilivyo sasa\n- Kilicho hatarini kinaandikwa **Si salama**, hata kama kilikuwa hivyo kabla ya zamu\n- **Fungua Windows** inakupeleka kwenye ukurasa wa kukirekebisha\n\nZamuVault **inaona na kukujulisha**. Haizuii mabadiliko na haibadilishi chochote yenyewe.',
      en: 'When a shift starts, ZamuVault remembers ten safety settings: firewall, virus protection, Tamper Protection, UAC, Remote Desktop, startup programs, proxy, DNS, the hosts file and the default browser.\n\n- When one **changes**, you get an alert that shows how it was and how it is now\n- Anything unsafe is marked **At risk**, even if it was like that before the shift\n- **Open in Windows** takes you to the page where you can fix it\n\nZamuVault **sees and tells you**. It does not block changes and never changes anything itself.',
    },
    action: { kind: 'section', section: 'apps', label: { sw: 'Fungua Programu', en: 'Open Apps' } },
    related: ['activity-record', 'privacy', 'shift-end'],
  },
  {
    id: 'activity-record',
    topic: 'reports',
    keywords: ['kumbukumbu', 'kumbukumbu za matumizi', 'activity record', 'activity log', 'nani alifanya', 'who did', 'saa ya tukio', 'matukio', 'events', 'timeline', 'records'],
    question: { sw: 'Kumbukumbu za matumizi zinarekodi nini?', en: 'What does the activity record keep?' },
    answer: {
      sw: '**Kumbukumbu za matumizi** kwenye **Ripoti** zinaandika kila tukio la zamu na saa yake: faili mpya na maamuzi yako, programu, mipangilio ya Windows, vivinjari na akaunti, skrini kufungwa, kompyuta kulala, na PIN isiyo sahihi.\n\n- Chuja kwa aina, au fungua kumbukumbu ya **zamu iliyopita** kutoka kwenye historia (kwa PIN kama imewekwa)\n- Zinaingia pia kwenye **PDF** na **CSV**\n\nZinaandikwa **wakati wa zamu tu**, zinabaki kwenye kompyuta hii, na hazina tovuti, unachoandika wala yaliyomo kwenye faili. Ukifuta historia, zinafutwa nayo.',
      en: 'The **activity record** in **Reports** writes down every event of a shift with its time: new files and your decisions, apps, Windows settings, browsers and accounts, screen locks, sleep, and wrong PIN entries.\n\n- Filter by kind, or open the record of a **past shift** from the history (with the PIN if one is set)\n- It is part of the **PDF** and **CSV** too\n\nIt is written **only during a shift**, stays on this computer, and never holds websites, typing or file contents. Clearing the history clears it too.',
    },
    action: { kind: 'section', section: 'reports', label: { sw: 'Fungua Ripoti', en: 'Open Reports' } },
    related: ['reports', 'safety-settings', 'privacy'],
  },
  {
    id: 'history-clear',
    topic: 'reports',
    keywords: ['futa historia', 'kufuta historia', 'clear history', 'delete history', 'ondoa historia', 'erase history', 'safisha historia', 'fute historia', 'historia yote'],
    question: { sw: 'Ninafutaje historia ya zamu?', en: 'How do I clear the shift history?' },
    answer: {
      sw: 'Kwenye **Ripoti**, bonyeza **Futa historia** na uthibitishe. Zamu zote zilizohifadhiwa zinafutwa; **zamu inayoendelea haiguswi**.\n\nHatua hii **haiwezi kutenduliwa**, na inahitaji PIN ya mmiliki kama imewekwa. Kama unataka kuweka kumbukumbu, hifadhi CSV au nakala rudufu kwanza.',
      en: 'On **Reports**, press **Clear history** and confirm. All saved shifts are erased; **the running shift is not touched**.\n\nThis **cannot be undone**, and it needs the owner PIN if one is set. If you want a record, save a CSV or a backup first.',
    },
    action: { kind: 'section', section: 'reports', label: { sw: 'Fungua Ripoti', en: 'Open Reports' } },
    related: ['reports', 'backup'],
  },

  // ── Updates ─────────────────────────────────────────────────────────────────────────────────
  {
    id: 'updates',
    topic: 'updates',
    keywords: ['sasisho', 'kusasisha', ['sasish', 1.5], 'update', 'updates', 'updating', 'upgrade', 'toleo jipya', 'new version', 'latest version', 'wingu', 'cloud icon', 'microsoft store'],
    question: { sw: 'ZamuVault inasasishwaje?', en: 'How is ZamuVault updated?' },
    answer: {
      sw: (ctx) => `ZamuVault inakagua **Microsoft Store** yenyewe inapofunguliwa na angalau kila **saa moja**. Toleo jipya likitoka:\n\n1. Kitufe chenye alama ya **wingu** kinajitokeza chenyewe juu kulia.\n2. Kibofye mara moja. Kinageuka duara na **kinajijaza** kadri sasisho linavyopakuliwa na kusakinishwa.\n3. Duara likijaa, ZamuVault **inajifungua upya yenyewe**, na dirisha la "Karibu" linaonyesha toleo jipya.\n\nMipangilio, historia na zamu inayoendelea **havipotei**. Sasisho linatoka Microsoft Store pekee na limesainiwa na Microsoft.\n\n${ctx.updateAvailable ? 'Kwa sasa **sasisho jipya liko tayari** kwa ajili yako.' : `Uko kwenye **ZamuVault ${ctx.version}**.`}`,
      en: (ctx) => `ZamuVault checks the **Microsoft Store** by itself when it opens and at least **once an hour**. When a new version is out:\n\n1. A **cloud** button appears by itself at the top right.\n2. Press it once. It turns into a disc that **fills up** while the update downloads and installs.\n3. When it is full, ZamuVault **reopens by itself**, and the "Welcome" window shows the new version.\n\nSettings, history and a running shift are **kept**. Updates come only from the Microsoft Store and are signed by Microsoft.\n\n${ctx.updateAvailable ? 'Right now **a new update is ready** for you.' : `You are on **ZamuVault ${ctx.version}**.`}`,
    },
    action: { kind: 'updates', label: { sw: 'Angalia sasisho', en: 'Check for updates' } },
    related: ['version', 'whats-new', 'privacy'],
  },
  {
    id: 'version',
    topic: 'updates',
    keywords: ['toleo gani', 'version gani', 'toleo la sasa', 'toleo lililopo', 'which version', 'what version', 'current version', 'version number', 'namba ya toleo', ['toleo', 1.5], ['version', 1.5]],
    question: { sw: 'Nina toleo gani la ZamuVault?', en: 'Which version of ZamuVault do I have?' },
    answer: {
      sw: (ctx) => `Kompyuta hii ina **ZamuVault ${ctx.version}**. ${ctx.updateAvailable ? 'Kuna **sasisho jipya** linalokusubiri: bofya alama ya **wingu** juu kulia.' : 'Unaweza kuangalia sasisho kwenye **Mipangilio → Sasisho la programu**.'}`,
      en: (ctx) => `This computer has **ZamuVault ${ctx.version}**. ${ctx.updateAvailable ? 'A **new update** is waiting: press the **cloud** at the top right.' : 'You can check for updates in **Settings → App updates**.'}`,
    },
    action: { kind: 'updates', label: { sw: 'Angalia sasisho', en: 'Check for updates' } },
    related: ['updates', 'whats-new'],
  },
  {
    id: 'whats-new',
    topic: 'updates',
    keywords: ['kipya', 'mapya', 'nini kipya', 'whats new', 'what is new', 'what changed', 'mabadiliko', 'changes', 'release notes', 'vipengele vipya', 'new features'],
    question: { sw: 'Kuna nini kipya katika toleo hili?', en: 'What is new in this version?' },
    answer: {
      sw: 'Baada ya kila sasisho, dirisha dogo linaonyesha mapya mara moja. Unaweza kuliona tena wakati wowote kwenye **Mipangilio → Sasisho la programu → Kipya katika toleo hili**.\n\nKwa ufupi, matoleo ya karibuni yameleta: sasisho ndani ya app kwa mbofyo mmoja, mwongozo wa kuanza, PIN imara zaidi, aikoni ya Desktop, nembo ya sikukuu, na mimi, Msaidizi wa ZamuVault.',
      en: 'After every update, a small window shows what is new once. You can see it again at any time in **Settings → App updates → What\'s new in this version**.\n\nIn short, recent versions brought: one-click in-app updates, a setup guide, a stronger PIN, a Desktop icon, a holiday logo, and me, the ZamuVault Assistant.',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-updates', label: { sw: 'Fungua Sasisho la programu', en: 'Open App updates' } },
    related: ['updates', 'version'],
  },

  // ── Startup, tray, Desktop ──────────────────────────────────────────────────────────────────
  {
    id: 'startup',
    topic: 'startup',
    keywords: ['ikiwaka', 'pc ikiwaka', 'kompyuta ikiwaka', 'windows ikiwaka', 'washa kiotomatiki', 'ianze yenyewe', 'kuanza na windows', 'start with windows', 'windows starts', 'at sign in', 'on boot', '=boot', 'run at startup', 'open automatically', ['startup', 2]],
    question: { sw: 'Ninaifanyaje ZamuVault ianze PC ikiwaka?', en: 'How do I make ZamuVault start with Windows?' },
    answer: {
      sw: (ctx) => `Fungua **Mipangilio → Kuanzisha na kuendesha nyuma** na uwashe **Washa Kiotomatiki PC Ikiwaka**. Ukiingia kwenye Windows, ZamuVault inaanza yenyewe ikiwa imefichwa kwenye **tray** (karibu na saa) na inaendelea kufuatilia.\n\nKama uliizima kwenye **Task Manager → Startup apps** ya Windows, iwashe pia hapo, kwa sababu Windows inaheshimu chaguo lako.\n\nKwa sasa chaguo hili ${ctx.runAtStartup ? '**limewashwa** ✓' : '**limezimwa**'}.`,
      en: (ctx) => `Open **Settings → Startup and background** and switch on **Start automatically when the PC starts**. When you sign in to Windows, ZamuVault starts by itself, hidden in the **tray** (next to the clock), and keeps monitoring.\n\nIf you turned it off in Windows **Task Manager → Startup apps**, switch it on there too, because Windows respects your choice.\n\nRight now this option is ${ctx.runAtStartup ? '**on** ✓' : '**off**'}.`,
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-startup', label: { sw: 'Fungua Kuanzisha', en: 'Open Startup' } },
    related: ['tray', 'desktop-icon'],
  },
  {
    id: 'tray',
    topic: 'startup',
    keywords: ['tray', 'karibu na saa', 'notification area', 'nyuma', 'background', 'imefichwa', 'hidden', 'toka', '=quit', '=exit', 'kuzima zamuvault', 'kufunga zamuvault', 'close zamuvault', 'close the app', 'funga app', 'imejificha'],
    question: { sw: 'ZamuVault inaendeleaje kufanya kazi nyuma?', en: 'How does ZamuVault keep running in the background?' },
    answer: {
      sw: 'ZamuVault ikianza pamoja na Windows, inakaa kwenye **tray** (eneo la aikoni karibu na saa) na inaendelea kufuatilia bila dirisha.\n\n- **Bofya** aikoni yake kufungua dirisha\n- **Bofya kulia** kupata: Anza zamu, Kagua faili, Ripoti, Sasisho, Funga kompyuta na **Toka**\n\n**Toka** inafunga ZamuVault kabisa. Kama zamu inaendelea, ni vizuri kuiacha ifanye kazi hadi umalize zamu.',
      en: 'When ZamuVault starts with Windows, it sits in the **tray** (the icon area next to the clock) and keeps monitoring without a window.\n\n- **Click** its icon to open the window\n- **Right-click** for: Start shift, Review files, Reports, Updates, Lock computer and **Quit**\n\n**Quit** closes ZamuVault completely. If a shift is running, it is best to leave it running until you end the shift.',
    },
    related: ['startup', 'jumplist', 'notifications'],
  },
  {
    id: 'desktop-icon',
    topic: 'startup',
    keywords: ['aikoni kwenye desktop', 'aikoni ya desktop', 'icon kwenye desktop', 'desktop icon', 'desktop shortcut', 'shortcut', 'njia ya mkato', 'aikoni', 'icon', ['desktop', 1]],
    question: { sw: 'Ninawekaje aikoni ya ZamuVault kwenye Desktop?', en: 'How do I put a ZamuVault icon on the Desktop?' },
    answer: {
      sw: 'Fungua **Mipangilio → Kuanzisha na kuendesha nyuma** na uwashe **Aikoni kwenye Desktop**. Aikoni inaonekana kwenye Desktop mara moja, na inaendelea kufanya kazi baada ya kila sasisho. Kuizima kunaiondoa.\n\nZamuVault pia iko kwenye **Start menu** kila wakati, na unaweza kuibandika kwenye taskbar: bofya kulia → **Pin to taskbar**.',
      en: 'Open **Settings → Startup and background** and switch on **Desktop icon**. The icon appears on the Desktop at once and keeps working after every update. Switching it off removes it.\n\nZamuVault is also always in the **Start menu**, and you can pin it to the taskbar: right-click → **Pin to taskbar**.',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-startup', label: { sw: 'Fungua Kuanzisha', en: 'Open Startup' } },
    related: ['startup', 'tray'],
  },
  {
    id: 'jumplist',
    topic: 'startup',
    keywords: ['jump list', 'njia za haraka', 'bofya kulia', 'kubofya kulia', 'right click', 'taskbar', 'quick actions', 'vitendo vya haraka', 'shortcut keys', 'kibodi', 'keyboard', 'f1'],
    question: { sw: 'Kuna njia za haraka za kutumia ZamuVault?', en: 'Are there quick ways to use ZamuVault?' },
    answer: {
      sw: 'Ndiyo:\n\n- **Bofya kulia** aikoni ya ZamuVault kwenye **taskbar**: Anza zamu, Kagua faili, Ripoti, Funga kompyuta\n- **Bofya kulia** aikoni kwenye **tray**: vitendo hivyo pamoja na Sasisho na Toka\n- Kibodi: **F1** inafungua Msaidizi huyu, **Windows + L** inafunga skrini\n- Kwenye arifa, bonyeza ili kwenda moja kwa moja kwenye kitu husika',
      en: 'Yes:\n\n- **Right-click** the ZamuVault icon on the **taskbar**: Start shift, Review files, Reports, Lock computer\n- **Right-click** the **tray** icon: the same actions plus Updates and Quit\n- Keyboard: **F1** opens this Assistant, **Windows + L** locks the screen\n- In a notification, click to go straight to the item',
    },
    related: ['tray', 'notifications', 'lock-now'],
  },
  {
    id: 'notifications',
    topic: 'settings',
    keywords: ['arifa', 'notification', 'notifications', 'alerts', 'alert', 'kengele', 'bell', 'toast', 'arifa nyingi', 'too many alerts', 'soma zote'],
    question: { sw: 'Arifa za ZamuVault zinafanyaje kazi?', en: 'How do ZamuVault notifications work?' },
    answer: {
      sw: 'Wakati wa zamu, ZamuVault inakuarifu kuhusu **faili mpya**, **visakinishi**, **programu zinazosakinishwa au kuondolewa**, **mipangilio ya Windows iliyobadilika** na **akaunti zinazoingia kwenye kivinjari**.\n\n- Arifa za Windows zinaonekana pembeni ya skrini, na matukio yanayokaribiana yanaunganishwa pamoja\n- **Kengele** juu kulia inaonyesha arifa zote za zamu; bonyeza **Soma zote** kuziweka kama zimesomwa\n- Bonyeza arifa ili kwenda moja kwa moja kwenye kitu husika\n\nKama jina fulani linakuletea arifa mara kwa mara, liweke kwenye **orodha ya vinavyoaminika**.',
      en: 'During a shift, ZamuVault tells you about **new files**, **installers**, **apps installed or uninstalled**, **changed Windows settings** and **accounts signing in to a browser**.\n\n- Windows notifications appear at the side of the screen, and events close together are grouped\n- The **bell** at the top right lists all alerts of the shift; press **Mark all as read**\n- Click an alert to go straight to the item\n\nIf a name keeps raising alerts, put it on the **trusted list**.',
    },
    related: ['trusted', 'files-review', 'browsers'],
  },

  // ── Privacy, data, backup ───────────────────────────────────────────────────────────────────
  {
    id: 'privacy',
    topic: 'privacy',
    keywords: ['faragha', 'privacy', 'data yangu', 'my data', 'mtandaoni', 'inatuma', 'send data', 'sends data', 'upload', 'cloud', 'server', 'salama', 'safe', 'secure', 'usalama wa data', 'nenosiri', 'manenosiri', 'password', 'passwords', 'cookies', 'inasoma', 'does it read', 'spy', 'inapeleleza', 'siri'],
    question: { sw: 'Data yangu iko salama? ZamuVault inasoma nini?', en: 'Is my data safe? What does ZamuVault read?' },
    answer: {
      sw: '**Data yote ya ZamuVault inabaki kwenye kompyuta hii.** Haitumwi mtandaoni, haipelekwi kwa mtu yeyote, na hakuna akaunti ya kuingia.\n\nZamuVault inaona tu:\n\n- **Jina, ukubwa na mahali** pa faili mpya (si ndani ya faili)\n- Programu zilizosakinishwa kwenye Windows\n- Hali ya mipangilio ya usalama ya Windows (firewall, kinga ya virusi, programu zinazojiwasha na mingine)\n- Kama Chrome au Edge iko wazi, na majina ya wasifu na akaunti zake\n\nHaisomi **manenosiri, cookies, tokeni wala historia** ya kuvinjari. Hata mimi, Msaidizi, ninajibu ndani ya kompyuta hii bila kutuma maswali yako popote, na mazungumzo yetu yanafutika zamu ikianza au ikiisha. Intaneti inatumika tu na Microsoft Store kwa ajili ya sasisho.',
      en: '**All ZamuVault data stays on this computer.** It is not sent online, not shared with anyone, and there is no account to sign in to.\n\nZamuVault only sees:\n\n- The **name, size and location** of new files (not their contents)\n- Apps installed on Windows\n- The state of the Windows safety settings (firewall, virus protection, startup programs and others)\n- Whether Chrome or Edge is open, and the names of profiles and their accounts\n\nIt never reads **passwords, cookies, tokens or browsing history**. Even I, the Assistant, answer inside this computer without sending your questions anywhere, and our chat is erased when a shift starts or ends. The internet is used only by the Microsoft Store for updates.',
    },
    related: ['browsers', 'offline', 'backup'],
  },
  {
    id: 'offline',
    topic: 'privacy',
    keywords: [['bila wifi', 2.5], ['without wifi', 2.5], 'bila intaneti', 'bila mtandao', 'offline', 'no internet', 'without internet', 'intaneti', 'internet', 'mtandao', 'data bundle', 'bando'],
    question: { sw: 'ZamuVault inahitaji intaneti?', en: 'Does ZamuVault need the internet?' },
    answer: {
      sw: '**Hapana.** Kila kitu kinafanya kazi bila intaneti: zamu, ukaguzi wa faili, programu, vivinjari, kujifunga, ripoti, na mimi Msaidizi.\n\nIntaneti inahitajika tu kwa **sasisho** kupitia Microsoft Store. Bila intaneti, ZamuVault inaendelea kufanya kazi kawaida na itakagua sasisho ikiunganishwa tena.',
      en: '**No.** Everything works without the internet: shifts, file review, apps, browsers, auto-lock, reports, and me, the Assistant.\n\nThe internet is needed only for **updates** through the Microsoft Store. Offline, ZamuVault keeps working normally and checks for updates once you are connected again.',
    },
    related: ['privacy', 'updates'],
  },
  {
    id: 'backup',
    topic: 'privacy',
    keywords: ['nakala rudufu', 'backup', 'back up', 'hifadhi mipangilio', 'rejesha mipangilio', 'restore settings', 'export settings', 'import settings', 'kompyuta nyingine', 'another computer', 'new computer', 'kuhamisha mipangilio', 'move settings', 'json'],
    question: { sw: 'Ninahifadhi na kurejeshaje mipangilio?', en: 'How do I back up and restore settings?' },
    answer: {
      sw: 'Fungua **Mipangilio → Nakala rudufu ya mipangilio**:\n\n- **Hifadhi mipangilio**: inaandika faili moja (JSON) lenye folda, orodha ya vinavyoaminika, historia ya zamu, kujifunga na kuanza na Windows\n- **Rejesha mipangilio**: chagua faili ulilohifadhi; mipangilio ya sasa inabadilishwa nalo. Zamu inayoendelea haiguswi\n\nNakala **haina PIN ya mmiliki**, kwa usalama. Inafaa pia kuhamisha mipangilio kwenda kompyuta nyingine. Kuhifadhi na kurejesha kunahitaji PIN kama imewekwa.',
      en: 'Open **Settings → Settings backup**:\n\n- **Save settings**: writes one file (JSON) with folders, the trusted list, shift history, auto-lock and start with Windows\n- **Restore settings**: pick a file you saved; the current settings are replaced by it. A running shift is not touched\n\nFor safety the backup **never contains the owner PIN**. It is also how you move settings to another computer. Saving and restoring need the PIN if one is set.',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-backup', label: { sw: 'Fungua Nakala rudufu', en: 'Open Backup' } },
    related: ['reports', 'pin-forgot', 'privacy'],
  },

  // ── Settings & help ─────────────────────────────────────────────────────────────────────────
  {
    id: 'language',
    topic: 'settings',
    keywords: ['lugha', 'language', 'kiswahili', 'swahili', 'english', 'kiingereza', 'badilisha lugha', 'change language'],
    question: { sw: 'Ninabadilishaje lugha?', en: 'How do I change the language?' },
    answer: {
      sw: 'Bonyeza **SW** au **EN** juu kulia. Lugha inabadilika mara moja kwenye skrini, arifa, ripoti na majibu yangu. Unaweza pia kuibadilisha kwenye **Mipangilio → Mwonekano na lugha**.',
      en: 'Press **SW** or **EN** at the top right. The language changes at once on screen, in notifications, reports and my answers. You can also change it in **Settings → Appearance and language**.',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-appearance', label: { sw: 'Fungua Mwonekano', en: 'Open Appearance' } },
    related: ['theme'],
  },
  {
    id: 'theme',
    topic: 'settings',
    keywords: ['giza', 'usiku', 'dark', 'dark mode', 'mwanga', 'mchana', 'light', 'light mode', 'theme', 'mwonekano', 'rangi', 'colors'],
    question: { sw: 'Ninabadilishaje mwonekano (giza au mwanga)?', en: 'How do I switch between dark and light?' },
    answer: {
      sw: 'Bonyeza kitufe cha **jua/mwezi** juu kulia kubadili kati ya **mwanga** na **giza**. Kwenye **Mipangilio → Mwonekano na lugha** unaweza pia kuchagua **System (Windows)**, ili ZamuVault ifuate mwonekano wa Windows yenyewe.',
      en: 'Press the **sun/moon** button at the top right to switch between **light** and **dark**. In **Settings → Appearance and language** you can also choose **System (Windows)**, so ZamuVault follows Windows by itself.',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-appearance', label: { sw: 'Fungua Mwonekano', en: 'Open Appearance' } },
    related: ['language'],
  },
  {
    id: 'requirements',
    topic: 'settings',
    keywords: ['windows 10', 'windows 11', 'mahitaji', 'requirements', 'inafanya kazi kwenye', 'compatible', 'mac', 'macos', 'linux', 'simu', 'phone', 'android', 'iphone'],
    question: { sw: 'ZamuVault inafanya kazi kwenye kompyuta gani?', en: 'Which computers does ZamuVault run on?' },
    answer: {
      sw: 'ZamuVault ni programu ya **Windows 10 na Windows 11** (64-bit), inayopatikana kupitia **Microsoft Store**. Haipatikani kwa macOS, Linux wala simu kwa sasa.',
      en: 'ZamuVault is an app for **Windows 10 and Windows 11** (64-bit), available from the **Microsoft Store**. It is not available for macOS, Linux or phones at this time.',
    },
    related: ['updates', 'what-is'],
  },
  {
    id: 'uninstall',
    topic: 'settings',
    keywords: ['kuondoa zamuvault', 'futa zamuvault', 'ondoa zamuvault', 'uninstall zamuvault', 'remove zamuvault', 'delete zamuvault', 'kuiondoa'],
    question: { sw: 'Ninaondoaje ZamuVault kwenye kompyuta?', en: 'How do I uninstall ZamuVault?' },
    answer: {
      sw: 'Kama ni lazima: maliza zamu kwanza, kisha nenda **Start → bofya kulia ZamuVault → Uninstall**, au **Mipangilio ya Windows → Apps → Installed apps → ZamuVault → Uninstall**.\n\nKama unataka kuweka mipangilio, hifadhi **nakala rudufu** kabla ya kuiondoa.',
      en: 'If you must: end the shift first, then go to **Start → right-click ZamuVault → Uninstall**, or **Windows Settings → Apps → Installed apps → ZamuVault → Uninstall**.\n\nTo keep your settings, save a **backup** before uninstalling.',
    },
    related: ['backup', 'pin-forgot'],
  },
  {
    id: 'troubleshoot',
    topic: 'settings',
    keywords: ['tatizo', 'matatizo', 'problem', 'issue', 'bug', 'hitilafu', 'error', 'kosa', 'haifanyi kazi', 'not working', 'imekwama', 'inakwama', 'stuck', 'polepole', 'slow', 'inasubiri huduma', 'waiting for service', 'muunganisho umekatika', 'connection lost', 'haifunguki', 'wont open', 'msaada zaidi', 'support', 'mawasiliano', 'contact'],
    question: { sw: 'ZamuVault ina tatizo, nifanyeje?', en: 'ZamuVault has a problem, what should I do?' },
    answer: {
      sw: 'Jaribu hatua hizi:\n\n1. Ukiona **"Inasubiri huduma ya ZamuVault"**, subiri sekunde chache au bonyeza **Jaribu tena**. Huduma ya ndani inajiunganisha upya yenyewe.\n2. Funga ZamuVault kabisa (**tray → Toka**), kisha uifungue tena.\n3. Hakikisha uko kwenye toleo jipya: **Mipangilio → Sasisho la programu → Angalia sasisho**.\n4. Washa kompyuta upya kama tatizo linaendelea.\n\nTatizo likibaki, liripoti kupitia ukurasa wa ZamuVault kwenye **Microsoft Store**, ukieleza ulichokuwa ukifanya na ujumbe ulioona.',
      en: 'Try these steps:\n\n1. If you see **"Waiting for the ZamuVault service"**, wait a few seconds or press **Try again**. The local service reconnects by itself.\n2. Close ZamuVault completely (**tray → Quit**), then open it again.\n3. Make sure you are up to date: **Settings → App updates → Check for updates**.\n4. Restart the computer if the problem continues.\n\nIf it remains, report it through the ZamuVault page in the **Microsoft Store**, describing what you were doing and the message you saw.',
    },
    action: { kind: 'updates', label: { sw: 'Angalia sasisho', en: 'Check for updates' } },
    related: ['updates', 'tray'],
  },
];

/** Everything the Assistant knows: help for each page, and the idea behind ZamuVault. */
export const KNOWLEDGE: KnowledgeEntry[] = [...PAGES, ...GUIDE];

/** Starter questions shown when the chat opens, grouped by subject. */
export const STARTERS: Array<{ topic: AssistantTopic; ids: string[] }> = [
  { topic: 'shift', ids: ['next-step', 'shift-start', 'shift-end'] },
  { topic: 'general', ids: ['how-it-works', 'benefits'] },
  { topic: 'files', ids: ['files-review', 'folders'] },
  { topic: 'pin', ids: ['pin', 'lock-auto'] },
  { topic: 'privacy', ids: ['privacy', 'updates'] },
];
