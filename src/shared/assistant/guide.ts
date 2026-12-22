import type { AssistantContext, AssistantLang, KnowledgeEntry } from './knowledge';

/**
 * The idea behind ZamuVault and how to use it well: what it is for, how it differs from other
 * programs, what to do next, and ordinary conversation. Page-by-page help is in knowledge.ts.
 */

/** The most useful thing to do now, from the live state of this computer. */
function nextStep(ctx: AssistantContext, lang: AssistantLang): string {
  const sw = lang === 'sw';
  const steps: string[] = [];
  if (!ctx.shiftActive) {
    steps.push(sw ? 'Bonyeza **Anza Zamu** kabla ya kumkabidhi mtu kompyuta.' : 'Press **Start Shift** before you hand the computer to someone.');
  } else {
    if (ctx.pendingFiles > 0) steps.push(sw ? `Kagua **faili ${ctx.pendingFiles}** kwenye **Ukaguzi**: iache au iondoe.` : `Review **${ctx.pendingFiles} file${ctx.pendingFiles === 1 ? '' : 's'}** on the **Review** page: keep or remove.`);
    if (ctx.pendingApps > 0) steps.push(sw ? `Angalia **programu ${ctx.pendingApps}** kwenye **Programu**.` : `Check **${ctx.pendingApps} app${ctx.pendingApps === 1 ? '' : 's'}** on the **Apps** page.`);
    if (ctx.openBrowsers.length) steps.push(sw ? `Hakikisha mtumiaji ametoka kwenye akaunti zake, kisha funga **${ctx.openBrowsers.join(' na ')}**.` : `Make sure the user has signed out of their accounts, then close **${ctx.openBrowsers.join(' and ')}**.`);
    steps.push(sw ? 'Mtumiaji akimaliza, bonyeza **Maliza Zamu**.' : 'When the user is done, press **End Shift**.');
  }
  if (!ctx.pinEnabled) steps.push(sw ? 'Weka **PIN ya mmiliki** ili mtumiaji asimalize zamu bila wewe.' : 'Set an **owner PIN**, so a user cannot end the shift without you.');
  if (!ctx.autoLockEnabled) steps.push(sw ? 'Washa **kujifunga kiotomatiki** kwa ajili ya kompyuta inayoachwa wazi.' : 'Turn on **auto-lock** for a computer that is left open.');
  const lead = ctx.shiftActive
    ? (sw ? 'Zamu inaendelea. Fanya haya kwa mpangilio:' : 'A shift is running. Do these in order:')
    : (sw ? 'Hakuna zamu sasa. Anza na haya:' : 'There is no shift now. Start with these:');
  return `${lead}\n\n${steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}`;
}

