import type { ActionErrorCode, ActivityKind, Language, SettingId } from './types';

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
    clearAll: string;
    clearOne: string;
    clearHint: string;
    whileClosedTitle: string;
    betweenShiftsTitle: string;
    filesCount: string;
    newFileTitle: string;
    newFolderTitle: string;
    newInstallerTitle: string;
    newAppTitle: string;
    appUninstalledTitle: string;
    settingChangedTitle: string;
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
    allFolders: string;
    watchingTitle: string;
    manageFolders: string;
    colLocation: string;
    colDetectedAt: string;
    colSize: string;
    colStatus: string;
    colActions: string;
    statusPending: string;
    statusKept: string;
    statusDeleted: string;
    whileClosedBadge: string;
    betweenBadge: string;
    betweenNote: string;
    watchAlso: string;
    whileClosedNote: string;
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
    uninstalledLabel: string;
    uninstalledDesc: string;
    statTotal: string;
    statSettings: string;
    statSettingsDone: string;
    statSettingsLeft: string;
    statRisk: string;
    ackBtn: string;
    ackDone: string;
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
    openNow: string;
    openProfilesLine: string;
    knownProfiles: string;
    knownProfilesOne: string;
    guestWindow: string;
    usedInShift: string;
    statusIdle: string;
    noneOpenTitle: string;
    noneOpenDesc: string;
    showIdle: string;
    hideIdle: string;
    signOutBtn: string;
    signOutTitle: string;
    accountsCount: string;
    accountsCountOne: string;
    stepWeb: string;
    stepBrowser: string;
    stepDone: string;
    webTitle: string;
    webDesc: string;
    webOpen: string;
    webNext: string;
    accountTitle: string;
    accountSteps1: string;
    accountSteps2: string;
    accountSteps3Chrome: string;
    accountSteps3Edge: string;
    accountOpen: string;
    accountNext: string;
    openAgain: string;
    back: string;
    doneTitle: string;
    doneDesc: string;
    finish: string;
    stillTitle: string;
    stillDesc: string;
    markAnyway: string;
    moreOptions: string;
    actionClearTitle: string;
    actionClearDesc: string;
    openBtn: string;
    guestTipTitle: string;
    guestTipDesc: string;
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
    warningLocking: string;
    warningHint: string;
    warningSecond: string;
    warningSeconds: string;
    warningSoundOn: string;
    warningSoundOff: string;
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
    statusAlmost: string;
    almostDesc: string;
    browsersReview: string;
    foldersCount: string;
    foldersOne: string;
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
    checkedAt: string;
    neverChecked: string;
    availableTitleGeneric: string;
    availableDesc: string;
    updateBtn: string;
    downloadingTitle: string;
    installingTitle: string;
    restartingTitle: string;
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
    whatsNewTitle: string;
    whatsNewBtn: string;
    whatsNewLink: string;
    autoCheckNote: string;
  };
  assistant: {
    title: string;
    launcherLabel: string;
    welcomeTitle: string;
    placeholder: string;
    send: string;
    more: string;
    newChat: string;
    typing: string;
  };
  wizard: {
    title: string;
    subtitle: string;
    stepFiles: string;
    stepApps: string;
    stepBrowsers: string;
    keepPendingLabel: string;
    deletePendingLabel: string;
    deletePermanentLabel: string;
    confirmPermanentCheck: string;
    skipFilesLabel: string;
    trustAppsLabel: string;
    clearBrowsersLabel: string;
    lockAfterLabel: string;
    handoverHint: string;
    confirmDeleteCheck: string;
    executeBtn: string;
    nothingPending: string;
  };
  startShift: {
    desc: string;
    question: string;
    optional: string;
    placeholder: string;
    hint: string;
    recent: string;
    holder: string;
    checkTitle: string;
    checkDesc: string;
  };
  leftAccounts: {
    blockedTitle: string;
    blockedDesc: string;
    wizardTitle: string;
    wizardDesc: string;
    signOutOne: string;
    signOutAll: string;
    keep: string;
    keepHint: string;
    keepPin: string;
    keepNoPin: string;
    shared: string;
    checking: string;
    stillChrome: string;
    stillEdge: string;
    allGone: string;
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
    lockedShort: string;
    lockedTitle: string;
    lockedDesc: string;
    unlockBtn: string;
    lockBtn: string;
    openNote: string;
  };
  records: {
    title: string;
    desc: string;
    pastDesc: string;
    empty: string;
    noneForShift: string;
    andMore: string;
    viewAll: string;
    viewBtn: string;
    backToCurrent: string;
    all: string;
    files: string;
    apps: string;
    browsers: string;
    computer: string;
    privacy: string;
    showMore: string;
    colTime: string;
    colEvent: string;
    colDetail: string;
    kinds: Record<ActivityKind, string>;
  };
  system: {
    title: string;
    desc: string;
    waiting: string;
    inactive: string;
    on: string;
    off: string;
    standard: string;
    programs: string;
    lines: string;
    levelOk: string;
    levelRisk: string;
    levelInfo: string;
    changed: string;
    reviewed: string;
    changedTo: string;
    contentChanged: string;
    added: string;
    removed: string;
    reviewBtn: string;
    openBtn: string;
    riskSummary: string;
    allGood: string;
    checkTitle: string;
    checkDone: string;
    checkReviewed: string;
    checkOne: string;
    checkMany: string;
    wizardLabel: string;
    names: Record<SettingId, string>;
    hints: Record<SettingId, string>;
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
    savePdf: string;
    print: string;
    previewTitle: string;
    previewDesc: string;
    include: string;
    partFiles: string;
    partApps: string;
    partBrowsers: string;
    partHistory: string;
    partSignatures: string;
    browsersTitle: string;
    noBrowsers: string;
    browsersOff: string;
    colAccount: string;
    reference: string;
    started: string;
    state: string;
    attention: string;
    allReviewed: string;
    closedPeriods: string;
    signaturesTitle: string;
    handedOver: string;
    received: string;
    signName: string;
    signature: string;
    signDate: string;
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
    pinAlreadySet: string;
    doneTitle: string;
    doneDesc: string;
    themeQuestion: string;
    foldersTitle: string;
    foldersDesc: string;
    foldersNone: string;
    lockTitle: string;
    lockDesc: string;
    lockOff: string;
    lockOffNote: string;
    lockAfter: string;
    recommended: string;
    pinEmptyHint: string;
    windowsTitle: string;
    windowsDesc: string;
    windowsOn: string;
    windowsOff: string;
    changeBtn: string;
    startupLabel: string;
    startupHint: string;
    shortcutLabel: string;
    shortcutHint: string;
    doneTermsValue: string;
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
      clearAll: 'Futa arifa zote',
      clearOne: 'Futa arifa hii',
      clearHint: 'Kufuta arifa hakufuti faili wala programu.',
      whileClosedTitle: 'Zilihifadhiwa ZamuVault ikiwa imezimwa',
      betweenShiftsTitle: 'Zilihifadhiwa kabla ya zamu hii',
      filesCount: 'Faili {n}',
      newFileTitle: 'Faili mpya kwenye {folder}',
      newFolderTitle: 'Folda mpya kwenye {folder}',
      newInstallerTitle: 'Kisakinishi kimehifadhiwa kwenye {folder}',
      newAppTitle: 'Programu mpya imesakinishwa',
      appUninstalledTitle: 'Programu imeondolewa kwenye Windows',
      settingChangedTitle: 'Mpangilio wa Windows umebadilika',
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
      allFolders: 'Folda zote',
      watchingTitle: 'Folda zinazofuatiliwa',
      manageFolders: 'Badilisha folda',
      colLocation: 'Mahali (Path)',
      colDetectedAt: 'Muda',
      colSize: 'Ukubwa',
      colStatus: 'Hali',
      colActions: 'Hatua',
      statusPending: 'Inasubiri',
      statusKept: "Imeachwa",
      statusDeleted: "Imeondolewa",
      whileClosedBadge: 'Wakati imezimwa',
      betweenBadge: 'Kabla ya zamu hii',
      betweenNote: 'Faili {n} zilihifadhiwa baada ya zamu iliyopita kuisha na kabla ya hii kuanza. Zimewekewa alama hapa chini.',
      watchAlso: 'Fuatilia na {names}',
      whileClosedNote: 'ZamuVault haikuwa inafanya kazi {from} – {to}. Faili {n} zilihifadhiwa wakati huo na zimewekewa alama hapa chini.',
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
      uninstalledLabel: 'Imeondolewa kwenye Windows',
      uninstalledDesc: 'Ilikuwepo zamu ilipoanza',
      statTotal: 'Programu za zamu hii',
      statSettings: 'Mipangilio iliyobadilika',
      statSettingsDone: 'yote imekaguliwa',
      statSettingsLeft: 'inasubiri: {n}',
      statRisk: 'Mipangilio isiyo salama',
      ackBtn: 'Nimeona',
      ackDone: 'Imekaguliwa',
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
      openNow: 'Wazi sasa',
      openProfilesLine: 'Wazi: {names}',
      knownProfiles: 'Wasifu {n} kwenye kompyuta hii',
      knownProfilesOne: 'Wasifu 1 kwenye kompyuta hii',
      guestWindow: 'Dirisha la mgeni au lisilo na wasifu',
      usedInShift: 'Ilifunguliwa kwenye zamu hii',
      statusIdle: 'Haijafunguliwa',
      noneOpenTitle: 'Hakuna wasifu uliofunguliwa kwenye zamu hii',
      noneOpenDesc: 'Mtu akifungua Chrome au Edge, wasifu anaoutumia utaonekana hapa.',
      showIdle: 'Onyesha wasifu {n} ambao haujafunguliwa',
      hideIdle: 'Ficha wasifu ambao haujafunguliwa',
      signOutBtn: 'Toka',
      signOutTitle: 'Toka kwenye {browser}',
      accountsCount: 'Akaunti {n}',
      accountsCountOne: 'Akaunti 1',
      stepWeb: 'Mtandaoni',
      stepBrowser: 'Kwenye kivinjari',
      stepDone: 'Uhakiki',
      webTitle: 'Toka kwenye huduma za {provider}',
      webDesc: 'Kitufe kinafungua ukurasa rasmi wa {provider} kwenye wasifu huu na kukutoa kwenye {services}. Kisha rudi hapa.',
      webOpen: 'Toka sasa',
      webNext: 'Nimetoka, endelea',
      accountTitle: 'Ondoa akaunti kwenye {browser}',
      accountSteps1: 'Bonyeza "Fungua {browser}" hapa chini.',
      accountSteps2: 'Kwenye dirisha hilo, bofya picha ya wasifu juu kulia.',
      accountSteps3Chrome: 'Chagua "Sign out". Kama haipo, chagua "Turn off sync".',
      accountSteps3Edge: 'Chagua "Manage profile settings", kisha "Sign out".',
      accountOpen: 'Fungua {browser}',
      accountNext: 'Nimemaliza, hakiki',
      openAgain: 'Fungua tena',
      back: 'Rudi',
      doneTitle: 'Umetoka',
      doneDesc: 'Hakuna akaunti inayoonekana tena kwenye wasifu huu. Kutoka kwenye tovuti nyingine kama Facebook, tumia "Chaguo zaidi".',
      finish: 'Maliza',
      stillTitle: 'Bado kuna akaunti kwenye wasifu huu',
      stillDesc: '{browser} huchukua sekunde chache kusasisha, na hapa patabadilika penyewe. Ikibaki hivi, rudia hatua ya 2.',
      markAnyway: 'Weka kama imekaguliwa',
      moreOptions: 'Chaguo zaidi',
      actionClearTitle: 'Futa data ya kuvinjari',
      actionClearDesc: 'Inakutoa kwenye tovuti zote, kama Facebook na Instagram. Bonyeza Fungua, kisha Ctrl + Shift + Delete, chagua "Cookies" na "All time", halafu futa.',
      openBtn: 'Fungua',
      guestTipTitle: 'Kidokezo kwa watumiaji wa muda',
      guestTipDesc: 'Mpe mteja dirisha la Mgeni (Chrome) au InPrivate (Edge). Akilifunga, akaunti na historia yake hufutika zenyewe.',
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
      warningModalTitle: "Skrini inakaribia kujifunga",
      warningModalDesc: "Hakuna aliyetumia kompyuta kwa muda. Kazi yako itabaki wazi, na kompyuta haitazimwa.",
      warningCancelBtn: "Endelea kutumia PC",
      warningLockNowBtn: 'Funga sasa',
      warningLocking: 'Skrini inafungwa...',
      warningSecond: 'sekunde',
      warningSeconds: 'sekunde',
      warningHint: 'Sogeza kipanya au bonyeza kitufe chochote ili kuendelea.',
      warningSoundOn: 'Sauti imewashwa',
      warningSoundOff: 'Sauti imezimwa',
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
      howWatch: 'Faili mpya kwenye Downloads, Desktop, Documents na folda nyingine zinaonekana mara zinapohifadhiwa.',
      howLockTitle: 'Funga ikiwa hakuna shughuli',
      howLock: 'Washa kufunga kiotomatiki ili Windows ifunge skrini baada ya muda ulioweka.',
      howEndTitle: 'Maliza zamu',
      howEnd: 'Hifadhi kazi unayohitaji, kagua faili, kisha maliza zamu kabla ya kumkabidhi mtu mwingine.',
      statusReady: 'Tayari kukabidhi',
      statusAlmost: 'Karibu tayari',
      almostDesc: 'Kamilisha hatua zilizobaki kwenye orodha hapa chini, kisha maliza zamu.',
      browsersReview: 'Wasifu {n} haujakaguliwa',
      foldersCount: 'Folda {n} zinafuatiliwa: {names}',
      foldersOne: '{names} inafuatiliwa',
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
      privacyNote: 'Inaona majina ya faili, programu, mipangilio ya usalama na wasifu wa vivinjari. Haisomi yaliyomo kwenye faili, manenosiri, cookies wala historia ya kivinjari.',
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
      checkedAt: 'Ilikaguliwa {time}',
      neverChecked: 'Bado haijakaguliwa',
      availableTitleGeneric: 'Sasisho jipya liko tayari',
      availableDesc: 'Sasisha sasa bila kupoteza mipangilio, historia wala zamu inayoendelea.',
      updateBtn: 'Sasisha sasa',
      downloadingTitle: 'Inapakua sasisho...',
      installingTitle: 'Inasakinisha sasisho...',
      restartingTitle: 'Sasisho limekamilika',
      shiftNote: 'Kama kuna zamu inayoendelea, itahifadhiwa na kuendelea baada ya sasisho.',
      canceledMsg: 'Sasisho limesitishwa. Unaweza kusasisha wakati wowote.',
      errorTitle: 'Sasisho halijakamilika',
      errorOffline: 'Hakuna muunganisho wa intaneti. Unganisha kisha ujaribu tena.',
      errorStore: 'Microsoft Store haikujibu kwa sasa. Jaribu tena baada ya muda mfupi.',
      errorInstall: 'Sasisho halikusakinishwa. Hakikisha chaji na intaneti, kisha ujaribu tena.',
      retryBtn: 'Jaribu tena',
      notSupportedDesc: 'Sasisho la ndani linapatikana kwenye ZamuVault iliyopakuliwa kutoka Microsoft Store.',
      iconLabel: 'Sasisho jipya liko tayari. Bofya kusasisha.',
      iconProgress: 'Inasasisha, {percent}%',
      whatsNewTitle: 'ZamuVault imesasishwa',
      whatsNewBtn: 'Endelea',
      whatsNewLink: 'Kipya katika toleo hili',
      autoCheckNote: 'ZamuVault hukagua sasisho yenyewe angalau kila saa moja. Hakuna kinachosakinishwa bila ruhusa yako.',
    },
    assistant: {
      title: 'Msaidizi',
      launcherLabel: 'Msaidizi (F1)',
      welcomeTitle: 'Habari! Nikusaidie nini?',
      placeholder: 'Andika swali lako',
      send: 'Tuma',
      more: 'Zaidi',
      newChat: 'Mazungumzo mapya',
      typing: 'Msaidizi anaandika',
    },
    wizard: {
      title: 'Maliza Zamu',
      subtitle: 'Kagua vitu vipya kabla ya kumkabidhi mwenzako kompyuta.',
      stepFiles: 'Faili Mpya',
      stepApps: 'Programu Mpya',
      stepBrowsers: 'Chrome & Edge',
      keepPendingLabel: "Weka faili zote kama zimekaguliwa",
      deletePendingLabel: "Hamisha kwenye Recycle Bin (zinaweza kurudishwa)",
      deletePermanentLabel: "Futa kabisa (haziwezi kurudishwa)",
      confirmPermanentCheck: "Nathibitisha kufuta faili hizi kabisa. Hazitarudi.",
      skipFilesLabel: "Acha faili zilivyo",
      trustAppsLabel: 'Ziweke programu mpya kwenye orodha ya vinavyoaminika',
      clearBrowsersLabel: 'Safisha arifa za vikao vya Chrome & Edge',
      lockAfterLabel: 'Funga skrini ya Windows pia (kwa kuondoka mezani)',
      handoverHint: "Skrini ikifungwa, itafunguliwa kupitia Windows.",
      confirmDeleteCheck: "Nathibitisha kuhamisha faili hizi kwenye Recycle Bin.",
      executeBtn: "Maliza zamu",
      nothingPending: 'Hakuna kipengele kipya kinachosubiri.',
    },
    startShift: {
      desc: 'ZamuVault itakumbuka hali ya kompyuta ilivyo sasa, kisha itaonyesha kitakachobadilika.',
      question: 'Nani anashika zamu?',
      optional: 'Si lazima',
      placeholder: 'Jina la mshika zamu',
      hint: 'Jina linaonekana kwenye ripoti na kumbukumbu za zamu hii. Linabaki kwenye kompyuta hii.',
      recent: 'Waliotumia karibuni',
      holder: 'Mshika zamu',
      checkTitle: 'Angalia Chrome na Edge',
      checkDesc: 'Inakukumbusha akaunti ambayo haijatoka. Washa kabla ya kuingia kwenye akaunti.',
    },
    leftAccounts: {
      blockedTitle: 'Akaunti ya aliyetangulia iko wazi',
      blockedDesc: 'Itoe kwanza, kisha zamu yako ianze. Kwa faragha, hatuonyeshi ni ya nani.',
      wizardTitle: 'Akaunti ambazo hazijatoka',
      wizardDesc: 'Zitoe sasa. Zikibaki, anayefuata hataweza kuanza zamu.',
      signOutOne: 'Toa akaunti',
      signOutAll: 'Toa akaunti zote ({n})',
      keep: 'Ni ya kompyuta hii',
      keepHint: 'Akaunti ya mmiliki inabaki, na haitaulizwa tena.',
      keepPin: 'Akaunti ya mmiliki inaweza kubaki kwa PIN yake.',
      keepNoPin: 'Bila PIN ya mmiliki, mtu yeyote anaweza kuchagua "Ni ya kompyuta hii".',
      shared: 'Wasifu huu una akaunti ya kompyuta pia. Nayo itatoka, na mmiliki ataingia tena.',
      checking: 'Inasubiri akaunti itoke',
      stillChrome: 'Ikibaki: fungua Chrome, bofya picha ya wasifu juu kulia, kisha "Sign out".',
      stillEdge: 'Ikibaki: fungua Edge, bofya picha ya wasifu, "Manage profile settings", kisha "Sign out".',
      allGone: 'Hakuna akaunti iliyosahaulika',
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
      lockedShort: 'Kwa PIN',
      lockedTitle: 'Zamu zilizopita zimefungwa',
      lockedDesc: 'Zina majina ya watu na ya faili zao, kwa hiyo mmiliki pekee ndiye anayezifungua.',
      unlockBtn: 'Fungua kwa PIN',
      lockBtn: 'Funga historia',
      openNote: 'Mtu yeyote anayetumia kompyuta hii anaweza kuona zamu hizi. Weka PIN ili uone wewe tu.',
    },
    records: {
      title: 'Kumbukumbu za matumizi',
      desc: 'Kila tukio la zamu hii na saa yake.',
      pastDesc: 'Zamu iliyomalizika {time}',
      empty: 'Bado hakuna tukio lililorekodiwa.',
      noneForShift: 'Zamu hii haina kumbukumbu. Zilianza kuhifadhiwa kwenye toleo 2.0.3.',
      andMore: 'na nyingine {n}',
      viewAll: 'Ona kumbukumbu zote',
      viewBtn: 'Kumbukumbu',
      backToCurrent: 'Rudi kwenye zamu ya sasa',
      all: 'Zote',
      files: 'Faili',
      apps: 'Programu na mipangilio',
      browsers: 'Vivinjari',
      computer: 'Kompyuta',
      privacy: 'Hurekodi majina na saa tu. Hairekodi tovuti, unachoandika wala yaliyomo kwenye faili.',
      showMore: 'Onyesha zaidi',
      colTime: 'Saa',
      colEvent: 'Tukio',
      colDetail: 'Maelezo',
      kinds: {
        shiftStarted: 'Zamu imeanza',
        shiftEnded: 'Zamu imemalizika',
        vaultClosed: 'ZamuVault ilizimwa',
        vaultOpened: 'ZamuVault imewashwa tena',
        fileFound: 'Faili mpya',
        fileKept: 'Faili imeachwa',
        fileRemoved: 'Faili imeondolewa',
        appInstalled: 'Programu imesakinishwa',
        appUninstalled: 'Programu imeondolewa kwenye Windows',
        appReviewed: 'Programu imekaguliwa',
        settingChanged: 'Mpangilio wa Windows umebadilika',
        settingRestored: 'Mpangilio umerudi kama ulivyokuwa',
        settingReviewed: 'Mabadiliko yamekaguliwa',
        browserOpened: 'Kivinjari kimefunguliwa',
        browserClosed: 'Kivinjari kimefungwa',
        accountSignedIn: 'Akaunti imeingia',
        accountSignedOut: 'Akaunti imetoka',
        browserReviewed: 'Wasifu umekaguliwa',
        screenLocked: 'Skrini imefungwa',
        screenUnlocked: 'Skrini imefunguliwa',
        computerSlept: 'Kompyuta imelala',
        computerWoke: 'Kompyuta imeamka',
        folderOn: 'Folda imeanza kufuatiliwa',
        folderOff: 'Folda imeacha kufuatiliwa',
        pinFailed: 'PIN isiyo sahihi imeingizwa',
      },
    },
    system: {
      title: 'Mipangilio ya usalama ya Windows',
      desc: 'Inalinganishwa na ilivyokuwa zamu ilipoanza. ZamuVault haibadilishi chochote yenyewe.',
      waiting: 'Inasoma mipangilio ya Windows...',
      inactive: 'Anza zamu ili mipangilio ya usalama ianze kufuatiliwa.',
      on: 'Imewashwa',
      off: 'Imezimwa',
      standard: 'Ya kawaida',
      programs: 'Programu {n}',
      lines: 'Mistari {n} imeongezwa',
      levelOk: 'Sawa',
      levelRisk: 'Si salama',
      levelInfo: 'Imewekwa mahususi',
      changed: 'Imebadilika kwenye zamu hii',
      reviewed: 'Imekaguliwa',
      changedTo: 'Imebadilika: {from} → {to}',
      contentChanged: 'Maelezo yake yamebadilika',
      added: 'Imeongezwa: {names}',
      removed: 'Imeondolewa: {names}',
      reviewBtn: 'Nimeona',
      openBtn: 'Fungua Windows',
      riskSummary: 'Zisizo salama: {n}',
      allGood: 'Zote ziko sawa',
      checkTitle: 'Mipangilio ya Windows',
      checkDone: 'Haijabadilika tangu zamu ianze',
      checkReviewed: 'Mabadiliko yote yamekaguliwa',
      checkOne: 'Mpangilio 1 umebadilika',
      checkMany: 'Mipangilio {n} imebadilika',
      wizardLabel: 'Nimeona mabadiliko ya mipangilio ya Windows',
      names: {
        firewall: 'Firewall ya Windows',
        antivirus: 'Kinga ya virusi',
        tamper: 'Ulinzi wa Defender (Tamper Protection)',
        uac: 'Ruhusa kabla ya mabadiliko (UAC)',
        remoteDesktop: 'Kuingia kwa mbali (Remote Desktop)',
        startup: 'Programu zinazojiwasha',
        proxy: 'Proxy ya intaneti',
        dns: 'Seva za DNS',
        hosts: 'Faili la hosts',
        defaultBrowser: 'Kivinjari chaguo-msingi',
      },
      hints: {
        firewall: 'Huzuia miunganisho isiyotakiwa kutoka kwenye mtandao.',
        antivirus: 'Hukagua faili zinazopakuliwa na kufunguliwa.',
        tamper: 'Huzuia virusi na programu nyingine kuizima kinga ya virusi.',
        uac: 'Windows huuliza kabla programu haijabadilisha mfumo.',
        remoteDesktop: 'Ikiwashwa, mtu anaweza kuitumia kompyuta akiwa mbali.',
        startup: 'Programu zinazofunguka zenyewe Windows ikiwaka.',
        proxy: 'Hupitisha intaneti yote kwenye kompyuta nyingine.',
        dns: 'Huamua tovuti zinapatikana wapi.',
        hosts: 'Inaweza kuelekeza tovuti mahali pengine.',
        defaultBrowser: 'Hufungua viungo vya tovuti.',
      },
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
      savePdf: 'Hifadhi PDF',
      print: 'Chapisha',
      previewTitle: 'Ripoti kabla ya kuchapisha',
      previewDesc: 'Chagua sehemu unazotaka, kisha chapisha au hifadhi PDF.',
      include: 'Sehemu za kuweka',
      partFiles: 'Faili',
      partApps: 'Programu',
      partBrowsers: 'Vivinjari',
      partHistory: 'Historia ya zamu',
      partSignatures: 'Sahihi za makabidhiano',
      browsersTitle: 'Vivinjari vilivyotumika kwenye zamu hii',
      noBrowsers: 'Hakuna wasifu wa kivinjari uliofunguliwa kwenye zamu hii.',
      browsersOff: 'Ufuatiliaji wa vivinjari umezimwa.',
      colAccount: 'Akaunti',
      reference: 'Namba ya ripoti',
      started: 'Ilianza',
      state: 'Hali',
      attention: 'Vitu {n} bado vinasubiri ukaguzi kabla ya makabidhiano.',
      allReviewed: 'Kila kitu kimekaguliwa. Kompyuta iko tayari kukabidhiwa.',
      closedPeriods: 'ZamuVault haikuwa inafanya kazi: {list}',
      signaturesTitle: 'Makabidhiano',
      handedOver: 'Aliyekabidhi',
      received: 'Aliyepokea',
      signName: 'Jina',
      signature: 'Sahihi',
      signDate: 'Tarehe na saa',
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
      f1Desc: 'Faili mpya kwenye Downloads, Desktop, Documents na folda nyingine unazochagua zinaonekana ili uamue kuziacha au kuziondoa.',
      f2Title: 'Programu na usalama wa Windows',
      f2Desc: 'Programu zilizowekwa au kuondolewa, mabadiliko ya firewall na kinga ya virusi, na akaunti za Chrome au Edge. Manenosiri na historia hazisomwi kamwe.',
      f3Title: 'Kujifunga kiotomatiki',
      f3Desc: 'Baada ya muda usio na matumizi, onyo linaonekana kisha Windows inafunga skrini yenyewe.',
      f4Title: 'Kabidhi kwa utulivu',
      f4Desc: 'Kagua, safisha na funga zamu kwa hatua chache. Ripoti zinaweza kuhifadhiwa au kuchapishwa.',
      privacy: 'Data yote inabaki kwenye kompyuta hii. Unaweza kubadilisha mipangilio wakati wowote.',
      startBtn: 'Maliza na ufungue',
      stepLabels: ['Karibu', 'Lugha', 'Makubaliano', 'Folda', 'Kujifunga', 'PIN ya mmiliki', 'Windows', 'Hakiki'],
      stepOf: 'Hatua {step} kati ya {total}',
      nextBtn: 'Endelea',
      backBtn: 'Rudi',
      languageTitle: 'Chagua lugha',
      languageDesc: 'ZamuVault itatumia lugha hii kwenye skrini, arifa na ripoti. Unaweza kuibadilisha baadaye kwenye Mipangilio.',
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
      pinDesc: 'PIN ya mmiliki inazuia mtu mwingine kufunga zamu, kuzima ufuatiliaji, au kuona na kufuta historia bila ruhusa yako. Hiari, lakini inapendekezwa.',
      pinAlreadySet: 'PIN ya mmiliki tayari imewekwa kwenye kompyuta hii.',
      doneTitle: 'Hakiki majibu yako',
      doneDesc: 'Kama kuna kilichokosewa, bonyeza Badilisha. Ukimaliza, ZamuVault itafunguka.',
      themeQuestion: 'Mwonekano',
      foldersTitle: 'Folda zipi zifuatiliwe?',
      foldersDesc: 'Faili mpya kwenye folda hizi zitaonekana wakati wa zamu. Folda nyingine unaweza kuziongeza baadaye.',
      foldersNone: 'Hakuna folda iliyochaguliwa',
      lockTitle: 'Skrini ijifunge baada ya muda gani?',
      lockDesc: 'Kompyuta isipotumika kwa muda huu, onyo linaonekana kisha Windows inafunga skrini.',
      lockOff: 'Isijifunge',
      lockOffNote: 'Unaweza kuiwasha baadaye',
      lockAfter: 'Baada ya dakika {n}',
      recommended: 'Inapendekezwa',
      pinEmptyHint: 'Ukiacha wazi, ZamuVault itaendelea bila PIN.',
      windowsTitle: 'ZamuVault ifunguke vipi?',
      windowsDesc: 'Chagua unachotaka. Yote yanaweza kubadilishwa baadaye kwenye Mipangilio.',
      windowsOn: 'Inajifungua Windows ikiwaka',
      windowsOff: 'Unaifungua mwenyewe',
      changeBtn: 'Badilisha',
      startupLabel: 'Fungua ZamuVault Windows ikiwaka (inapendekezwa)',
      startupHint: 'Inaanza ikiwa imefichwa karibu na saa, ili zamu iendelee kufuatiliwa kompyuta ikiwashwa upya.',
      shortcutLabel: 'Weka ZamuVault kwenye Desktop',
      shortcutHint: 'Aikoni ya kuifungua haraka. Pia iko kwenye Start menu.',
      doneTermsValue: 'Yamekubaliwa',
      donePinOn: 'Imewekwa',
      donePinOff: 'Haijawekwa (unaweza kuiweka kwenye Mipangilio)',
    },
    pin: {
      sectionTitle: 'Usalama wa mmiliki',
      sectionDesc: 'PIN huzuia operator kubadilisha mipangilio, kuzima ufuatiliaji, kufunga zamu, au kuona na kufuta historia bila ruhusa yako.',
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
      descApps: 'Programu na mipangilio ya usalama ya Windows',
      descBrowsers: "Hali ya Chrome na Edge",
      descReports: "Zamu ya sasa na zilizopita",
      descSettings: "Folda, ulinzi na mwonekano",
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
      wizardClearBrowsers: "Ondoa arifa tu (haimtoi mtu kwenye akaunti)",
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
      accountsLeft: 'Akaunti ya aliyetangulia bado iko wazi. Itoe kwanza.',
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
      clearAll: 'Clear all',
      clearOne: 'Clear this notification',
      clearHint: 'Clearing notifications does not remove any file or app.',
      whileClosedTitle: 'Saved while ZamuVault was closed',
      betweenShiftsTitle: 'Saved before this shift',
      filesCount: '{n} files',
      newFileTitle: 'New file in {folder}',
      newFolderTitle: 'New folder in {folder}',
      newInstallerTitle: 'Installer saved in {folder}',
      newAppTitle: 'New app installed',
      appUninstalledTitle: 'App uninstalled from Windows',
      settingChangedTitle: 'A Windows setting changed',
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
      allFolders: 'All folders',
      watchingTitle: 'Watched folders',
      manageFolders: 'Change folders',
      colLocation: 'Path',
      colDetectedAt: 'Detected',
      colSize: 'Size',
      colStatus: 'Status',
      colActions: 'Action',
      statusPending: 'Pending',
      statusKept: "Left in place",
      statusDeleted: "Removed",
      whileClosedBadge: 'While closed',
      betweenBadge: 'Before this shift',
      betweenNote: '{n} file(s) were saved after the previous shift ended and before this one started. They are marked below.',
      watchAlso: 'Also watch {names}',
      whileClosedNote: 'ZamuVault was not running {from} – {to}. {n} file(s) saved in that time are marked below.',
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
      uninstalledLabel: 'Uninstalled from Windows',
      uninstalledDesc: 'It was here when the shift started',
      statTotal: 'Apps in this shift',
      statSettings: 'Changed settings',
      statSettingsDone: 'all reviewed',
      statSettingsLeft: '{n} waiting',
      statRisk: 'Settings at risk',
      ackBtn: 'Got it',
      ackDone: 'Reviewed',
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
      openNow: 'Open now',
      openProfilesLine: 'Open: {names}',
      knownProfiles: '{n} profiles on this computer',
      knownProfilesOne: '1 profile on this computer',
      guestWindow: 'Guest window, or a window without a profile',
      usedInShift: 'Opened during this shift',
      statusIdle: 'Not opened',
      noneOpenTitle: 'No profile was opened in this shift',
      noneOpenDesc: 'When someone opens Chrome or Edge, the profile they use appears here.',
      showIdle: 'Show {n} profiles that were not opened',
      hideIdle: 'Hide profiles that were not opened',
      signOutBtn: 'Sign out',
      signOutTitle: 'Sign out of {browser}',
      accountsCount: '{n} accounts',
      accountsCountOne: '1 account',
      stepWeb: 'Online',
      stepBrowser: 'In the browser',
      stepDone: 'Check',
      webTitle: 'Sign out of {provider} services',
      webDesc: 'The button opens the official {provider} page in this profile and signs you out of {services}. Then come back here.',
      webOpen: 'Sign out now',
      webNext: 'I am signed out, continue',
      accountTitle: 'Remove the account from {browser}',
      accountSteps1: 'Press "Open {browser}" below.',
      accountSteps2: 'In that window, select the profile picture at the top right.',
      accountSteps3Chrome: 'Choose "Sign out". If it is not there, choose "Turn off sync".',
      accountSteps3Edge: 'Choose "Manage profile settings", then "Sign out".',
      accountOpen: 'Open {browser}',
      accountNext: 'Done, check now',
      openAgain: 'Open again',
      back: 'Back',
      doneTitle: 'You are signed out',
      doneDesc: 'No account shows in this profile any more. To sign out of other websites such as Facebook, use "More options".',
      finish: 'Finish',
      stillTitle: 'There is still an account in this profile',
      stillDesc: '{browser} can take a few seconds to update, and this changes by itself. If it stays like this, repeat step 2.',
      markAnyway: 'Mark as reviewed',
      moreOptions: 'More options',
      actionClearTitle: 'Clear browsing data',
      actionClearDesc: 'Signs out of every website, such as Facebook and Instagram. Press Open, then Ctrl + Shift + Delete, choose "Cookies" and "All time", then clear.',
      openBtn: 'Open',
      guestTipTitle: 'Tip for short-term users',
      guestTipDesc: 'Give visitors a Guest window (Chrome) or an InPrivate window (Edge). When they close it, their sign-ins and history are removed automatically.',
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
      warningModalTitle: "The screen is about to lock",
      warningModalDesc: "Nobody has used this computer for a while. Your work stays open, and the computer stays on.",
      warningCancelBtn: "Keep working",
      warningLockNowBtn: 'Lock now',
      warningLocking: 'Locking the screen...',
      warningSecond: 'second',
      warningSeconds: 'seconds',
      warningHint: 'Move the mouse or press any key to continue.',
      warningSoundOn: 'Sound on',
      warningSoundOff: 'Sound off',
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
      howWatch: 'New files in Downloads, Desktop, Documents and other folders appear as soon as they are saved.',
      howLockTitle: 'Lock if idle',
      howLock: 'Turn on auto-lock so Windows locks the screen after the idle time you set.',
      howEndTitle: 'End the shift',
      howEnd: 'Keep the work you need, review leftover files, then end the shift before the next person uses this PC.',
      statusReady: 'Ready to hand over',
      statusAlmost: 'Almost ready',
      almostDesc: 'Finish the steps left on the checklist below, then end the shift.',
      browsersReview: '{n} profile(s) not reviewed yet',
      foldersCount: '{n} folders watched: {names}',
      foldersOne: '{names} is watched',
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
      privacyNote: 'It sees the names of files, apps, safety settings and browser profiles. File contents, passwords, cookies and browser history are never read.',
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
      checkedAt: 'Checked {time}',
      neverChecked: 'Not checked yet',
      availableTitleGeneric: 'A new update is ready',
      availableDesc: 'Update now without losing settings, history or a running shift.',
      updateBtn: 'Update now',
      downloadingTitle: 'Downloading the update...',
      installingTitle: 'Installing the update...',
      restartingTitle: 'Update complete',
      shiftNote: 'If a shift is running, it is saved and continues after the update.',
      canceledMsg: 'The update was paused. You can update at any time.',
      errorTitle: 'The update did not finish',
      errorOffline: 'There is no internet connection. Connect and try again.',
      errorStore: 'Microsoft Store did not respond. Try again in a moment.',
      errorInstall: 'The update was not installed. Check power and internet, then try again.',
      retryBtn: 'Try again',
      notSupportedDesc: 'In-app updates are available in the ZamuVault downloaded from Microsoft Store.',
      iconLabel: 'A new update is ready. Click to update.',
      iconProgress: 'Updating, {percent}%',
      whatsNewTitle: 'ZamuVault was updated',
      whatsNewBtn: 'Continue',
      whatsNewLink: 'What\'s new in this version',
      autoCheckNote: 'ZamuVault checks for updates at least once an hour. Nothing installs without your permission.',
    },
    assistant: {
      title: 'Assistant',
      launcherLabel: 'Assistant (F1)',
      welcomeTitle: 'Hello! How can I help?',
      placeholder: 'Type your question',
      send: 'Send',
      more: 'More',
      newChat: 'New conversation',
      typing: 'The Assistant is writing',
    },
    wizard: {
      title: 'End Shift',
      subtitle: 'Review new shift items before handing over this PC.',
      stepFiles: 'New Files',
      stepApps: 'Installed Apps',
      stepBrowsers: 'Chrome & Edge',
      keepPendingLabel: "Mark all pending files as reviewed",
      deletePendingLabel: "Move to the Recycle Bin (can be restored)",
      deletePermanentLabel: "Delete permanently (cannot be restored)",
      confirmPermanentCheck: "I confirm deleting these files permanently. They will not come back.",
      skipFilesLabel: "Leave files as they are",
      trustAppsLabel: 'Mark new apps as Trusted',
      clearBrowsersLabel: 'Clear Chrome & Edge shift alerts',
      lockAfterLabel: 'Also lock Windows screen (for stepping away)',
      handoverHint: "Once locked, the screen is unlocked through Windows.",
      confirmDeleteCheck: "I confirm moving these files to the Recycle Bin.",
      executeBtn: "End shift",
      nothingPending: 'No pending items.',
    },
    startShift: {
      desc: 'ZamuVault remembers how the computer is now, then shows what changes.',
      question: 'Who is taking this shift?',
      optional: 'Optional',
      placeholder: 'Name',
      hint: 'The name appears in the report and record of this shift. It stays on this computer.',
      recent: 'Recent',
      holder: 'Shift held by',
      checkTitle: 'Check Chrome and Edge',
      checkDesc: 'Reminds you of an account left signed in. Turn it on before you sign in.',
    },
    leftAccounts: {
      blockedTitle: 'An earlier account is still signed in',
      blockedDesc: 'Sign it out first, then start your shift. For privacy, we do not show whose it is.',
      wizardTitle: 'Accounts still signed in',
      wizardDesc: 'Sign them out now. If they stay, the next person cannot start a shift.',
      signOutOne: 'Sign out the account',
      signOutAll: 'Sign out all accounts ({n})',
      keep: 'Belongs to this PC',
      keepHint: 'The owner’s account stays, and is not asked about again.',
      keepPin: 'The owner’s account can stay, with the owner PIN.',
      keepNoPin: 'Without an owner PIN, anyone can choose "Belongs to this PC".',
      shared: 'This profile also has an account of this PC. It will sign out too, and the owner signs in again.',
      checking: 'Waiting for the account to sign out',
      stillChrome: 'If it stays: open Chrome, select the profile picture at the top right, then "Sign out".',
      stillEdge: 'If it stays: open Edge, select the profile picture, "Manage profile settings", then "Sign out".',
      allGone: 'No forgotten account is left',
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
      lockedShort: 'PIN needed',
      lockedTitle: 'Past shifts are locked',
      lockedDesc: 'They hold the names of people and of their files, so only the owner can open them.',
      unlockBtn: 'Open with PIN',
      lockBtn: 'Lock history',
      openNote: 'Anyone who uses this computer can see these shifts. Set a PIN to keep them for yourself.',
    },
    records: {
      title: 'Activity record',
      desc: 'Every event of this shift, with its time.',
      pastDesc: 'Shift that ended {time}',
      empty: 'Nothing has been recorded yet.',
      noneForShift: 'This shift has no record. Records started in version 2.0.3.',
      andMore: 'and {n} more',
      viewAll: 'See the full record',
      viewBtn: 'Record',
      backToCurrent: 'Back to the current shift',
      all: 'All',
      files: 'Files',
      apps: 'Apps and settings',
      browsers: 'Browsers',
      computer: 'Computer',
      privacy: 'Records names and times only. Never websites, typing or file contents.',
      showMore: 'Show more',
      colTime: 'Time',
      colEvent: 'Event',
      colDetail: 'Details',
      kinds: {
        shiftStarted: 'Shift started',
        shiftEnded: 'Shift ended',
        vaultClosed: 'ZamuVault was closed',
        vaultOpened: 'ZamuVault opened again',
        fileFound: 'New file',
        fileKept: 'File kept',
        fileRemoved: 'File removed',
        appInstalled: 'App installed',
        appUninstalled: 'App uninstalled from Windows',
        appReviewed: 'App reviewed',
        settingChanged: 'Windows setting changed',
        settingRestored: 'Setting put back',
        settingReviewed: 'Change reviewed',
        browserOpened: 'Browser opened',
        browserClosed: 'Browser closed',
        accountSignedIn: 'Account signed in',
        accountSignedOut: 'Account signed out',
        browserReviewed: 'Profile reviewed',
        screenLocked: 'Screen locked',
        screenUnlocked: 'Screen unlocked',
        computerSlept: 'Computer went to sleep',
        computerWoke: 'Computer woke up',
        folderOn: 'Folder watching turned on',
        folderOff: 'Folder watching turned off',
        pinFailed: 'Wrong PIN entered',
      },
    },
    system: {
      title: 'Windows safety settings',
      desc: 'Compared with how they were when the shift started. ZamuVault never changes them itself.',
      waiting: 'Reading the Windows settings...',
      inactive: 'Start a shift to begin watching the safety settings.',
      on: 'On',
      off: 'Off',
      standard: 'Standard',
      programs: '{n} programs',
      lines: '{n} added lines',
      levelOk: 'Good',
      levelRisk: 'At risk',
      levelInfo: 'Customised',
      changed: 'Changed in this shift',
      reviewed: 'Reviewed',
      changedTo: 'Changed: {from} → {to}',
      contentChanged: 'Its details changed',
      added: 'Added: {names}',
      removed: 'Removed: {names}',
      reviewBtn: 'Got it',
      openBtn: 'Open in Windows',
      riskSummary: 'At risk: {n}',
      allGood: 'All good',
      checkTitle: 'Windows settings',
      checkDone: 'Unchanged since the shift started',
      checkReviewed: 'All changes are reviewed',
      checkOne: '1 setting changed',
      checkMany: '{n} settings changed',
      wizardLabel: 'I have seen the changes to the Windows settings',
      names: {
        firewall: 'Windows Firewall',
        antivirus: 'Virus protection',
        tamper: 'Tamper Protection',
        uac: 'Ask before changes (UAC)',
        remoteDesktop: 'Remote Desktop',
        startup: 'Startup programs',
        proxy: 'Internet proxy',
        dns: 'DNS servers',
        hosts: 'Hosts file',
        defaultBrowser: 'Default browser',
      },
      hints: {
        firewall: 'Blocks unwanted connections from the network.',
        antivirus: 'Checks files that are downloaded and opened.',
        tamper: 'Stops viruses and other programs from turning virus protection off.',
        uac: 'Windows asks before a program changes the system.',
        remoteDesktop: 'When on, someone can use this computer from far away.',
        startup: 'Programs that open by themselves with Windows.',
        proxy: 'Sends all internet traffic through another computer.',
        dns: 'Decides where websites are found.',
        hosts: 'Can send websites to a different place.',
        defaultBrowser: 'Opens website links.',
      },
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
      savePdf: 'Save PDF',
      print: 'Print',
      previewTitle: 'Report preview',
      previewDesc: 'Choose the parts you need, then print or save a PDF.',
      include: 'Parts to include',
      partFiles: 'Files',
      partApps: 'Apps',
      partBrowsers: 'Browsers',
      partHistory: 'Past shifts',
      partSignatures: 'Handover signatures',
      browsersTitle: 'Browsers used in this shift',
      noBrowsers: 'No browser profile was opened in this shift.',
      browsersOff: 'Browser checks are off.',
      colAccount: 'Account',
      reference: 'Report no.',
      started: 'Started',
      state: 'State',
      attention: '{n} item(s) still wait for review before the handover.',
      allReviewed: 'Everything is reviewed. The computer is ready to hand over.',
      closedPeriods: 'ZamuVault was not running: {list}',
      signaturesTitle: 'Handover',
      handedOver: 'Handed over by',
      received: 'Received by',
      signName: 'Name',
      signature: 'Signature',
      signDate: 'Date and time',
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
      f1Desc: 'New files in Downloads, Desktop, Documents and other folders you choose appear, so you can keep or remove them.',
      f2Title: 'Apps and Windows safety',
      f2Desc: 'Installed and removed apps, changes to the firewall and virus protection, and Chrome or Edge accounts. Passwords and history are never read.',
      f3Title: 'Auto-lock',
      f3Desc: 'After idle time a warning appears, then Windows locks the screen by itself.',
      f4Title: 'Calm handover',
      f4Desc: 'Review, clean up and end the shift in a few steps. Reports can be saved or printed.',
      privacy: 'All data stays on this computer. You can change settings at any time.',
      startBtn: 'Finish and open',
      stepLabels: ['Welcome', 'Language', 'Terms', 'Folders', 'Auto-lock', 'Owner PIN', 'Windows', 'Review'],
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
      pinDesc: 'An owner PIN stops anyone else from ending the shift, turning monitoring off, or viewing and clearing history without your permission. Optional, but recommended.',
      pinAlreadySet: 'An owner PIN is already set on this computer.',
      doneTitle: 'Check your answers',
      doneDesc: 'Press Change to correct any of them. ZamuVault opens when you finish.',
      themeQuestion: 'Appearance',
      foldersTitle: 'Which folders should be watched?',
      foldersDesc: 'New files in these folders appear during a shift. You can add other folders later.',
      foldersNone: 'No folder chosen',
      lockTitle: 'When should the screen lock itself?',
      lockDesc: 'When the computer is not used for this long, a warning appears and then Windows locks the screen.',
      lockOff: 'Do not lock',
      lockOffNote: 'You can turn it on later',
      lockAfter: 'After {n} minutes',
      recommended: 'Recommended',
      pinEmptyHint: 'Leave it empty to continue without a PIN.',
      windowsTitle: 'How should ZamuVault open?',
      windowsDesc: 'Choose what you want. Everything can be changed later in Settings.',
      windowsOn: 'Opens when Windows starts',
      windowsOff: 'You open it yourself',
      changeBtn: 'Change',
      startupLabel: 'Open ZamuVault when Windows starts (recommended)',
      startupHint: 'It starts hidden next to the clock, so a shift is still watched after a restart.',
      shortcutLabel: 'Add ZamuVault to the Desktop',
      shortcutHint: 'An icon to open it quickly. It is also in the Start menu.',
      doneTermsValue: 'Accepted',
      donePinOn: 'Set',
      donePinOff: 'Not set (you can set it in Settings)',
    },
    pin: {
      sectionTitle: 'Owner security',
      sectionDesc: 'A PIN stops an operator from changing settings, turning monitoring off, ending the shift, or viewing and clearing history without your permission.',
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
      descApps: 'Programs and Windows safety settings',
      descBrowsers: "Chrome and Edge status",
      descReports: "Current and past shifts",
      descSettings: "Folders, security and appearance",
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
      wizardClearBrowsers: "Clear alerts only (signs nobody out)",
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
      accountsLeft: 'An earlier account is still signed in. Sign it out first.',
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
