import type { ActionErrorCode, Language } from './types';
import type { AssistantTopic } from './assistant/knowledge';

export interface Dictionary {
  appName: string;
  languageLabel: string;
  nav: {
    overview: string;
    files: string;
    apps: string;
    browsers: string;
    reports: string;
    settings: string;
  };
  topBar: {
    notificationsBtn: string;
    trayActiveTitle: string;
    trayActiveDesc: string;
    restoreWindowBtn: string;
    cleanWizardBtn: string;
  };
  shiftStatus: {
    active: string;
    standby: string;
    startedAt: string;
    startShift: string;
    endShift: string;
    lockNow: string;
    operatorLabel: string;
    shiftDuration: string;
    watchedCount: string;
    backgroundWatching: string;
  };
  metrics: {
    pendingFiles: string;
    newApps: string;
    browserSessions: string;
    autoLockTimer: string;
    autoLockOff: string;
    minutesUnit: string;
  };
  notifications: {
    title: string;
    empty: string;
    markAllRead: string;
    newFileTitle: string;
    newFolderTitle: string;
    newInstallerTitle: string;
    newAppTitle: string;
    browserAccountTitle: string;
    browserActivityTitle: string;
    browserOpenedTitle: string;
    /** {n} files */
    folderFiles: string;
    folderFilesOne: string;
    openSection: string;
    unreadLabel: string;
    earlierLabel: string;
  };
  files: {
    detailsLabel: string;
    recycleAction: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    filterPending: string;
    filterKept: string;
    filterDeleted: string;
    colName: string;
    colLocation: string;
    colDetectedAt: string;
    colSize: string;
    colStatus: string;
    colActions: string;
    statusPending: string;
    statusKept: string;
    statusDeleted: string;
    actionKeep: string;
    actionDelete: string;
    actionTrust: string;
    actionKeepSelected: string;
    actionDeleteSelected: string;
    selectAllLabel: string;
    selectedCount: string;
    actionScanNow: string;
    emptyTitle: string;
    emptyDesc: string;
    inactiveDesc: string;
    noWatchedFoldersDesc: string;
    enableDownloads: string;
    emptyFilteredDesc: string;
    confirmDeleteTitle: string;
    confirmDeleteDesc: string;
    confirmDeleteMultiDesc: string;
    confirmDeleteButton: string;
    cancelButton: string;
  };
  apps: {
    installerLabel: string;
    installedAppLabel: string;
    openWindowsSettings: string;
    title: string;
    subtitle: string;
    colName: string;
    colType: string;
    colPath: string;
    colPublisher: string;
    colDetectedAt: string;
    colStatus: string;
    colActions: string;
    statusPending: string;
    statusTrusted: string;
    statusRemoved: string;
    actionTrust: string;
    actionRemove: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  browsers: {
    downloadsHint: string;
    webAppsHint: string;
    title: string;
    subtitle: string;
    privacyBannerTitle: string;
    neverReadList: string[];
    autoDetectLabel: string;
    autoDetectOn: string;
    autoDetectOff: string;
    refreshBtn: string;
    clearAllBtn: string;
    runningLabel: string;
    waitingForStatus: string;
    stoppedLabel: string;
    installedLabel: string;
    missingLabel: string;
    colBrowser: string;
    colProfile: string;
    colAccount: string;
    colStatus: string;
    colActions: string;
    statusDetected: string;
    statusCleared: string;
    clearSessionBtn: string;
    emptyTitle: string;
    emptyDesc: string;
    signOutBtn: string;
    signOutTitle: string;
    signOutDesc: string;
    detectedAtLabel: string;
    syncOn: string;
    browserOpenNow: string;
    actionAccountTitle: string;
    actionAccountDesc: string;
    actionWebTitleChrome: string;
    actionWebTitleEdge: string;
    actionWebDescChrome: string;
    actionWebDescEdge: string;
    actionClearTitle: string;
    actionClearDesc: string;
    openBtn: string;
    openedLabel: string;
    guestTipTitle: string;
    guestTipDesc: string;
    signOutDone: string;
    signedOutConfirmed: string;
    closeBtn: string;
  };
  scan: {
    title: string;
    runningTitle: string;
    runningDesc: string;
    steps: [string, string, string];
    stepWaiting: string;
    stepRunning: string;
    stepDone: string;
    doneTitle: string;
    doneClean: string;
    doneFound: string;
    finishedAt: string;
    filesTitle: string;
    appsTitle: string;
    browsersTitle: string;
    pendingCount: string;
    newBadge: string;
    noneNew: string;
    foldersChecked: string;
    foldersCheckedOne: string;
    foldersMissing: string;
    sessionsCount: string;
    openBrowsers: string;
    detectionOff: string;
    moreItems: string;
    reviewBtn: string;
    doneBtn: string;
    noShiftTitle: string;
    noShiftDesc: string;
    errorTitle: string;
    retryBtn: string;
  };
  protection: {
    title: string;
    toggleOn: string;
    toggleOff: string;
    closeTimerBtn: string;
    enableTimerBtn: string;
    timeoutLabel: string;
    warningLabel: string;
    secondsUnit: string;
    idleCounterLabel: string;
    remainingLabel: string;
    activityPaused: string;
    activityCounting: string;
    sourceWindows: string;
    sourceSession: string;
    warningModalTitle: string;
    warningModalDesc: string;
    warningCancelBtn: string;
    warningLockNowBtn: string;
    lockedScreenTitle: string;
    lockedScreenWindowsDesc: string;
    lockedScreenSessionDesc: string;
    unlockBtn: string;
  };
  overview: {
    downloadsWatching: string;
    foldersWatching: string;
    recentTitle: string;
    recentEmpty: string;
    openFilesBtn: string;
    scanBtn: string;
    howTitle: string;
    howWatchTitle: string;
    howWatch: string;
    howLockTitle: string;
    howLock: string;
    howEndTitle: string;
    howEnd: string;
    statusReady: string;
    statusWaitingOne: string;
    statusWaitingMany: string;
    statusStandby: string;
    statusStandbySub: string;
    readinessLabel: string;
    startedAt: string;
    handoverTitle: string;
    handoverDesc: string;
    startTitle: string;
    startDesc: string;
    endCta: string;
    filesHint: string;
    appsHint: string;
    browsersHintOpen: string;
    browsersHintClosed: string;
    nothingWaiting: string;
    reviewAction: string;
    chipNoFolders: string;
    chipLockAfter: string;
    chipLockOff: string;
    chipStandby: string;
    lockCardTitle: string;
    lastLockLabel: string;
    lockReasonManual: string;
    lockReasonIdle: string;
    privacyNote: string;
  };
  settings: {
    chooseFolder: string;
    aboutTitle: string;
    versionLabel: string;
    title: string;
    themeTitle: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    startupTitle: string;
    runAtStartupLabel: string;
    storeReadyTitle: string;
    storeReadyDesc: string;
    trustedTitle: string;
    trustedPlaceholder: string;
    trustedAddBtn: string;
    trustedEmpty: string;
    foldersTitle: string;
    addFolderPlaceholder: string;
    addFolderLabelPlaceholder: string;
    addFolderBtn: string;
    folderExists: string;
    folderMissing: string;
    folderToggleOn: string;
    folderToggleOff: string;
    removeFolderBtn: string;
  };
  updates: {
    title: string;
    description: string;
    currentLabel: string;
    channelLabel: string;
    channelValue: string;
    checkBtn: string;
    checkingBtn: string;
    upToDateTitle: string;
    upToDateDesc: string;
    checkedAt: string;
    neverChecked: string;
    availableTitle: string;
    availableTitleGeneric: string;
    availableHeroTitle: string;
    versionLine: string;
    availableDesc: string;
    newBadge: string;
    updateBtn: string;
    laterBtn: string;
    stepDownload: string;
    stepInstall: string;
    stepRestart: string;
    downloadingTitle: string;
    installingTitle: string;
    restartingTitle: string;
    restartingDesc: string;
    safeNote: string;
    shiftNote: string;
    canceledMsg: string;
    errorTitle: string;
    errorOffline: string;
    errorStore: string;
    errorInstall: string;
    retryBtn: string;
    notSupportedDesc: string;
    iconLabel: string;
    iconProgress: string;
    pillLabel: string;
    pillRestarting: string;
    drawerTitle: string;
    whatsNewTitle: string;
    whatsNewSubtitle: string;
    whatsNewBtn: string;
    whatsNewLink: string;
    autoCheckNote: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    launcherLabel: string;
    launcherShort: string;
    welcomeTitle: string;
    welcomeDesc: string;
    placeholder: string;
    send: string;
    newChat: string;
    typing: string;
    relatedTitle: string;
    tryTheseTitle: string;
    footnote: string;
    /** Shown one after another while the Assistant prepares an answer. */
    thinkingSteps: [string, string, string];
    popularTitle: string;
    statusOnline: string;
    topics: Record<AssistantTopic, string>;
  };
  wizard: {
    title: string;
    subtitle: string;
    stepFiles: string;
    stepApps: string;
    stepBrowsers: string;
    keepPendingLabel: string;
    deletePendingLabel: string;
    skipFilesLabel: string;
    trustAppsLabel: string;
    clearBrowsersLabel: string;
    lockAfterLabel: string;
    handoverHint: string;
    confirmDeleteCheck: string;
    executeBtn: string;
    nothingPending: string;
  };
  history: {
    title: string;
    empty: string;
    keptLabel: string;
    deletedLabel: string;
    appsLabel: string;
    browsersLabel: string;
    currentTitle: string;
    endedLabel: string;
    locksLabel: string;
  };
  report: {
    documentTitle: string;
    generatedAt: string;
    currentShift: string;
    historyTitle: string;
    summaryTitle: string;
    filesTitle: string;
    appsTitle: string;
    noFiles: string;
    noApps: string;
    noShifts: string;
    activeShift: string;
    completedShift: string;
    colName: string;
    colFolder: string;
    colPath: string;
    colSize: string;
    colStatus: string;
    colDetected: string;
    colReviewed: string;
    colType: string;
    colPublisher: string;
    footer: string;
    exportCsv: string;
    printPdf: string;
    savedTo: string;
    saveFailed: string;
    clearHistoryButton: string;
    clearHistoryTitle: string;
    clearHistoryDesc: string;
    clearHistoryConfirm: string;
    historyCleared: string;
    showMoreHistory: string;
  };
  onboarding: {
    title: string;
    subtitle: string;
    f1Title: string;
    f1Desc: string;
    f2Title: string;
    f2Desc: string;
    f3Title: string;
    f3Desc: string;
    f4Title: string;
    f4Desc: string;
    privacy: string;
    startBtn: string;
    stepLabels: string[];
    stepOf: string;
    nextBtn: string;
    backBtn: string;
    languageTitle: string;
    languageDesc: string;
    termsTitle: string;
    termsDesc: string;
    termsSections: Array<{ title: string; body: string }>;
    termsAgree: string;
    pinTitle: string;
    pinDesc: string;
    pinSkip: string;
    pinSave: string;
    pinAlreadySet: string;
    doneTitle: string;
    doneDesc: string;
    shortcutLabel: string;
    shortcutHint: string;
    doneLanguage: string;
    doneTerms: string;
    doneTermsValue: string;
    donePin: string;
    donePinOn: string;
    donePinOff: string;
  };
  pin: {
    sectionTitle: string;
    sectionDesc: string;
    stateOn: string;
    stateOff: string;
    currentLabel: string;
    newLabel: string;
    confirmLabel: string;
    setBtn: string;
    changeBtn: string;
    removeBtn: string;
    hint: string;
    savedMsg: string;
    removedMsg: string;
    promptTitle: string;
    promptDesc: string;
    promptPlaceholder: string;
    promptSubmit: string;
    promptCancel: string;
    mismatch: string;
    showPin: string;
    hidePin: string;
    lockoutNote: string;
  };
  ui: {
    navGroupReview: string;
    navGroupManage: string;
    descOverview: string;
    descFiles: string;
    descApps: string;
    descBrowsers: string;
    descReports: string;
    descSettings: string;
    shiftNone: string;
    shiftStartHint: string;
    themeToLight: string;
    themeToDark: string;
    dataLocal: string;
    heroReadyDesc: string;
    heroWaitingDesc: string;
    heroStarted: string;
    holidayGreeting: string;
    heroDuration: string;
    checklistTitle: string;
    checklistDesc: string;
    checklistDone: string;
    checkFilesTitle: string;
    checkFilesOne: string;
    checkFilesMany: string;
    checkFilesDone: string;
    checkAppsTitle: string;
    checkAppsOne: string;
    checkAppsMany: string;
    checkAppsDone: string;
    checkBrowsersTitle: string;
    checkBrowsersOpen: string;
    checkFoldersTitle: string;
    checkLockTitle: string;
    actionOpen: string;
    actionTurnOn: string;
    viewAll: string;
    lastShiftTitle: string;
    lockOff: string;
    watching: string;
    clearSelection: string;
    pathLabel: string;
    noWatchedTitle: string;
    inactiveTitle: string;
    allReviewedTitle: string;
    moreActions: string;
    unknownPublisher: string;
    appsEmptyInactive: string;
    detectionTitle: string;
    detectionDesc: string;
    profilesTitle: string;
    profilesCount: string;
    profilesCountOne: string;
    lastChecked: string;
    notChecked: string;
    completedShifts: string;
    filesRemovedTotal: string;
    filesKeptTotal: string;
    locksTotal: string;
    colDate: string;
    colDuration: string;
    recentShiftsNote: string;
    appearanceDesc: string;
    languageTitle: string;
    foldersDesc: string;
    lockSettingsDesc: string;
    startupDesc: string;
    trustedDesc: string;
    aboutDesc: string;
    systemFolder: string;
    runAtStartupHint: string;
    desktopShortcutLabel: string;
    desktopShortcutHint: string;
    wizardFilesQuestion: string;
    wizardLockTitle: string;
    wizardCloseBrowsers: string;
    wizardClearBrowsers: string;
    deleteTitle: string;
    deletePermanent: string;
    deleteRecycleHint: string;
    closeLabel: string;
    waitingService: string;
    retry: string;
    connectionLost: string;
    saveAppearanceFailed: string;
    dismiss: string;
    addManually: string;
    greetMorning: string;
    greetAfternoon: string;
    greetEvening: string;
    heroStatFiles: string;
    heroStatApps: string;
    heroStatBrowsers: string;
    heroStatWatching: string;
    heroStatAutoLock: string;
    heroStatLastShift: string;
    heroPendingSuffix: string;
    heroNever: string;
    readinessShort: string;
    activityTitle: string;
    activityDesc: string;
    activityEmpty: string;
    activityEmptyStandby: string;
    viewNotifications: string;
    backupTitle: string;
    backupDesc: string;
    exportSettingsBtn: string;
    importSettingsBtn: string;
    exportedMsg: string;
    importedMsg: string;
    backupFailedMsg: string;
    importConfirmTitle: string;
    importConfirmDesc: string;
    importConfirmBtn: string;
  };
  /** One message per reason the local service gives for refusing or failing an action. */
  errors: Record<ActionErrorCode, string>;
}

export const DICTIONARIES: Record<Language, Dictionary> = {
  sw: {
    appName: 'ZamuVault',
    languageLabel: 'Lugha',
    nav: {
      overview: 'Nyumbani',
      files: 'Ukaguzi',
      apps: 'Programu',
      browsers: 'Vivinjari',
      reports: 'Ripoti',
      settings: 'Mipangilio',
    },
    topBar: {
      notificationsBtn: 'Arifa',
      trayActiveTitle: 'ZamuVault inaendelea kwenye tray',
      trayActiveDesc: 'Inaendelea kufuatilia faili, programu, na vivinjari chinichini.',
      restoreWindowBtn: 'Fungua Dirisha',
      cleanWizardBtn: 'Maliza Zamu',
    },
    shiftStatus: {
      active: "Zamu inaendelea",
      standby: "Hakuna zamu inayoendelea",
      startedAt: 'Ilianza',
      startShift: 'Anza Zamu',
      endShift: 'Maliza Zamu',
      lockNow: 'Funga Skrini',
      operatorLabel: 'Kituo',
      shiftDuration: 'Muda wa Zamu',
      watchedCount: 'Folda',
      backgroundWatching: 'Ulinzi wa nyuma umewashwa',
    },
    metrics: {
      pendingFiles: "Faili za kukagua",
      newApps: 'Programu Mpya',
      browserSessions: "Vivinjari vilivyo wazi",
      autoLockTimer: 'Kujifunga',
      autoLockOff: 'Imezimwa',
      minutesUnit: 'dak',
    },
    notifications: {
      title: 'Arifa',
      empty: 'Hakuna tukio jipya katika zamu hii. Faili mpya, programu mpya na akaunti zinazoingia kwenye vivinjari zitaonekana hapa.',
      markAllRead: "Weka zote kama zimesomwa",
      newFileTitle: 'Faili mpya kwenye {folder}',
      newFolderTitle: 'Folda mpya kwenye {folder}',
      newInstallerTitle: 'Kisakinishi kimehifadhiwa kwenye {folder}',
      newAppTitle: 'Programu mpya imesakinishwa',
      browserAccountTitle: 'Akaunti imeingia kwenye {browser}',
      browserActivityTitle: 'Akaunti imeingia kwenye kivinjari',
      browserOpenedTitle: 'Kivinjari kimefunguliwa',
      folderFiles: 'faili {n}',
      folderFilesOne: 'faili 1',
      openSection: 'Kagua',
      unreadLabel: 'Mpya',
      earlierLabel: 'Zilizosomwa',
    },
    files: {
      detailsLabel: "Maelezo na vitendo",
      recycleAction: "Hamisha kwenye Recycle Bin",
      title: 'Faili & Downloads za Zamu',
      subtitle: 'Faili zilizopakuliwa au kuongezeka wakati wa zamu.',
      searchPlaceholder: 'Tafuta faili au njia...',
      filterAll: 'Zote',
      filterPending: 'Zinazosubiri',
      filterKept: 'Zilizohifadhiwa',
      filterDeleted: 'Zilizofutwa',
      colName: 'Faili',
      colLocation: 'Mahali (Path)',
      colDetectedAt: 'Muda',
      colSize: 'Ukubwa',
      colStatus: 'Hali',
      colActions: 'Hatua',
      statusPending: 'Inasubiri',
      statusKept: "Imeachwa",
      statusDeleted: "Imeondolewa",
      actionKeep: "Iache",
      actionDelete: "Ondoa",
      actionTrust: "Amini jina hili",
      actionKeepSelected: "Acha zilizochaguliwa",
      actionDeleteSelected: 'Futa Zilizochaguliwa',
      selectAllLabel: 'Chagua zote',
      selectedCount: 'zimechaguliwa',
      actionScanNow: 'Kagua Sasa',
      emptyTitle: 'Hakuna faili mpya zilizogunduliwa',
      emptyDesc: 'Faili mpya katika folda zinazofuatiliwa zitaonekana hapa.',
      inactiveDesc: 'Bonyeza Anza Zamu ili ZamuVault ianze kufuatilia faili mpya.',
      noWatchedFoldersDesc: 'Washa Downloads au chagua folda nyingine kwenye Mipangilio.',
      enableDownloads: 'Washa Downloads',
      emptyFilteredDesc: 'Hakuna faili zinazolingana na kichujio hiki.',
      confirmDeleteTitle: 'Thibitisha Kufuta Kabisa',
      confirmDeleteDesc: 'Faili hii itafutwa moja kwa moja kutoka kwenye diski.',
      confirmDeleteMultiDesc: 'Faili zifuatazo zitafutwa moja kwa moja kutoka kwenye diski.',
      confirmDeleteButton: 'Futa Kabisa',
      cancelButton: 'Ghairi',
    },
    apps: {
      installerLabel: "Kisakinishi",
      installedAppLabel: "Programu iliyosakinishwa",
      openWindowsSettings: "Fungua mipangilio ya Windows",
      title: 'Programu & Visakinishi Vipya',
      subtitle: 'Programu au visakinishi vilivyoongezeka wakati wa zamu.',
      colName: 'Programu',
      colType: 'Aina',
      colPath: 'Njia Kamili (Install Path)',
      colPublisher: 'Chanzo',
      colDetectedAt: 'Muda',
      colStatus: 'Hali',
      colActions: 'Hatua',
      statusPending: 'Inahitaji Ukaguzi',
      statusTrusted: 'Imeaminika',
      statusRemoved: 'Imeondolewa',
      actionTrust: 'Amini',
      actionRemove: 'Ondoa',
      emptyTitle: 'Hakuna programu mpya zilizowekwa',
      emptyDesc: 'Programu za MSI, MSIX, EXE, au visakinishi vipya vitaonekana hapa.',
    },
    browsers: {
      downloadsHint: "Downloads zinaonekana kwenye Faili hata ukiwa mgeni kwenye kivinjari.",
      webAppsHint: "Kivinjari kinahesabiwa kuwa wazi pale tu dirisha lake linapoonekana. Programu za wavuti zinazotumia Chrome au Edge (mfano TikTok au YouTube) hazihesabiwi.",
      title: 'Chrome & Microsoft Edge',
      subtitle: 'Angalia hali ya Chrome na Edge na wasifu unaopatikana kwenye Windows.',
      privacyBannerTitle: "Ufuatiliaji wa wasifu",
      neverReadList: [
        'Haisomi manenosiri (Login Data)',
        'Haisomi cookies (Network/Cookies)',
        'Haisomi tokeni wala historia (Local State / History)',
      ],
      autoDetectLabel: 'Ugunduzi wa Kiotomatiki',
      autoDetectOn: 'Unagundua Kiotomatiki',
      autoDetectOff: 'Umezimwa',
      refreshBtn: 'Kagua Tena',
      clearAllBtn: "Weka wasifu wote kama umekaguliwa",
      runningLabel: 'Dirisha limefunguliwa',
      waitingForStatus: 'Inasubiri ukaguzi',
      stoppedLabel: 'Imefungwa',
      installedLabel: "Kimesakinishwa",
      missingLabel: 'Haipatikani',
      colBrowser: 'Kivinjari',
      colProfile: 'Wasifu',
      colAccount: 'Utambulisho Uliofichwa',
      colStatus: 'Hali',
      colActions: 'Hatua',
      statusDetected: 'Imegunduliwa',
      statusCleared: "Imekaguliwa",
      clearSessionBtn: "Weka kama imekaguliwa",
      emptyTitle: 'Hakuna wasifu wa kivinjari uliogunduliwa',
      emptyDesc: 'Ufuatiliaji ukiwashwa, hapa huonekana wasifu wa Chrome na Edge ambao taarifa zake zinapatikana kwenye Windows hii.',
      signOutBtn: 'Toka',
      signOutTitle: 'Toka kwenye wasifu huu',
      signOutDesc: 'ZamuVault inafungua {browser} kwenye wasifu huu ili mtumiaji atoke pale pale. ZamuVault haioni manenosiri, cookies wala historia.',
      detectedAtLabel: 'Imeonekana {time}',
      syncOn: 'Usawazishaji umewashwa',
      browserOpenNow: 'Kivinjari kiko wazi sasa',
      actionAccountTitle: 'Ondoa akaunti kwenye kivinjari',
      actionAccountDesc: 'Inafungua dirisha la wasifu huu. Bofya picha ya wasifu juu kulia, kisha chagua kutoka (Sign out).',
      actionWebTitleChrome: 'Toka kwenye Google mtandaoni',
      actionWebTitleEdge: 'Toka kwenye Microsoft mtandaoni',
      actionWebDescChrome: 'Mbofyo mmoja: inatoa Gmail, YouTube na huduma zingine za Google kwenye wasifu huu.',
      actionWebDescEdge: 'Mbofyo mmoja: inatoa Outlook, Bing na huduma zingine za Microsoft kwenye wasifu huu.',
      actionClearTitle: 'Futa data ya kuvinjari',
      actionClearDesc: 'Inafungua dirisha la wasifu huu. Bonyeza Ctrl + Shift + Delete, chagua "Cookies" na "Muda wote", kisha futa. Inatoa tovuti zote, kama Facebook na Instagram.',
      openBtn: 'Fungua',
      openedLabel: 'Imefunguliwa',
      guestTipTitle: 'Kidokezo kwa watumiaji wa muda',
      guestTipDesc: 'Mpe mteja dirisha la Mgeni (Chrome) au InPrivate (Edge). Akilifunga, akaunti na historia yake hufutika zenyewe.',
      signOutDone: 'Nimemaliza, weka kama imekaguliwa',
      signedOutConfirmed: 'Akaunti haionekani tena kwenye wasifu huu.',
      closeBtn: 'Funga',
    },
    scan: {
      title: 'Ukaguzi wa kompyuta',
      runningTitle: 'Inakagua kompyuta',
      runningDesc: 'Inaangalia folda, programu na vivinjari. Huchukua sekunde chache.',
      steps: ['Folda zinazofuatiliwa', 'Programu zilizosakinishwa', 'Vivinjari na wasifu'],
      stepWaiting: 'Inasubiri',
      stepRunning: 'Inakagua',
      stepDone: 'Imekamilika',
      doneTitle: 'Ukaguzi umekamilika',
      doneClean: 'Hakuna kipya cha kukagua. Kompyuta iko safi.',
      doneFound: 'Kuna vitu vya kukagua. Maelezo yako hapa chini.',
      finishedAt: 'Imekaguliwa saa {time}',
      filesTitle: 'Faili',
      appsTitle: 'Programu',
      browsersTitle: 'Vivinjari',
      pendingCount: 'Yanasubiri ukaguzi: {n}',
      newBadge: 'Mpya',
      noneNew: 'Hakuna kipya',
      foldersChecked: 'Folda {n} zimekaguliwa',
      foldersCheckedOne: 'Folda 1 imekaguliwa',
      foldersMissing: 'Folda {n} hazipatikani',
      sessionsCount: 'Wasifu wenye akaunti: {n}',
      openBrowsers: 'Wazi sasa: {list}',
      detectionOff: 'Ugunduzi wa vivinjari umezimwa',
      moreItems: '+{n} zaidi',
      reviewBtn: 'Kagua',
      doneBtn: 'Sawa',
      noShiftTitle: 'Hakuna zamu inayoendelea',
      noShiftDesc: 'Anzisha zamu ili ZamuVault ikague faili na programu mpya. Vivinjari vimekaguliwa.',
      errorTitle: 'Ukaguzi haukukamilika',
      retryBtn: 'Jaribu tena',
    },
    protection: {
      title: 'Muda wa Kujifunga',
      toggleOn: 'Umewashwa',
      toggleOff: 'Umezimwa',
      closeTimerBtn: "Zima kujifunga",
      enableTimerBtn: "Washa kujifunga",
      timeoutLabel: 'Funga baada ya kutotumika',
      warningLabel: 'Onyo la saa kabla ya kufunga',
      secondsUnit: 'sek',
      idleCounterLabel: 'Kutotumika',
      remainingLabel: 'Inasalia',
      activityPaused: 'Matumizi yanaendelea — muda umesimama',
      activityCounting: 'Hakuna matumizi — inahesabu',
      sourceWindows: 'Windows Input',
      sourceSession: 'Kipanya na Kinanda',
      warningModalTitle: "Skrini itajifunga",
      warningModalDesc: "Windows itafunga skrini kulinda faragha; kompyuta haitazimwa. Chagua Endelea kutumia PC ili kuahirisha.",
      warningCancelBtn: "Endelea kutumia PC",
      warningLockNowBtn: 'Funga Sasa',
      lockedScreenTitle: 'Skrini Imefungwa',
      lockedScreenWindowsDesc: 'Windows imefungwa kulinda faragha ya zamu.',
      lockedScreenSessionDesc: 'Kikao kimefungwa kulinda faragha ya zamu.',
      unlockBtn: 'Fungua Kikao',
    },
    overview: {
      downloadsWatching: "Downloads inafuatiliwa",
      foldersWatching: "Folda ulizowasha zinafuatiliwa",
      recentTitle: "Matukio ya hivi karibuni",
      recentEmpty: "Faili mpya itaonekana hapa baada ya kutulia kwenye folda inayofuatiliwa.",
      openFilesBtn: "Tazama ukaguzi",
      scanBtn: 'Kagua Sasa',
      howTitle: 'Jinsi ZamuVault inavyosaidia',
      howWatchTitle: 'Fuatilia faili',
      howWatch: 'Faili mpya kwenye Downloads au folda uliyowasha zinaonekana baada ya kutulia.',
      howLockTitle: 'Funga ikiwa hakuna shughuli',
      howLock: 'Washa kufunga kiotomatiki ili Windows ifunge skrini baada ya muda ulioweka.',
      howEndTitle: 'Maliza zamu',
      howEnd: 'Hifadhi kazi unayohitaji, kagua faili, kisha maliza zamu kabla ya kumkabidhi mtu mwingine.',
      statusReady: 'Tayari kukabidhi',
      statusWaitingOne: 'Kitu 1 kinasubiri',
      statusWaitingMany: 'Vitu {n} vinasubiri',
      statusStandby: 'Zamu haijaanza',
      statusStandbySub: 'Ufuatiliaji umesimama',
      readinessLabel: 'Utayari wa kukabidhi',
      startedAt: 'Ilianza {time}',
      handoverTitle: 'Kabla ya kukabidhi',
      handoverDesc: 'Kagua vilivyoongezeka kwenye zamu hii, kisha maliza zamu ili anayefuata aanze na kompyuta safi.',
      startTitle: 'Anza zamu mpya',
      startDesc: 'Zamu ikianza, faili mpya, programu na vivinjari vilivyofunguliwa vinafuatiliwa hadi utakapoimaliza.',
      endCta: 'Maliza zamu na ukabidhi',
      filesHint: 'Downloads na folda ulizowasha',
      appsHint: 'Zilizosakinishwa wakati wa zamu',
      browsersHintOpen: 'Funga kabla ya kuondoka',
      browsersHintClosed: 'Chrome na Edge zimefungwa',
      nothingWaiting: 'Hakuna kinachosubiri',
      reviewAction: 'Kagua',
      chipNoFolders: 'Hakuna folda inayofuatiliwa',
      chipLockAfter: 'Hujifunga baada ya dak {n}',
      chipLockOff: 'Kujifunga kumezimwa',
      chipStandby: 'Ufuatiliaji umesimama',
      lockCardTitle: 'Kujifunga kiotomatiki',
      lastLockLabel: 'Ilifungwa mwisho',
      lockReasonManual: 'kwa mkono',
      lockReasonIdle: 'bila matumizi',
      privacyNote: 'Inaona majina, ukubwa na mahali pa faili mpya tu. Haisomi manenosiri, cookies wala historia ya kivinjari.',
    },
    settings: {
      chooseFolder: "Chagua folda",
      aboutTitle: "Kuhusu ZamuVault",
      versionLabel: "Toleo",
      title: 'Mipangilio',
      themeTitle: "Mwonekano na lugha",
      themeSystem: 'System (Windows)',
      themeLight: 'Mchana (Light)',
      themeDark: 'Usiku (Dark)',
      startupTitle: "Kuanzisha na kuendesha nyuma",
      runAtStartupLabel: 'Washa Kiotomatiki PC Ikiwaka',
      storeReadyTitle: 'Microsoft Store (MSIX)',
      storeReadyDesc: 'Imetayarishwa kwa usakinishaji salama wa Windows 10 na 11.',
      trustedTitle: 'Orodha ya Vinavyoaminika',
      trustedPlaceholder: 'Andika jina la faili au programu (mf. InvoiceTemplate.pdf)',
      trustedAddBtn: 'Ongeza',
      trustedEmpty: 'Hakuna kitu kilichoongezwa bado.',
      foldersTitle: 'Folda Zinazofuatiliwa',
      addFolderPlaceholder: 'Njia ya folda (mf. C:\\Users\\Jina\\Downloads)',
      addFolderLabelPlaceholder: 'Jina fupi (mf. Desktop)',
      addFolderBtn: 'Ongeza',
      folderExists: 'Ipo tayari',
      folderMissing: 'Haipo',
      folderToggleOn: 'Inafuatiliwa',
      folderToggleOff: 'Imesitishwa',
      removeFolderBtn: 'Ondoa',
    },
    updates: {
      title: 'Sasisho la programu',
      description: 'Toleo la ZamuVault lililopo kwenye kompyuta hii na sasisho jipya.',
      currentLabel: 'Toleo lililopo',
      channelLabel: 'Chanzo cha sasisho',
      channelValue: 'Microsoft Store',
      checkBtn: 'Angalia sasisho',
      checkingBtn: 'Inakagua...',
      upToDateTitle: 'Uko kwenye toleo jipya zaidi',
      upToDateDesc: 'Hakuna sasisho jipya kwa sasa.',
      checkedAt: 'Ilikaguliwa {time}',
      neverChecked: 'Bado haijakaguliwa',
      availableTitle: 'ZamuVault {version} iko tayari',
      availableTitleGeneric: 'Sasisho jipya liko tayari',
      availableHeroTitle: 'ZamuVault imeboreshwa',
      versionLine: 'ZamuVault {version}',
      availableDesc: 'Sasisha sasa bila kupoteza mipangilio, historia wala zamu inayoendelea.',
      newBadge: 'Mpya',
      updateBtn: 'Sasisha sasa',
      laterBtn: 'Baadaye',
      stepDownload: 'Kupakua kutoka Microsoft Store',
      stepInstall: 'Kusakinisha toleo jipya',
      stepRestart: 'Kufungua ZamuVault upya',
      downloadingTitle: 'Inapakua sasisho...',
      installingTitle: 'Inasakinisha sasisho...',
      restartingTitle: 'Sasisho limekamilika',
      restartingDesc: 'ZamuVault inajifunga na kujifungua upya kwenye toleo jipya.',
      safeNote: 'Sasisho linatoka Microsoft Store na limesainiwa na Microsoft.',
      shiftNote: 'Kama kuna zamu inayoendelea, itahifadhiwa na kuendelea baada ya sasisho.',
      canceledMsg: 'Sasisho limesitishwa. Unaweza kusasisha wakati wowote.',
      errorTitle: 'Sasisho halijakamilika',
      errorOffline: 'Hakuna muunganisho wa intaneti. Unganisha kisha ujaribu tena.',
      errorStore: 'Microsoft Store haikujibu kwa sasa. Jaribu tena baada ya muda mfupi.',
      errorInstall: 'Sasisho halikusakinishwa. Hakikisha chaji na intaneti, kisha ujaribu tena.',
      retryBtn: 'Jaribu tena',
      notSupportedDesc: 'Sasisho la ndani linapatikana kwenye ZamuVault iliyopakuliwa kutoka Microsoft Store.',
      iconLabel: 'Sasisho jipya linapatikana',
      iconProgress: 'Inasasisha, {percent}%',
      pillLabel: 'Sasisha',
      pillRestarting: 'Inafunguka upya',
      drawerTitle: 'Sasisho la ZamuVault',
      whatsNewTitle: 'Karibu ZamuVault {version}',
      whatsNewSubtitle: 'Haya ndiyo mapya katika toleo hili.',
      whatsNewBtn: 'Endelea',
      whatsNewLink: 'Kipya katika toleo hili',
      autoCheckNote: 'ZamuVault hukagua sasisho yenyewe kila saa 6. Hakuna kinachosakinishwa bila ruhusa yako.',
    },
    assistant: {
      title: 'Msaidizi wa ZamuVault',
      subtitle: 'Anafanya kazi ndani ya kompyuta hii',
      launcherLabel: 'Msaidizi wa ZamuVault (F1)',
      launcherShort: 'Msaada',
      welcomeTitle: 'Habari! Nikusaidie nini leo?',
      welcomeDesc: 'Niulize chochote kuhusu ZamuVault, kwa Kiswahili au Kiingereza.',
      placeholder: 'Uliza kuhusu ZamuVault...',
      send: 'Tuma',
      newChat: 'Mazungumzo mapya',
      typing: 'Msaidizi anaandika',
      relatedTitle: 'Maswali yanayohusiana',
      tryTheseTitle: 'Jaribu kuuliza',
      footnote: 'Majibu yanatoka ndani ya ZamuVault. Hakuna kinachotumwa mtandaoni.',
      thinkingSteps: ['Ninasoma swali lako', 'Ninatafuta kwenye mwongozo wa ZamuVault', 'Ninaandaa jibu'],
      popularTitle: 'Maswali yanayoulizwa mara nyingi',
      statusOnline: 'Yuko tayari kukusaidia',
      topics: {
        general: 'Jumla',
        shift: 'Zamu',
        files: 'Faili',
        apps: 'Programu',
        browsers: 'Vivinjari',
        lock: 'Kujifunga',
        pin: 'Usalama na PIN',
        reports: 'Ripoti',
        updates: 'Sasisho',
        startup: 'Kuanzisha',
        privacy: 'Faragha na data',
        settings: 'Mipangilio',
      },
    },
    wizard: {
      title: 'Maliza Zamu',
      subtitle: 'Kagua vitu vipya kabla ya kumkabidhi mwenzako kompyuta.',
      stepFiles: 'Faili Mpya',
      stepApps: 'Programu Mpya',
      stepBrowsers: 'Chrome & Edge',
      keepPendingLabel: "Weka faili zote kama zimekaguliwa",
      deletePendingLabel: "Hamisha faili zinazosubiri kwenye Recycle Bin",
      skipFilesLabel: "Acha faili zilivyo",
      trustAppsLabel: 'Ziweke programu mpya kwenye orodha ya Trusted',
      clearBrowsersLabel: 'Safisha arifa za vikao vya Chrome & Edge',
      lockAfterLabel: 'Funga skrini ya Windows pia (kwa kuondoka mezani)',
      handoverHint: "Skrini ikifungwa, itafunguliwa kupitia Windows.",
      confirmDeleteCheck: "Nathibitisha kuhamisha faili hizi kwenye Recycle Bin.",
      executeBtn: "Maliza zamu",
      nothingPending: 'Hakuna kipengele kipya kinachosubiri.',
    },
    history: {
      title: 'Historia ya zamu',
      empty: 'Bado hakuna zamu iliyokamilika.',
      keptLabel: 'Ziliachwa',
      deletedLabel: "Ziliondolewa",
      appsLabel: 'Programu',
      browsersLabel: 'Vivinjari',
      currentTitle: 'Zamu ya sasa',
      endedLabel: 'Ilimalizika',
      locksLabel: 'Kufuli',
    },
    report: {
      documentTitle: 'Ripoti ya zamu',
      generatedAt: 'Imetengenezwa {time}',
      currentShift: 'Zamu ya sasa',
      historyTitle: 'Historia ya zamu zilizopita',
      summaryTitle: 'Muhtasari',
      filesTitle: 'Faili za zamu ya sasa',
      appsTitle: 'Programu za zamu ya sasa',
      noFiles: 'Hakuna faili iliyogunduliwa kwenye zamu hii.',
      noApps: 'Hakuna programu iliyogunduliwa kwenye zamu hii.',
      noShifts: 'Bado hakuna zamu iliyokamilika.',
      activeShift: 'Inaendelea',
      completedShift: 'Iliyokamilika',
      colName: 'Jina',
      colFolder: 'Folda',
      colPath: 'Njia',
      colSize: 'Ukubwa',
      colStatus: 'Hali',
      colDetected: 'Ilibainishwa',
      colReviewed: 'Ilikaguliwa',
      colType: 'Aina',
      colPublisher: 'Mchapishaji',
      footer: 'Ripoti hii imetengenezwa kwenye kompyuta hii na ZamuVault. Data haikutumwa mtandaoni.',
      exportCsv: 'Hifadhi CSV',
      printPdf: 'Chapisha / PDF',
      savedTo: 'Ripoti imehifadhiwa: {path}',
      saveFailed: 'Imeshindikana kuhifadhi ripoti.',
      clearHistoryButton: 'Futa historia',
      clearHistoryTitle: 'Ufute historia yote ya zamu?',
      clearHistoryDesc: 'Hatua hii haiwezi kutenduliwa. Zamu {count} zilizohifadhiwa zitafutwa; zamu inayoendelea haitaguswa.',
      clearHistoryConfirm: 'Futa historia',
      historyCleared: 'Historia ya zamu imefutwa.',
      showMoreHistory: 'Onyesha zamu zaidi',
    },
    onboarding: {
      title: 'Karibu kwenye ZamuVault',
      subtitle: 'Msaidizi wako wa kukabidhi kompyuta ya pamoja kwa usalama.',
      f1Title: 'Fuatilia faili mpya',
      f1Desc: 'Faili mpya kwenye Downloads na folda unazochagua zinaonekana kwenye Ukaguzi ili uamue kuziacha au kuziondoa.',
      f2Title: 'Programu na vivinjari',
      f2Desc: 'Programu mpya na akaunti zinazoingia kwenye Chrome au Edge zinaonekana. Manenosiri, cookies na historia hazisomwi kamwe.',
      f3Title: 'Kujifunga kiotomatiki',
      f3Desc: 'Baada ya muda usio na matumizi, onyo linaonekana kisha Windows inafunga skrini yenyewe.',
      f4Title: 'Kabidhi kwa utulivu',
      f4Desc: 'Kagua, safisha na funga zamu kwa hatua chache. Ripoti zinaweza kuhifadhiwa au kuchapishwa.',
      privacy: 'Data yote inabaki kwenye kompyuta hii. Unaweza kubadilisha mipangilio wakati wowote.',
      startBtn: 'Anza kutumia ZamuVault',
      stepLabels: ['Karibu', 'Lugha', 'Makubaliano', 'Ulinzi', 'Tayari'],
      stepOf: 'Hatua {step} kati ya {total}',
      nextBtn: 'Endelea',
      backBtn: 'Rudi',
      languageTitle: 'Chagua lugha',
      languageDesc: 'ZamuVault itatumia lugha hii kwenye skrini, arifa na ripoti. Unaweza kuibadilisha baadaye kwenye Settings.',
      termsTitle: 'Makubaliano ya matumizi',
      termsDesc: 'Tafadhali soma masharti haya kabla ya kuanza kutumia ZamuVault.',
      termsSections: [
        { title: '1. Leseni', body: 'ZamuVault ni programu ya umiliki. Ikiwa umeruhusiwa kuitumia, unaweza kuisakinisha na kuitumia kwa matumizi yako binafsi au ya ndani ya taasisi yako. Makubaliano haya hayakuhamishii umiliki wa programu.' },
        { title: '2. Vikwazo', body: 'Isipokuwa pale sheria inaporuhusu waziwazi, huruhusiwi kunakili, kubadilisha, kuchambua msimbo wa ndani, kuchapisha, kutoa leseni ndogo, kuuza au kusambaza ZamuVault au sehemu yake bila ruhusa ya maandishi ya mwenye haki.' },
        { title: '3. Umiliki', body: 'ZamuVault na haki zote za miliki bunifu zinazohusiana nayo zinabaki kwa mwenye haki. Haki zote ambazo hazijatolewa waziwazi kwenye makubaliano haya zimehifadhiwa.' },
        { title: '4. Faragha', body: 'Data yote ya ZamuVault inabaki kwenye kompyuta hii. ZamuVault haisomi manenosiri, cookies wala historia ya kuvinjari, na haituma taarifa zako kwa mtu yeyote. Sasisho linapatikana kupitia Microsoft Store pekee.' },
        { title: '5. Hakuna dhamana', body: 'Kwa kiwango kinachoruhusiwa na sheria, ZamuVault inatolewa "kama ilivyo", bila dhamana au masharti ya aina yoyote. Haki zako za kisheria, kama zipo, haziathiriwi.' },
        { title: '6. Kukubali', body: 'Kwa kuchagua "Ninakubali" na kuendelea, unathibitisha kuwa umesoma na kukubali masharti haya na kwamba umeruhusiwa kutumia programu hii.' },
      ],
      termsAgree: 'Nimesoma na ninakubali makubaliano ya matumizi',
      pinTitle: 'Linda mipangilio kwa PIN',
      pinDesc: 'PIN ya mmiliki inazuia mtu mwingine kufunga zamu, kuzima ufuatiliaji, kubadilisha mipangilio au kufuta historia bila ruhusa yako. Hiari, lakini inapendekezwa.',
      pinSkip: 'Ruka kwa sasa',
      pinSave: 'Weka PIN na uendelee',
      pinAlreadySet: 'PIN ya mmiliki tayari imewekwa kwenye kompyuta hii.',
      doneTitle: 'Kila kitu kiko tayari',
      doneDesc: 'ZamuVault imewekwa. Anza zamu ukiwa tayari kumkabidhi mtu kompyuta.',
      shortcutLabel: 'Weka ZamuVault kwenye Desktop',
      shortcutHint: 'Aikoni ya kuifungua haraka. Pia iko kwenye Start menu.',
      doneLanguage: 'Lugha',
      doneTerms: 'Makubaliano',
      doneTermsValue: 'Yamekubaliwa',
      donePin: 'PIN ya mmiliki',
      donePinOn: 'Imewekwa',
      donePinOff: 'Haijawekwa (unaweza kuiweka kwenye Settings)',
    },
    pin: {
      sectionTitle: 'Usalama wa mmiliki',
      sectionDesc: 'PIN huzuia operator kubadilisha mipangilio, kuzima ufuatiliaji, kufunga zamu au kufuta historia bila ruhusa yako.',
      stateOn: 'PIN imewekwa',
      stateOff: 'Hakuna PIN',
      currentLabel: 'PIN ya sasa',
      newLabel: 'PIN mpya',
      confirmLabel: 'Rudia PIN mpya',
      setBtn: 'Weka PIN',
      changeBtn: 'Badilisha PIN',
      removeBtn: 'Ondoa PIN',
      hint: 'Tumia tarakimu 4 hadi 8.',
      savedMsg: 'PIN ya mmiliki imehifadhiwa.',
      removedMsg: 'PIN ya mmiliki imeondolewa.',
      promptTitle: 'Weka PIN ya mmiliki',
      promptDesc: 'Kitendo hiki kinalindwa na PIN ya mmiliki. Weka PIN ili kuendelea.',
      promptPlaceholder: 'PIN ya mmiliki',
      promptSubmit: 'Thibitisha',
      promptCancel: 'Ghairi',
      mismatch: 'PIN mbili hazifanani.',
      showPin: 'Onyesha PIN',
      hidePin: 'Ficha PIN',
      lockoutNote: 'Baada ya majaribio 5 yasiyo sahihi, PIN inafungwa kwa dakika 5.',
    },
    ui: {
      navGroupReview: "Ukaguzi wa zamu",
      navGroupManage: "Usimamizi",
      descOverview: "Hali ya kompyuta na hatua za kukabidhi",
      descFiles: "Faili mpya za zamu",
      descApps: "Programu mpya za zamu",
      descBrowsers: "Hali ya Chrome na Edge",
      descReports: "Zamu ya sasa na zilizopita",
      descSettings: "Mwonekano, folda na ulinzi",
      shiftNone: "Hakuna zamu",
      shiftStartHint: "Anza zamu ili kufuatilia",
      themeToLight: "Badilisha kuwa mwanga",
      themeToDark: "Badilisha kuwa giza",
      dataLocal: "Data inabaki kwenye kompyuta hii",
      heroReadyDesc: "Ukaguzi umekamilika. Kompyuta iko tayari kukabidhiwa.",
      heroWaitingDesc: "Kagua vilivyosalia kabla ya kumaliza zamu.",
      heroStarted: "Ilianza {time}",
      holidayGreeting: "Heri ya Krismasi na Mwaka Mpya",
      heroDuration: "Muda wa zamu",
      checklistTitle: "Orodha ya kukabidhi",
      checklistDesc: "Hatua hizi zinasaidia anayefuata kuanza na kompyuta safi.",
      checklistDone: "{done} kati ya {total} zimekamilika",
      checkFilesTitle: "Kagua faili mpya",
      checkFilesOne: "Faili 1 inasubiri uamuzi",
      checkFilesMany: "Faili {n} zinasubiri uamuzi",
      checkFilesDone: "Hakuna faili inayosubiri",
      checkAppsTitle: "Kagua programu mpya",
      checkAppsOne: "Programu 1 inasubiri ukaguzi",
      checkAppsMany: "Programu {n} zinasubiri ukaguzi",
      checkAppsDone: "Hakuna programu mpya",
      checkBrowsersTitle: "Funga vivinjari",
      checkBrowsersOpen: "{names} bado iko wazi",
      checkFoldersTitle: "Fuatilia folda",
      checkLockTitle: "Washa kujifunga kiotomatiki",
      actionOpen: "Fungua",
      actionTurnOn: "Washa",
      viewAll: "Tazama zote",
      lastShiftTitle: "Zamu iliyopita",
      lockOff: "Imezimwa",
      watching: "Inafuatilia",
      clearSelection: "Ondoa uchaguzi",
      pathLabel: "Njia kamili",
      noWatchedTitle: "Hakuna folda inayofuatiliwa",
      inactiveTitle: "Zamu haijaanza",
      allReviewedTitle: "Faili zote zimekaguliwa",
      moreActions: "Vitendo zaidi",
      unknownPublisher: "Mchapishaji hajulikani",
      appsEmptyInactive: "Anza zamu ili programu mpya zinazosakinishwa zionekane hapa.",
      detectionTitle: "Ugunduzi wa vivinjari",
      detectionDesc: "Huona kama Chrome au Edge iko wazi, na majina ya wasifu tu.",
      profilesTitle: "Wasifu uliogunduliwa",
      profilesCount: "Wasifu {n}",
      profilesCountOne: "Wasifu 1",
      lastChecked: "Imekaguliwa {time}",
      notChecked: "Bado haijakaguliwa",
      completedShifts: "Zamu zilizokamilika",
      filesRemovedTotal: "Faili zilizoondolewa",
      filesKeptTotal: "Faili zilizoachwa",
      locksTotal: "Mara skrini ilipofungwa",
      colDate: "Ilimalizika",
      colDuration: "Muda",
      recentShiftsNote: "Zamu 8 za karibuni huonekana kwanza; hadi 25 huhifadhiwa kwenye kompyuta hii.",
      appearanceDesc: "Chagua mwonekano na lugha ya programu.",
      languageTitle: "Lugha",
      foldersDesc: "Faili mpya kwenye folda hizi zinaonekana kwenye Ukaguzi wakati wa zamu.",
      lockSettingsDesc: "Muda wa onyo kabla Windows haijafunga skrini.",
      startupDesc: "Jinsi programu inavyoanza na kuendelea kufanya kazi nyuma.",
      trustedDesc: "Majina ya faili au programu ambazo hazitaletewa arifa.",
      aboutDesc: "Data yote ya zamu inabaki kwenye kompyuta hii.",
      systemFolder: "Folda ya Windows",
      runAtStartupHint: "Ianze yenyewe ukiingia kwenye Windows.",
      desktopShortcutLabel: "Aikoni kwenye Desktop",
      desktopShortcutHint: "Njia ya mkato ya ZamuVault kwenye Desktop yako. Inabaki baada ya kila sasisho.",
      wizardFilesQuestion: "Ufanye nini na faili zinazosubiri?",
      wizardLockTitle: "Baada ya kumaliza",
      wizardCloseBrowsers: "Omba Windows ifunge madirisha ya Chrome na Edge",
      wizardClearBrowsers: "Ondoa arifa za vivinjari za zamu hii",
      deleteTitle: "Ondoa faili ulizochagua",
      deletePermanent: "Futa kabisa (haiwezi kurejeshwa)",
      deleteRecycleHint: "Faili zitahamishiwa kwenye Recycle Bin na zinaweza kurejeshwa.",
      closeLabel: "Funga",
      waitingService: "Inasubiri huduma ya ZamuVault. Inajaribu kuungana tena.",
      retry: "Jaribu tena",
      connectionLost: "Muunganisho umekatika. Taarifa zilizoonyeshwa zinaweza kuwa za awali.",
      saveAppearanceFailed: "Imeshindikana kuhifadhi mwonekano.",
      dismiss: "Sawa",
      addManually: "Ongeza kwa kuandika njia",
      greetMorning: "Habari za asubuhi",
      greetAfternoon: "Habari za mchana",
      greetEvening: "Habari za jioni",
      heroStatFiles: "Faili mpya",
      heroStatApps: "Programu mpya",
      heroStatBrowsers: "Vivinjari wazi",
      heroStatWatching: "Folda zinazofuatiliwa",
      heroStatAutoLock: "Kujifunga",
      heroStatLastShift: "Zamu iliyopita",
      heroPendingSuffix: "{n} zinasubiri",
      heroNever: "Bado",
      readinessShort: "Utayari",
      activityTitle: "Shughuli za zamu",
      activityDesc: "Matukio muhimu tangu zamu ianze",
      activityEmpty: "Hakuna tukio jipya bado. Faili mpya, programu na akaunti zinazoingia zitaonekana hapa.",
      activityEmptyStandby: "Anza zamu ili kuona shughuli za kompyuta hii.",
      viewNotifications: "Arifa zote",
      backupTitle: "Nakala rudufu ya mipangilio",
      backupDesc: "Hifadhi mipangilio, folda, orodha ya vinavyoaminika na historia kwenye faili moja, au rejesha kutoka faili uliyohifadhi.",
      exportSettingsBtn: "Hifadhi mipangilio",
      importSettingsBtn: "Rejesha mipangilio",
      exportedMsg: "Mipangilio imehifadhiwa: {path}",
      importedMsg: "Mipangilio imerejeshwa.",
      backupFailedMsg: "Imeshindikana kusoma au kuhifadhi faili la nakala rudufu. Hakikisha ni faili sahihi la ZamuVault.",
      importConfirmTitle: "Rejesha mipangilio?",
      importConfirmDesc: "Folda, orodha ya vinavyoaminika, historia na mipangilio ya sasa yatabadilishwa na yaliyomo kwenye faili. Zamu inayoendelea haitaguswa.",
      importConfirmBtn: "Rejesha",
    },
    errors: {
      generic: 'Imeshindikana kutekeleza ombi.',
      invalidFolder: 'Weka njia sahihi ya folda iliyopo kwenye diski.',
      confirmRequired: 'Thibitisha kwanza kabla ya kufuta.',
      fileNotFound: 'Faili hili halipo tena kwenye zamu hii.',
      fileOutsideFolders: 'Faili hili liko nje ya folda zinazofuatiliwa.',
      fileChanged: 'Faili limebadilika au limehamishwa baada ya kugunduliwa. Likague tena kabla ya kulifuta.',
      fileDeleteFailed: 'Imeshindikana kufuta faili. Huenda bado liko wazi kwenye programu nyingine.',
      appNotFound: 'Programu hii haipo tena kwenye orodha.',
      browserStillOpen: 'Madirisha ya kivinjari bado yako wazi. Hifadhi kazi yako kisha uyafunge.',
      browserCloseFailed: 'Windows imeshindwa kufunga madirisha ya kivinjari.',
      browserSessionNotFound: 'Wasifu huu wa kivinjari haupo tena. Kagua vivinjari tena.',
      browserOpenFailed: 'Imeshindikana kufungua kivinjari. Hakikisha kimesakinishwa kwenye kompyuta hii.',
      lockFailed: 'Windows imeshindwa kufunga skrini.',
      folderRefused: 'Chagua folda maalum ya mtumiaji, si diski nzima wala folda ya programu.',
      folderNotFound: 'Folda hii haipatikani tena.',
      folderRemoveRefused: 'Folda hii haiwezi kuondolewa.',
      trustedInvalid: 'Weka jina sahihi la faili, folda au programu.',
      pinRequired: 'Weka PIN ya mmiliki ili kuendelea.',
      pinInvalid: 'PIN ya mmiliki si sahihi.',
      pinFormat: 'PIN iwe tarakimu 4 hadi 8.',
      pinLocked: 'Majaribio mengi yasiyo sahihi. Kwa usalama, subiri hadi dakika 5 kisha ujaribu tena.',
      backupInvalid: 'Faili la nakala rudufu si sahihi au lina data isiyokubalika.',
    },
  },
  en: {
    appName: 'ZamuVault',
    languageLabel: 'Language',
    nav: {
      overview: 'Home',
      files: 'Review',
      apps: 'Apps',
      browsers: 'Browsers',
      reports: 'Reports',
      settings: 'Settings',
    },
    topBar: {
      notificationsBtn: 'Alerts',
      trayActiveTitle: 'ZamuVault is running in the tray',
      trayActiveDesc: 'Monitoring new files, installed apps, and browsers in the background.',
      restoreWindowBtn: 'Open Window',
      cleanWizardBtn: 'End Shift',
    },
    shiftStatus: {
      active: "Shift in progress",
      standby: "No active shift",
      startedAt: 'Started',
      startShift: 'Start Shift',
      endShift: 'End Shift',
      lockNow: 'Lock Screen',
      operatorLabel: 'Workstation',
      shiftDuration: 'Shift Time',
      watchedCount: 'Folders',
      backgroundWatching: 'Background monitor active',
    },
    metrics: {
      pendingFiles: "Files to review",
      newApps: 'New Apps',
      browserSessions: "Open browsers",
      autoLockTimer: 'Auto-Lock',
      autoLockOff: 'Off',
      minutesUnit: 'min',
    },
    notifications: {
      title: 'Notifications',
      empty: 'Nothing new in this shift. New files, new apps and accounts signed in to browsers appear here.',
      markAllRead: "Mark all as read",
      newFileTitle: 'New file in {folder}',
      newFolderTitle: 'New folder in {folder}',
      newInstallerTitle: 'Installer saved in {folder}',
      newAppTitle: 'New app installed',
      browserAccountTitle: 'Account signed in to {browser}',
      browserActivityTitle: 'Account signed in to a browser',
      browserOpenedTitle: 'Browser opened',
      folderFiles: '{n} files',
      folderFilesOne: '1 file',
      openSection: 'Review',
      unreadLabel: 'New',
      earlierLabel: 'Earlier',
    },
    files: {
      detailsLabel: "Details and actions",
      recycleAction: "Move to Recycle Bin",
      title: 'Shift Files & Downloads',
      subtitle: 'Files downloaded or added during this shift.',
      searchPlaceholder: 'Filter by name or path...',
      filterAll: 'All',
      filterPending: 'Pending',
      filterKept: 'Kept',
      filterDeleted: 'Deleted',
      colName: 'File',
      colLocation: 'Path',
      colDetectedAt: 'Detected',
      colSize: 'Size',
      colStatus: 'Status',
      colActions: 'Action',
      statusPending: 'Pending',
      statusKept: "Left in place",
      statusDeleted: "Removed",
      actionKeep: "Leave in place",
      actionDelete: "Remove",
      actionTrust: "Trust this filename",
      actionKeepSelected: "Leave selected in place",
      actionDeleteSelected: 'Delete Selected',
      selectAllLabel: 'Select all',
      selectedCount: 'selected',
      actionScanNow: 'Scan Now',
      emptyTitle: 'No new files detected',
      emptyDesc: 'Downloaded or added files in watched folders appear here automatically.',
      inactiveDesc: 'Select Start Shift to begin monitoring new files.',
      noWatchedFoldersDesc: 'Enable Downloads or choose a folder in Settings.',
      enableDownloads: 'Enable Downloads',
      emptyFilteredDesc: 'No files match this filter.',
      confirmDeleteTitle: 'Confirm Permanent Deletion',
      confirmDeleteDesc: 'This file will be permanently removed from disk.',
      confirmDeleteMultiDesc: 'The selected files will be permanently removed from disk.',
      confirmDeleteButton: 'Delete Permanently',
      cancelButton: 'Cancel',
    },
    apps: {
      installerLabel: "Installer file",
      installedAppLabel: "Installed app",
      openWindowsSettings: "Open Windows settings",
      title: 'Installed Apps & Installers',
      subtitle: 'New software or installers detected with install path.',
      colName: 'Application',
      colType: 'Type',
      colPath: 'Install Path',
      colPublisher: 'Source',
      colDetectedAt: 'Detected',
      colStatus: 'Status',
      colActions: 'Action',
      statusPending: 'Review Needed',
      statusTrusted: 'Trusted',
      statusRemoved: 'Removed',
      actionTrust: 'Trust',
      actionRemove: 'Remove',
      emptyTitle: 'No new apps detected',
      emptyDesc: 'Newly installed programs or MSI/MSIX/EXE installers appear here.',
    },
    browsers: {
      downloadsHint: "Downloads appear in Files when browsing as a guest, too.",
      webAppsHint: "A browser counts as open only while one of its windows is on screen. Web apps that run on Chrome or Edge (for example TikTok or YouTube) are not counted.",
      title: 'Chrome & Microsoft Edge',
      subtitle: "See browser status and profiles available on this Windows account.",
      privacyBannerTitle: "Browser profile monitoring",
      neverReadList: [
        'Never reads passwords (Login Data)',
        'Never reads cookies (Network/Cookies)',
        'Never reads tokens or history (Local State / History)',
      ],
      autoDetectLabel: 'Automatic Detection',
      autoDetectOn: 'Auto-Detect On',
      autoDetectOff: 'Paused',
      refreshBtn: 'Scan Browsers',
      clearAllBtn: "Mark all profiles reviewed",
      runningLabel: 'Window open',
      waitingForStatus: 'Waiting for status',
      stoppedLabel: 'Closed',
      installedLabel: "Installed",
      missingLabel: 'Not Present',
      colBrowser: 'Browser',
      colProfile: 'Profile',
      colAccount: 'Masked Identity',
      colStatus: 'Status',
      colActions: 'Action',
      statusDetected: 'Detected',
      statusCleared: "Reviewed",
      clearSessionBtn: "Mark as reviewed",
      emptyTitle: 'No browser profiles detected',
      emptyDesc: 'With monitoring enabled, Chrome and Edge profiles with available metadata on this Windows account appear here.',
      signOutBtn: 'Sign out',
      signOutTitle: 'Sign out of this profile',
      signOutDesc: 'ZamuVault opens {browser} in this profile so the person can sign out right there. ZamuVault never sees passwords, cookies or history.',
      detectedAtLabel: 'Seen {time}',
      syncOn: 'Sync on',
      browserOpenNow: 'Browser is open now',
      actionAccountTitle: 'Remove the account from the browser',
      actionAccountDesc: 'Opens a window of this profile. Select the profile picture at the top right, then choose Sign out.',
      actionWebTitleChrome: 'Sign out of Google on the web',
      actionWebTitleEdge: 'Sign out of Microsoft on the web',
      actionWebDescChrome: 'One click: signs this profile out of Gmail, YouTube and other Google services.',
      actionWebDescEdge: 'One click: signs this profile out of Outlook, Bing and other Microsoft services.',
      actionClearTitle: 'Clear browsing data',
      actionClearDesc: 'Opens a window of this profile. Press Ctrl + Shift + Delete, choose "Cookies" and "All time", then clear. This signs out of every website, such as Facebook and Instagram.',
      openBtn: 'Open',
      openedLabel: 'Opened',
      guestTipTitle: 'Tip for short-term users',
      guestTipDesc: 'Give visitors a Guest window (Chrome) or an InPrivate window (Edge). When they close it, their sign-ins and history are removed automatically.',
      signOutDone: 'Done, mark as reviewed',
      signedOutConfirmed: 'The account no longer shows in this profile.',
      closeBtn: 'Close',
    },
    scan: {
      title: 'Computer scan',
      runningTitle: 'Scanning this computer',
      runningDesc: 'Checking folders, apps and browsers. This takes a few seconds.',
      steps: ['Watched folders', 'Installed apps', 'Browsers and profiles'],
      stepWaiting: 'Waiting',
      stepRunning: 'Checking',
      stepDone: 'Done',
      doneTitle: 'Scan complete',
      doneClean: 'Nothing new to review. This computer is clean.',
      doneFound: 'There are items to review. The details are below.',
      finishedAt: 'Checked at {time}',
      filesTitle: 'Files',
      appsTitle: 'Apps',
      browsersTitle: 'Browsers',
      pendingCount: 'Waiting for review: {n}',
      newBadge: 'New',
      noneNew: 'Nothing new',
      foldersChecked: '{n} folders checked',
      foldersCheckedOne: '1 folder checked',
      foldersMissing: '{n} folders not found',
      sessionsCount: 'Profiles with an account: {n}',
      openBrowsers: 'Open: {list}',
      detectionOff: 'Browser detection is off',
      moreItems: '+{n} more',
      reviewBtn: 'Review',
      doneBtn: 'Done',
      noShiftTitle: 'No shift running',
      noShiftDesc: 'Start a shift so ZamuVault can check for new files and apps. Browsers were checked.',
      errorTitle: 'The scan did not finish',
      retryBtn: 'Try again',
    },
    protection: {
      title: 'Auto-Lock Timer',
      toggleOn: 'Active',
      toggleOff: 'Disabled',
      closeTimerBtn: "Turn off auto-lock",
      enableTimerBtn: "Turn on auto-lock",
      timeoutLabel: 'Lock after inactivity',
      warningLabel: 'Clock warning before lock',
      secondsUnit: 'sec',
      idleCounterLabel: 'Idle',
      remainingLabel: 'Remaining',
      activityPaused: 'Activity detected — timer paused',
      activityCounting: 'Idle — counting down',
      sourceWindows: 'Windows Input',
      sourceSession: 'Cursor & Keyboard',
      warningModalTitle: "Screen will lock",
      warningModalDesc: "Windows will lock this session to protect privacy; your PC will stay on. Choose Keep working to delay the lock.",
      warningCancelBtn: "Keep working",
      warningLockNowBtn: 'Lock Now',
      lockedScreenTitle: 'Workstation Locked',
      lockedScreenWindowsDesc: 'Windows locked to protect shift privacy.',
      lockedScreenSessionDesc: 'Session locked to protect shift privacy.',
      unlockBtn: 'Unlock Session',
    },
    overview: {
      downloadsWatching: "Downloads monitoring is active",
      foldersWatching: "Enabled folders are being monitored",
      recentTitle: "Recent events",
      recentEmpty: "A new file will appear here after it settles in a watched folder.",
      openFilesBtn: "Open review",
      scanBtn: 'Scan Now',
      howTitle: 'How ZamuVault helps',
      howWatchTitle: 'Watch files',
      howWatch: 'New files in Downloads or a folder you enable appear after they finish changing.',
      howLockTitle: 'Lock if idle',
      howLock: 'Turn on auto-lock so Windows locks the screen after the idle time you set.',
      howEndTitle: 'End the shift',
      howEnd: 'Keep the work you need, review leftover files, then end the shift before the next person uses this PC.',
      statusReady: 'Ready to hand over',
      statusWaitingOne: '1 item waiting',
      statusWaitingMany: '{n} items waiting',
      statusStandby: 'No shift running',
      statusStandbySub: 'Monitoring is paused',
      readinessLabel: 'Handover readiness',
      startedAt: 'Started {time}',
      handoverTitle: 'Before you hand over',
      handoverDesc: 'Review what this shift added, then end it so the next person starts on a clean computer.',
      startTitle: 'Start a new shift',
      startDesc: 'Once a shift starts, new files, apps and open browsers are tracked until you end it.',
      endCta: 'End shift and hand over',
      filesHint: 'Downloads and enabled folders',
      appsHint: 'Installed during this shift',
      browsersHintOpen: 'Close before you leave',
      browsersHintClosed: 'Chrome and Edge are closed',
      nothingWaiting: 'Nothing waiting',
      reviewAction: 'Review',
      chipNoFolders: 'No folder is being watched',
      chipLockAfter: 'Locks after {n} min idle',
      chipLockOff: 'Auto-lock is off',
      chipStandby: 'Monitoring is paused',
      lockCardTitle: 'Auto-lock',
      lastLockLabel: 'Last locked',
      lockReasonManual: 'manually',
      lockReasonIdle: 'after idle time',
      privacyNote: 'Only the names, sizes and locations of new files are seen. Passwords, cookies and browser history are never read.',
    },
    settings: {
      chooseFolder: "Choose folder",
      aboutTitle: "About ZamuVault",
      versionLabel: "Version",
      title: 'Settings',
      themeTitle: "Appearance and language",
      themeSystem: 'System',
      themeLight: 'Light (Day)',
      themeDark: 'Dark (Night)',
      startupTitle: "Startup and background",
      runAtStartupLabel: 'Launch Automatically at Windows Startup',
      storeReadyTitle: 'Microsoft Store (MSIX)',
      storeReadyDesc: 'Prepared for signed Windows 10 and 11 desktop packaging.',
      trustedTitle: 'Trusted Allowlist',
      trustedPlaceholder: 'Enter file or app name (e.g. ReportTemplate.pdf)',
      trustedAddBtn: 'Add Trusted',
      trustedEmpty: 'No trusted items added yet.',
      foldersTitle: 'Watched Folders',
      addFolderPlaceholder: 'Folder path (e.g. C:\\Users\\Name\\Downloads)',
      addFolderLabelPlaceholder: 'Label (e.g. Desktop)',
      addFolderBtn: 'Add Folder',
      folderExists: 'Ready',
      folderMissing: 'Missing',
      folderToggleOn: 'Watching',
      folderToggleOff: 'Paused',
      removeFolderBtn: 'Remove',
    },
    updates: {
      title: 'App updates',
      description: 'The ZamuVault version on this computer and new updates.',
      currentLabel: 'Installed version',
      channelLabel: 'Update source',
      channelValue: 'Microsoft Store',
      checkBtn: 'Check for updates',
      checkingBtn: 'Checking...',
      upToDateTitle: 'You have the latest version',
      upToDateDesc: 'There is no new update right now.',
      checkedAt: 'Checked {time}',
      neverChecked: 'Not checked yet',
      availableTitle: 'ZamuVault {version} is ready',
      availableTitleGeneric: 'A new update is ready',
      availableHeroTitle: 'ZamuVault has been improved',
      versionLine: 'ZamuVault {version}',
      availableDesc: 'Update now without losing settings, history or a running shift.',
      newBadge: 'New',
      updateBtn: 'Update now',
      laterBtn: 'Later',
      stepDownload: 'Downloading from Microsoft Store',
      stepInstall: 'Installing the new version',
      stepRestart: 'Reopening ZamuVault',
      downloadingTitle: 'Downloading the update...',
      installingTitle: 'Installing the update...',
      restartingTitle: 'Update complete',
      restartingDesc: 'ZamuVault is closing and reopening on the new version.',
      safeNote: 'The update comes from Microsoft Store and is signed by Microsoft.',
      shiftNote: 'If a shift is running, it is saved and continues after the update.',
      canceledMsg: 'The update was paused. You can update at any time.',
      errorTitle: 'The update did not finish',
      errorOffline: 'There is no internet connection. Connect and try again.',
      errorStore: 'Microsoft Store did not respond. Try again in a moment.',
      errorInstall: 'The update was not installed. Check power and internet, then try again.',
      retryBtn: 'Try again',
      notSupportedDesc: 'In-app updates are available in the ZamuVault downloaded from Microsoft Store.',
      iconLabel: 'A new update is available',
      iconProgress: 'Updating, {percent}%',
      pillLabel: 'Update',
      pillRestarting: 'Restarting',
      drawerTitle: 'ZamuVault update',
      whatsNewTitle: 'Welcome to ZamuVault {version}',
      whatsNewSubtitle: 'Here is what is new in this version.',
      whatsNewBtn: 'Continue',
      whatsNewLink: 'What\'s new in this version',
      autoCheckNote: 'ZamuVault checks for updates every 6 hours. Nothing installs without your permission.',
    },
    assistant: {
      title: 'ZamuVault Assistant',
      subtitle: 'Works inside this computer',
      launcherLabel: 'ZamuVault Assistant (F1)',
      launcherShort: 'Help',
      welcomeTitle: 'Hello! How can I help today?',
      welcomeDesc: 'Ask me anything about ZamuVault, in English or Kiswahili.',
      placeholder: 'Ask about ZamuVault...',
      send: 'Send',
      newChat: 'New conversation',
      typing: 'The Assistant is writing',
      relatedTitle: 'Related questions',
      tryTheseTitle: 'Try asking',
      footnote: 'Answers come from inside ZamuVault. Nothing is sent online.',
      thinkingSteps: ['Reading your question', 'Searching the ZamuVault guide', 'Preparing the answer'],
      popularTitle: 'Frequently asked',
      statusOnline: 'Ready to help',
      topics: {
        general: 'General',
        shift: 'Shifts',
        files: 'Files',
        apps: 'Apps',
        browsers: 'Browsers',
        lock: 'Auto-lock',
        pin: 'Security and PIN',
        reports: 'Reports',
        updates: 'Updates',
        startup: 'Startup',
        privacy: 'Privacy and data',
        settings: 'Settings',
      },
    },
    wizard: {
      title: 'End Shift',
      subtitle: 'Review new shift items before handing over this PC.',
      stepFiles: 'New Files',
      stepApps: 'Installed Apps',
      stepBrowsers: 'Chrome & Edge',
      keepPendingLabel: "Mark all pending files as reviewed",
      deletePendingLabel: "Move pending files to the Recycle Bin",
      skipFilesLabel: "Leave files as they are",
      trustAppsLabel: 'Mark new apps as Trusted',
      clearBrowsersLabel: 'Clear Chrome & Edge shift alerts',
      lockAfterLabel: 'Also lock Windows screen (for stepping away)',
      handoverHint: "Once locked, the screen is unlocked through Windows.",
      confirmDeleteCheck: "I confirm moving these files to the Recycle Bin.",
      executeBtn: "End shift",
      nothingPending: 'No pending items.',
    },
    history: {
      title: 'Shift history',
      empty: 'No completed shifts recorded yet.',
      keptLabel: 'Kept',
      deletedLabel: "Removed",
      appsLabel: 'Apps',
      browsersLabel: 'Browsers',
      currentTitle: 'Current shift',
      endedLabel: 'Ended',
      locksLabel: 'Locks',
    },
    report: {
      documentTitle: 'Shift report',
      generatedAt: 'Generated {time}',
      currentShift: 'Current shift',
      historyTitle: 'Past shifts',
      summaryTitle: 'Summary',
      filesTitle: 'Files in the current shift',
      appsTitle: 'Apps in the current shift',
      noFiles: 'No files were detected in this shift.',
      noApps: 'No apps were detected in this shift.',
      noShifts: 'No completed shifts recorded yet.',
      activeShift: 'Active',
      completedShift: 'Completed',
      colName: 'Name',
      colFolder: 'Folder',
      colPath: 'Path',
      colSize: 'Size',
      colStatus: 'Status',
      colDetected: 'Detected',
      colReviewed: 'Reviewed',
      colType: 'Type',
      colPublisher: 'Publisher',
      footer: 'This report was generated on this computer by ZamuVault. No data was sent online.',
      exportCsv: 'Save CSV',
      printPdf: 'Print / PDF',
      savedTo: 'Report saved: {path}',
      saveFailed: 'Unable to save the report.',
      clearHistoryButton: 'Clear history',
      clearHistoryTitle: 'Clear all shift history?',
      clearHistoryDesc: 'This cannot be undone. The {count} saved shifts will be removed; an active shift will remain untouched.',
      clearHistoryConfirm: 'Clear history',
      historyCleared: 'Shift history cleared.',
      showMoreHistory: 'Show more shifts',
    },
    onboarding: {
      title: 'Welcome to ZamuVault',
      subtitle: 'Your assistant for handing over a shared computer safely.',
      f1Title: 'Track new files',
      f1Desc: 'New files in Downloads and the folders you choose appear in Review so you can keep or remove them.',
      f2Title: 'Apps and browsers',
      f2Desc: 'New apps and accounts signed in to Chrome or Edge appear here. Passwords, cookies and history are never read.',
      f3Title: 'Auto-lock',
      f3Desc: 'After idle time a warning appears, then Windows locks the screen by itself.',
      f4Title: 'Calm handover',
      f4Desc: 'Review, clean up and end the shift in a few steps. Reports can be saved or printed.',
      privacy: 'All data stays on this computer. You can change settings at any time.',
      startBtn: 'Start using ZamuVault',
      stepLabels: ['Welcome', 'Language', 'Terms', 'Protection', 'Ready'],
      stepOf: 'Step {step} of {total}',
      nextBtn: 'Continue',
      backBtn: 'Back',
      languageTitle: 'Choose your language',
      languageDesc: 'ZamuVault uses this language on screen, in notifications and in reports. You can change it later in Settings.',
      termsTitle: 'Terms of use',
      termsDesc: 'Please read these terms before you start using ZamuVault.',
      termsSections: [
        { title: '1. License', body: 'ZamuVault is proprietary software. If you have been authorized to use it, you may install and use it for your own or your organization\u2019s internal purposes. These terms do not transfer ownership of the software to you.' },
        { title: '2. Restrictions', body: 'Except where applicable law expressly permits otherwise, you may not copy, modify, adapt, reverse engineer, publish, sublicense, sell or redistribute ZamuVault or any part of it without prior written permission from the rights holder.' },
        { title: '3. Ownership', body: 'ZamuVault and all associated intellectual property rights remain with the rights holder. All rights not expressly granted in these terms are reserved.' },
        { title: '4. Privacy', body: 'All ZamuVault data stays on this computer. ZamuVault never reads passwords, cookies or browsing history, and does not send your information to anyone. Updates come only through the Microsoft Store.' },
        { title: '5. No warranty', body: 'To the extent permitted by applicable law, ZamuVault is provided \u201cas is\u201d, without warranties or conditions of any kind. Your statutory rights, if any, are not affected.' },
        { title: '6. Acceptance', body: 'By selecting \u201cI agree\u201d and continuing, you confirm that you have read and agree to these terms and are authorized to use this software.' },
      ],
      termsAgree: 'I have read and agree to the terms of use',
      pinTitle: 'Protect settings with a PIN',
      pinDesc: 'An owner PIN stops anyone else from ending the shift, turning monitoring off, changing settings or clearing history without your permission. Optional, but recommended.',
      pinSkip: 'Skip for now',
      pinSave: 'Set PIN and continue',
      pinAlreadySet: 'An owner PIN is already set on this computer.',
      doneTitle: 'You are all set',
      doneDesc: 'ZamuVault is ready. Start a shift when you are ready to hand the computer over.',
      shortcutLabel: 'Add ZamuVault to the Desktop',
      shortcutHint: 'An icon to open it quickly. It is also in the Start menu.',
      doneLanguage: 'Language',
      doneTerms: 'Terms of use',
      doneTermsValue: 'Accepted',
      donePin: 'Owner PIN',
      donePinOn: 'Set',
      donePinOff: 'Not set (you can set it in Settings)',
    },
    pin: {
      sectionTitle: 'Owner security',
      sectionDesc: 'A PIN stops an operator from changing settings, turning monitoring off, ending the shift or clearing history without your permission.',
      stateOn: 'PIN is set',
      stateOff: 'No PIN set',
      currentLabel: 'Current PIN',
      newLabel: 'New PIN',
      confirmLabel: 'Repeat new PIN',
      setBtn: 'Set PIN',
      changeBtn: 'Change PIN',
      removeBtn: 'Remove PIN',
      hint: 'Use 4 to 8 digits.',
      savedMsg: 'Owner PIN saved.',
      removedMsg: 'Owner PIN removed.',
      promptTitle: 'Enter owner PIN',
      promptDesc: 'This action is protected by the owner PIN. Enter it to continue.',
      promptPlaceholder: 'Owner PIN',
      promptSubmit: 'Confirm',
      promptCancel: 'Cancel',
      mismatch: 'The two PINs do not match.',
      showPin: 'Show PIN',
      hidePin: 'Hide PIN',
      lockoutNote: 'After 5 wrong attempts, PIN entry is locked for 5 minutes.',
    },
    ui: {
      navGroupReview: "Shift review",
      navGroupManage: "Manage",
      descOverview: "Computer status and handover",
      descFiles: "New files from this shift",
      descApps: "New apps from this shift",
      descBrowsers: "Chrome and Edge status",
      descReports: "Current and past shifts",
      descSettings: "Appearance, folders and security",
      shiftNone: "No shift running",
      shiftStartHint: "Start a shift to begin tracking",
      themeToLight: "Switch to light theme",
      themeToDark: "Switch to dark theme",
      dataLocal: "Data stays on this computer",
      heroReadyDesc: "Review complete. The PC is ready for handover.",
      heroWaitingDesc: "Review the remaining items before ending the shift.",
      heroStarted: "Started {time}",
      holidayGreeting: "Merry Christmas and a Happy New Year",
      heroDuration: "Shift time",
      checklistTitle: "Handover checklist",
      checklistDesc: "These steps help the next person start on a clean computer.",
      checklistDone: "{done} of {total} done",
      checkFilesTitle: "Review new files",
      checkFilesOne: "1 file is waiting for a decision",
      checkFilesMany: "{n} files are waiting for a decision",
      checkFilesDone: "No file is waiting",
      checkAppsTitle: "Check new apps",
      checkAppsOne: "1 app is waiting for review",
      checkAppsMany: "{n} apps are waiting for review",
      checkAppsDone: "No new apps",
      checkBrowsersTitle: "Close browsers",
      checkBrowsersOpen: "{names} is still open",
      checkFoldersTitle: "Watch folders",
      checkLockTitle: "Turn on auto-lock",
      actionOpen: "Open",
      actionTurnOn: "Turn on",
      viewAll: "View all",
      lastShiftTitle: "Last shift",
      lockOff: "Off",
      watching: "Watching",
      clearSelection: "Clear selection",
      pathLabel: "Full path",
      noWatchedTitle: "No folder is being watched",
      inactiveTitle: "No shift running",
      allReviewedTitle: "All files are reviewed",
      moreActions: "More actions",
      unknownPublisher: "Unknown publisher",
      appsEmptyInactive: "Start a shift so newly installed apps appear here.",
      detectionTitle: "Browser detection",
      detectionDesc: "Checks whether Chrome or Edge is open, and reads profile names only.",
      profilesTitle: "Detected profiles",
      profilesCount: "{n} profiles",
      profilesCountOne: "1 profile",
      lastChecked: "Checked {time}",
      notChecked: "Not checked yet",
      completedShifts: "Completed shifts",
      filesRemovedTotal: "Files removed",
      filesKeptTotal: "Files kept",
      locksTotal: "Screen locks",
      colDate: "Ended",
      colDuration: "Duration",
      recentShiftsNote: "The 8 most recent shifts show first; up to 25 are kept on this computer.",
      appearanceDesc: "Choose how the app looks and its language.",
      languageTitle: "Language",
      foldersDesc: "New files in these folders appear in Review during a shift.",
      lockSettingsDesc: "How long the warning shows before Windows locks the screen.",
      startupDesc: "How the app starts and keeps running in the background.",
      trustedDesc: "File or app names that will not raise alerts.",
      aboutDesc: "All shift data stays on this computer.",
      systemFolder: "Windows folder",
      runAtStartupHint: "Start automatically when you sign in to Windows.",
      desktopShortcutLabel: "Desktop icon",
      desktopShortcutHint: "A ZamuVault shortcut on your Desktop. It stays after every update.",
      wizardFilesQuestion: "What should happen to the waiting files?",
      wizardLockTitle: "After ending",
      wizardCloseBrowsers: "Ask Windows to close Chrome and Edge windows",
      wizardClearBrowsers: "Clear this shift’s browser alerts",
      deleteTitle: "Remove selected files",
      deletePermanent: "Delete permanently (cannot be recovered)",
      deleteRecycleHint: "Files move to the Recycle Bin and can be restored.",
      closeLabel: "Close",
      waitingService: "Waiting for the ZamuVault service. Reconnecting.",
      retry: "Retry",
      connectionLost: "Connection interrupted. The information shown may be out of date.",
      saveAppearanceFailed: "Unable to save appearance.",
      dismiss: "Dismiss",
      addManually: "Add by typing a path",
      greetMorning: "Good morning",
      greetAfternoon: "Good afternoon",
      greetEvening: "Good evening",
      heroStatFiles: "New files",
      heroStatApps: "New apps",
      heroStatBrowsers: "Open browsers",
      heroStatWatching: "Watched folders",
      heroStatAutoLock: "Auto-lock",
      heroStatLastShift: "Last shift",
      heroPendingSuffix: "{n} waiting",
      heroNever: "None yet",
      readinessShort: "Ready",
      activityTitle: "Shift activity",
      activityDesc: "Important events since the shift started",
      activityEmpty: "Nothing new yet. New files, apps and accounts that sign in appear here.",
      activityEmptyStandby: "Start a shift to see activity on this computer.",
      viewNotifications: "All notifications",
      backupTitle: "Settings backup",
      backupDesc: "Save settings, folders, the trusted list and history to one file, or restore them from a file you saved earlier.",
      exportSettingsBtn: "Export settings",
      importSettingsBtn: "Restore settings",
      exportedMsg: "Settings saved: {path}",
      importedMsg: "Settings restored.",
      backupFailedMsg: "Unable to read or save the backup file. Make sure it is a valid ZamuVault backup.",
      importConfirmTitle: "Restore settings?",
      importConfirmDesc: "Folders, the trusted list, history and current settings will be replaced by the contents of the file. The running shift is not affected.",
      importConfirmBtn: "Restore",
    },
    errors: {
      generic: 'Unable to complete request.',
      invalidFolder: 'Provide a valid existing directory path.',
      confirmRequired: 'Confirm before removing.',
      fileNotFound: 'This file is no longer in this shift.',
      fileOutsideFolders: 'This file is outside the watched folders.',
      fileChanged: 'The file changed or moved after it was detected. Review it again before removing it.',
      fileDeleteFailed: 'The file could not be removed. It may still be open in another app.',
      appNotFound: 'This app is no longer in the list.',
      browserStillOpen: 'Browser windows are still open. Save your work and close them.',
      browserCloseFailed: 'Windows could not close the browser windows.',
      browserSessionNotFound: 'This browser profile is no longer available. Scan browsers again.',
      browserOpenFailed: 'The browser could not be opened. Make sure it is installed on this computer.',
      lockFailed: 'Windows could not lock the screen.',
      folderRefused: 'Choose a specific user folder, not a whole drive or the app folder.',
      folderNotFound: 'This folder is no longer available.',
      folderRemoveRefused: 'This folder cannot be removed.',
      trustedInvalid: 'Enter a valid file, folder or app name.',
      pinRequired: 'Enter the owner PIN to continue.',
      pinInvalid: 'The owner PIN is incorrect.',
      pinFormat: 'The PIN must be 4 to 8 digits.',
      pinLocked: 'Too many wrong attempts. For your security, wait up to 5 minutes and try again.',
      backupInvalid: 'The backup file is not valid or contains unsupported data.',
    },
  },
};