export const GUIDE: KnowledgeEntry[] = [
  // ── The idea of ZamuVault ───────────────────────────────────────────────────────────────────
  {
    id: 'how-it-works',
    topic: 'general',
    keywords: [['inafanyaje kazi', 2.5], ['inafanya kazi vipi', 3], ['inavyofanya kazi', 3], ['jinsi ya kutumia', 3], ['naitumiaje', 3], ['ninatumiaje', 3], ['inatumikaje', 3], ['how does it work', 3], ['how does zamuvault work', 4], ['how do i use', 3], ['how to use', 3], ['hatua zote', 2.5], ['nianzie wapi', 3], ['where do i start', 3.5], ['getting started', 3], ['nifundishe', 1.5], ['mwongozo', 1.2]],
    question: { sw: 'ZamuVault inafanyaje kazi?', en: 'How does ZamuVault work?' },
    answer: {
      sw: 'ZamuVault inafuata hatua tatu:\n\n1. **Anza zamu**: inakumbuka kompyuta ilivyo sasa.\n2. **Mtu anatumia kompyuta**: inaandika kila kilichoongezeka au kubadilika.\n3. **Maliza zamu**: unakagua, unasafisha, na ripoti inabaki.\n\nMfano: Asha anashika kompyuta ya ofisi asubuhi. Mchana unaona amepakua faili tatu na Chrome bado iko wazi. Unakagua hayo, unamaliza zamu, na Juma anaanza na kompyuta safi.',
      en: 'ZamuVault works in three steps:\n\n1. **Start a shift**: it remembers how the computer is now.\n2. **Someone uses the computer**: it writes down everything added or changed.\n3. **End the shift**: you review, clean up, and a report stays.\n\nFor example: Asha takes the office computer in the morning. At noon you see three downloaded files and Chrome still open. You review them, end the shift, and Juma starts with a clean computer.',
    },
    action: { kind: 'section', section: 'overview', label: { sw: 'Nenda Nyumbani', en: 'Go to Home' } },
    related: ['shift-start', 'who-for'],
  },
  {
    id: 'next-step',
    topic: 'shift',
    keywords: [['nifanye nini', 2.5], '=nifanyeje', ['nini kinafuata', 3], ['hatua inayofuata', 3], ['unanishauri', 3], ['ushauri', 2], ['nishauri', 2.5], ['what should i do', 3], ['what next', 3], ['next step', 3], ['whats next', 3], ['any advice', 3], ['recommend', 2], ['unapendekeza', 2.5]],
    question: { sw: 'Nifanye nini sasa?', en: 'What should I do now?' },
    answer: { sw: nextStep, en: nextStep },
    action: { kind: 'section', section: 'overview', label: { sw: 'Nenda Nyumbani', en: 'Go to Home' } },
    related: ['shift-status', 'readiness'],
  },
  {
    id: 'who-for',
    topic: 'general',
    keywords: [['inamfaa nani', 3], ['ni kwa ajili ya nani', 3], ['nani anatumia zamuvault', 4], ['nani anaweza kutumia', 3], ['who is it for', 3], ['who is zamuvault for', 4], ['who can use', 3], ['wapi inatumika', 3], ['internet cafe', 2], ['maktaba', 1.5], ['library', 1.5], ['ofisini', 1.5], ['shuleni', 1.5], ['maabara', 1.5], ['computer lab', 2]],
    question: { sw: 'ZamuVault inamfaa nani?', en: 'Who is ZamuVault for?' },
    answer: {
      sw: 'Inamfaa yeyote mwenye **kompyuta moja inayotumiwa na watu wengi**: ofisi, maktaba, maabara ya shule, mapokezi, duka au internet cafe.\n\nKama kompyuta ni yako peke yako, itakusaidia zaidi unapomwazima mtu.',
      en: 'It suits anyone with **one computer used by many people**: an office, library, school lab, reception, shop or internet cafe.\n\nIf the computer is only yours, it helps most when you lend it to someone.',
    },
    related: ['benefits', 'how-it-works'],
  },
  {
    id: 'benefits',
    topic: 'general',
    keywords: [['faida', 2], ['umuhimu', 2], ['kwa nini nitumie', 3], ['kwanini nitumie', 3], ['inanisaidia nini', 3], ['itanisaidia', 2], ['tatizo gani', 2.5], ['inatatua', 2.5], ['why use', 3], ['why should i', 3], ['benefit', 2], ['advantage', 2], ['what problem', 3], ['worth it', 2.5]],
    question: { sw: 'Kwa nini nitumie ZamuVault?', en: 'Why should I use ZamuVault?' },
    answer: {
      sw: 'Kwa sababu inajibu swali ambalo kompyuta ya pamoja hailijibu yenyewe: **"Nini kimebadilika kwenye zamu hii?"**\n\n- Faili za mtu mmoja hazimfikii anayefuata bila wewe kujua\n- Akaunti zilizoachwa wazi zinaonekana kabla ya kukabidhi\n- Programu mpya na mipangilio ya usalama iliyobadilika inaonekana\n- Kila zamu ina **ripoti** yenye muda na jina',
      en: 'Because it answers a question a shared computer cannot answer by itself: **"What changed during this shift?"**\n\n- One person\'s files do not reach the next person without you knowing\n- Accounts left open are seen before the handover\n- New apps and changed safety settings are shown\n- Every shift has a **report** with times and a name',
    },
    related: ['compare-antivirus', 'compare-other'],
  },
  {
    id: 'compare-antivirus',
    topic: 'general',
    keywords: [['ni antivirus', 3], ['tofauti na antivirus', 5], ['kama antivirus', 3], ['badala ya antivirus', 5], ['an antivirus', 3], ['replace antivirus', 5], ['vs antivirus', 5], ['inaondoa virusi', 4], ['inazuia virusi', 4], ['remove virus', 4], ['kaspersky', 2], ['avast', 2], ['virusi', 1.2], ['malware', 1.5]],
    question: { sw: 'Je, ZamuVault ni antivirus?', en: 'Is ZamuVault an antivirus?' },
    answer: {
      sw: '**Hapana.** Antivirus inatafuta virusi; ZamuVault inaonyesha **nini kimebadilika kwenye zamu**. Zinafanya kazi pamoja.\n\nAcha antivirus yako ikiwa imewashwa. ZamuVault itakujulisha ikizimwa wakati wa zamu.',
      en: '**No.** An antivirus looks for viruses; ZamuVault shows **what changed during a shift**. They work together.\n\nKeep your antivirus on. ZamuVault tells you if it is switched off during a shift.',
    },
    related: ['safety-settings', 'suspicious-file'],
  },
  {
    id: 'compare-other',
    topic: 'general',
    keywords: [['cleaner', 2.5], ['ccleaner', 3], ['tofauti yake', 2.5], ['tofauti na', 2], ['inatofautiana', 2.5], ['programu nyingine kama', 3], ['mfumo wa cafe', 4], ['cafe system', 4], ['cafe software', 4], ['different from', 2.5], ['difference between', 2.5], ['compared to', 2.5], ['junk', 2], ['takataka', 2]],
    question: { sw: 'Inatofautianaje na programu nyingine?', en: 'How is it different from other programs?' },
    answer: {
      sw: 'Kila moja ina kazi yake:\n\n- **Cleaner** inafuta takataka za mfumo\n- **Mfumo wa internet cafe** unahesabu muda na malipo\n- **Antivirus** inatafuta virusi\n- **ZamuVault** inaonyesha kilichobadilika kwenye zamu na kukusaidia kukabidhi kwa ripoti\n\nUnaweza kuzitumia pamoja.',
      en: 'Each has its own job:\n\n- A **cleaner** deletes system junk\n- An **internet cafe system** counts time and payment\n- An **antivirus** looks for viruses\n- **ZamuVault** shows what changed in a shift and helps you hand over with a report\n\nYou can use them together.',
    },
    related: ['compare-antivirus', 'benefits'],
  },
  {
    id: 'limits',
    topic: 'general',
    keywords: [['haiwezi kufanya', 3], ['haiwezi nini', 3], ['mapungufu', 2.5], ['tovuti', 2], ['website', 2], ['inazuia', 1.5], ['inaweza kuzuia', 3], ['kuzuia mtu', 2.5], ['can it block', 3], ['does it block', 3], ['limitation', 2.5], ['cannot do', 3], ['cant do', 3], ['kuzuia tovuti', 3], ['block website', 3]],
    question: { sw: 'ZamuVault haiwezi kufanya nini?', en: 'What can ZamuVault not do?' },
    answer: {
      sw: 'ZamuVault **inaona na kukujulisha; haizuii**. Kwa hiyo:\n\n- Haizuii mtu kupakua faili, kusakinisha programu au kufungua tovuti\n- Haiondoi virusi\n- Haioni tovuti alizotembelea mtu\n- Haiangalii vivinjari vingine zaidi ya Chrome na Edge\n\nUkitaka kuzuia kabisa, mpe mtumiaji akaunti ya Windows ya kawaida (**Standard user**), na utumie ZamuVault kuona kilichobadilika.',
      en: 'ZamuVault **sees and tells you; it does not block**. So:\n\n- It does not stop anyone from downloading, installing or opening websites\n- It does not remove viruses\n- It does not see which websites were visited\n- It only checks Chrome and Edge, not other browsers\n\nTo really prevent changes, give the user a Windows **Standard user** account, and use ZamuVault to see what changed.',
    },
    related: ['safety-settings', 'privacy'],
  },

  // ── Practical situations ────────────────────────────────────────────────────────────────────
  {
    id: 'file-restore',
    topic: 'files',
    keywords: [['rudisha faili', 4.5], ['kurudisha faili', 1], ['nirudishe faili', 4.5], ['nimefuta kwa bahati mbaya', 4.5], ['bahati mbaya', 4], ['faili nililofuta', 4], ['restore file', 4.5], ['restore a file', 4.5], ['recover', 3], ['get back', 3], ['deleted by mistake', 4.5], ['by mistake', 3], ['undo', 2.5]],
    question: { sw: 'Nimefuta faili kwa makosa, nitalirudishaje?', en: 'I removed a file by mistake. Can I get it back?' },
    answer: {
      sw: 'Kama ulilihamisha kwenye **Recycle Bin**, linarudi:\n\n1. Fungua **Recycle Bin** kwenye Desktop.\n2. Bofya kulia faili hilo.\n3. Chagua **Restore**. Linarudi mahali lilipokuwa.\n\nUkichagua **kufuta kabisa**, ZamuVault haiwezi kulirudisha. Ndiyo maana Recycle Bin ndiyo njia salama.',
      en: 'If you moved it to the **Recycle Bin**, yes:\n\n1. Open the **Recycle Bin** on the Desktop.\n2. Right-click the file.\n3. Choose **Restore**. It goes back to where it was.\n\nIf you chose to **delete it permanently**, ZamuVault cannot bring it back. That is why the Recycle Bin is the safe choice.',
    },
    related: ['files-delete', 'files-review'],
  },
  {
    id: 'settings-tour',
    topic: 'settings',
    keywords: [['mipangilio', 1.1], ['=settings', 1.1], ['setting page', 2.5], ['ukurasa wa mipangilio', 3]],
    question: { sw: 'Mipangilio ina nini?', en: 'What is in Settings?' },
    answer: {
      sw: 'Kwenye **Mipangilio** unapata:\n\n- **Folda** zinazofuatiliwa na vitu unavyoviamini\n- **Kujifunga** kiotomatiki na **PIN ya mmiliki**\n- **Kujifungua** Windows ikiwaka na aikoni ya Desktop\n- **Lugha**, mwonekano, nakala rudufu na sasisho',
      en: 'In **Settings** you find:\n\n- Watched **folders** and the things you trust\n- **Auto-lock** and the **owner PIN**\n- **Opening** with Windows and the Desktop icon\n- **Language**, appearance, backup and updates',
    },
    action: { kind: 'section', section: 'settings', label: { sw: 'Fungua Mipangilio', en: 'Open Settings' } },
    related: ['folders', 'pin'],
  },
  {
    id: 'suspicious-file',
    topic: 'files',
    keywords: [['faili la ajabu', 3], ['faili nisilolijua', 3.5], ['silijui', 2.5], ['siifahamu', 2.5], ['siijui', 2], ['linatia shaka', 3], ['mashaka', 2], ['suspicious', 2.5], ['unknown file', 3], ['strange file', 3], ['dont recognise', 3], ['dont recognize', 3], ['faili la exe', 3], ['faili hatari', 3]],
    question: { sw: 'Nimeona faili nisilolijua, nifanyeje?', en: 'I found a file I do not know. What now?' },
    answer: {
      sw: '**Usilifungue.** Kisha:\n\n1. Muulize aliyekuwa kwenye zamu kama ni lake.\n2. Kama halina mwenyewe, bonyeza **Ondoa** kwenye **Ukaguzi** na ulihamishe **Recycle Bin**, ili uweze kulirudisha.\n3. Likiwa la aina ya **.exe** au **.msi**, lichunguze kwanza kwa Windows Security: bofya kulia faili, kisha **Scan with Microsoft Defender**.\n\nZamuVault haifungui faili wala kusoma ndani yake; uamuzi ni wako.',
      en: '**Do not open it.** Then:\n\n1. Ask the person who had the shift if it is theirs.\n2. If nobody owns it, press **Remove** in **Review** and move it to the **Recycle Bin**, so you can restore it.\n3. If it is an **.exe** or **.msi**, scan it with Windows Security first: right-click the file, then **Scan with Microsoft Defender**.\n\nZamuVault never opens files or reads inside them; the decision is yours.',
    },
    action: { kind: 'section', section: 'files', label: { sw: 'Fungua Ukaguzi', en: 'Open Review' } },
    related: ['files-delete', 'compare-antivirus'],
  },
  {
    id: 'who-used',
    topic: 'reports',
    keywords: [['nani ametumia', 3.5], ['nani alitumia', 3.5], ['nani alikuwa', 3], ['aliyekuwa kwenye zamu', 3], ['jina la anayeshika', 3.5], ['jina la mwenye zamu', 3.5], ['jina la mtu', 2.5], ['who used', 3.5], ['who was on', 3.5], ['shift holder', 3], ['nani alipakua', 3.5], ['nani alifuta', 3.5], ['who downloaded', 3.5]],
    question: { sw: 'Nitajuaje nani alitumia kompyuta?', en: 'How do I know who used the computer?' },
    answer: {
      sw: 'Andika **jina la anayeshika zamu** unapobonyeza **Anza Zamu**. Jina hilo linabaki kwenye historia na ripoti ya zamu hiyo.\n\nZamuVault haimtambui mtu yenyewe: inaunganisha matukio na jina uliloandika. Kwa hiyo maliza zamu na uanze mpya kila mtu anapobadilika.',
      en: 'Type **who is taking the shift** when you press **Start Shift**. The name stays in the history and the report of that shift.\n\nZamuVault does not recognise people by itself: it links events to the name you typed. So end the shift and start a new one each time the person changes.',
    },
    action: { kind: 'section', section: 'reports', label: { sw: 'Fungua Ripoti', en: 'Open Reports' } },
    related: ['activity-record', 'shift-start'],
  },
  {
    id: 'restart',
    topic: 'shift',
    keywords: [['ikizima', 2.5], ['umeme ukikatika', 4], ['umeme', 2], ['kompyuta ikizimwa', 4], ['nikifunga zamuvault', 4], ['ikifungwa', 2], ['ikiwa imefungwa', 3], ['nikizima', 2.5], ['power cut', 3.5], ['if the computer restarts', 4], ['restart', 2], ['shut down', 2.5], ['shutdown', 2.5], ['close zamuvault', 3], ['while closed', 3]],
    question: { sw: 'Kompyuta ikizimwa, zamu inapotea?', en: 'Is the shift lost if the computer turns off?' },
    answer: {
      sw: '**Hapana, zamu haipotei.** ZamuVault ikifunguliwa tena, inaendelea pale ilipoishia na inaonyesha faili zilizoongezeka ikiwa imefungwa.\n\nIli isisahaulike, washa **kujifungua Windows ikiwaka**.',
      en: '**No, the shift is kept.** When ZamuVault opens again it carries on from where it was and shows files that were added while it was closed.\n\nSo nobody forgets it, turn on **opening with Windows**.',
    },
    action: { kind: 'section', section: 'settings', anchor: 'settings-startup', label: { sw: 'Fungua Mipangilio', en: 'Open Settings' } },
    related: ['startup', 'shift-status'],
  },
  {
    id: 'safe-tips',
    topic: 'privacy',
    keywords: [['vidokezo', 2.5], ['kuwa salama', 2.5], ['kulinda kompyuta', 3], ['nilinde kompyuta', 3], ['usalama wa kompyuta', 3], ['tips', 2.5], ['stay safe', 3], ['protect the computer', 3.5], ['protect my computer', 3.5], ['best practice', 3], ['secure my computer', 3.5]],
    question: { sw: 'Nilindeje kompyuta ya pamoja?', en: 'How do I keep a shared computer safe?' },
    answer: {
      sw: 'Mambo matano yanatosha kuanza:\n\n1. Weka **PIN ya mmiliki**.\n2. Washa **kujifunga kiotomatiki**, dakika 5 au chini.\n3. Kila mtu awe na **zamu yake**, yenye jina.\n4. Kabla ya kukabidhi, hakikisha **akaunti zimetoka** kwenye Chrome na Edge.\n5. Usiache **firewall** wala **kinga ya virusi** imezimwa.\n\nUkitaka ulinzi zaidi, watumiaji watumie akaunti ya Windows ya kawaida, si ya **Administrator**.',
      en: 'Five things are a good start:\n\n1. Set an **owner PIN**.\n2. Turn on **auto-lock**, 5 minutes or less.\n3. Give each person their **own shift**, with a name.\n4. Before handing over, make sure **accounts are signed out** in Chrome and Edge.\n5. Never leave the **firewall** or **virus protection** off.\n\nFor more protection, let users have a standard Windows account, not an **Administrator** one.',
    },
    related: ['pin', 'lock-auto'],
  },
  {
    id: 'cost',
    topic: 'general',
    keywords: [['ni bure', 3], ['bei yake', 3], ['bei gani', 2.5], ['shilingi ngapi', 3], ['gharama', 2], ['inalipiwa', 3], ['nalipia', 3], ['malipo', 1.5], ['is it free', 3.5], ['how much', 2.5], ['cost', 2], ['price', 2], ['subscription', 2.5]],
    question: { sw: 'ZamuVault ni bure?', en: 'Is ZamuVault free?' },
    answer: {
      sw: '**Ndiyo, ni bure** kwenye Microsoft Store. Hakuna malipo ndani ya programu.',
      en: '**Yes, it is free** in the Microsoft Store. There are no purchases inside the app.',
    },
    related: ['updates', 'requirements'],
  },
  {
    id: 'account',
    topic: 'privacy',
    keywords: [['nahitaji akaunti', 3.5], ['kujisajili', 3], ['jisajili', 3], ['fungua akaunti', 3], ['sign up', 3], ['signup', 3], ['register', 2.5], ['need an account', 3.5], ['create account', 3], ['create an account', 3.5]],
    question: { sw: 'Nahitaji akaunti kutumia ZamuVault?', en: 'Do I need an account?' },
    answer: {
      sw: '**Hapana.** Hakuna kujisajili wala nenosiri. Fungua, jibu maswali machache ya mwanzo, na uanze zamu.\n\nUnachoweza kuweka ni **PIN ya mmiliki**, inayolinda mambo muhimu ndani ya kompyuta hii.',
      en: '**No.** There is no sign-up and no password. Open it, answer a few first questions, and start a shift.\n\nWhat you can set is an **owner PIN**, which protects important actions on this computer.',
    },
    related: ['pin', 'privacy'],
  },

  // ── Ordinary conversation ───────────────────────────────────────────────────────────────────
  {
    id: 'about-me',
    topic: 'general',
    keywords: [['akili bandia', 3], ['=ai', 2], ['wewe ni roboti', 3], ['wewe ni mtu', 3], ['jina lako', 3], ['unaitwa nani', 3], ['your name', 3], ['are you a robot', 3], ['are you human', 3], ['are you real', 3], ['how old are you', 3], ['una miaka', 3], ['unajuaje', 2.5], ['how do you know', 3]],
    question: { sw: 'Wewe ni nani hasa?', en: 'What are you exactly?' },
    answer: {
      sw: 'Mimi ni **Msaidizi**, sehemu ya programu ya ZamuVault. Majibu yangu yameandaliwa ndani ya programu, nayachagua kulingana na swali lako na hali ya kompyuta hii.\n\nSiunganishwi na mtandao, kwa hiyo sijui habari za nje. Nikikosea kukuelewa, niandikie kwa maneno mengine.',
      en: 'I am the **Assistant**, a part of the ZamuVault app. My answers are prepared inside the app; I choose them from your question and the state of this computer.\n\nI am not connected to the internet, so I do not know outside news. If I misunderstand you, try other words.',
    },
    related: ['capabilities', 'privacy'],
  },
  {
    id: 'not-understood',
    topic: 'general',
    keywords: [['hujanielewa', 3], ['hujaelewa', 3], ['sio hivyo', 2.5], ['si hivyo', 2.5], ['sielewi', 2.5], ['sijaelewa', 2.5], ['umekosea', 3], ['jibu baya', 3], ['you dont understand', 3], ['not what i', 3], ['i dont understand', 3], ['wrong answer', 3], ['confused', 2.5]],
    question: { sw: 'Hujanielewa', en: 'You did not understand me' },
    answer: {
      sw: 'Pole, tujaribu tena. Niambie **unataka kufanya nini**, kwa mfano "kuondoa faili" au "kuweka PIN".\n\nAu niulize **"Nifanye nini sasa?"** nikuongoze kutokana na hali ya kompyuta hii.',
      en: 'Let us try again. Tell me **what you want to do**, for example "remove a file" or "set a PIN".\n\nOr ask **"What should I do now?"** and I will guide you from the state of this computer.',
    },
    related: ['next-step', 'how-it-works'],
  },
  {
    id: 'goodbye',
    topic: 'general',
    keywords: [['kwaheri', 2.5], ['baadaye', 1.5], ['usiku mwema', 2.5], ['tutaonana', 2.5], ['=bye', 2], ['goodbye', 2.5], ['good night', 2.5], ['see you', 2.5]],
    question: { sw: 'Kwaheri', en: 'Goodbye' },
    answer: {
      sw: (ctx) => `Kwaheri, kazi njema! ${ctx.shiftActive ? 'Kumbuka: **zamu bado inaendelea**.' : 'Nipo hapa ukinihitaji.'}`,
      en: (ctx) => `Goodbye, and have a good day! ${ctx.shiftActive ? 'Remember: **a shift is still running**.' : 'I am here if you need me.'}`,
    },
    related: ['shift-end'],
  },
];
