export type AppLanguage = 'id' | 'en';
export type LanguagePreference = 'auto' | 'id' | 'en';

export interface Translations {
  // Common / Brand
  appName: string;
  appSubtitle: string;
  appTagline: string;
  loadingConnection: string;
  close: string;
  cancel: string;
  save: string;
  saving: string;
  savingProfile: string;
  delete: string;
  reply: string;
  search: string;
  searching: string;
  online: string;
  offline: string;
  connecting: string;
  yesterday: string;
  justNow: string;
  minutesAgo: string;
  hoursAgo: string;
  processing: string;
  copied: string;
  ssmUserFallback: string;

  // Error boundary
  errConnectionTitle: string;
  errFirestorePermission: string;
  errGenericApp: string;
  errReloadApp: string;

  // AuthScreen
  authFirebaseBannerTitle: string;
  authFirebaseBannerBodyPrefix: string;
  authFirebaseBannerBodyMid: string;
  authFirebaseBannerBodySuffix: string;
  authFeaturePinTitle: string;
  authFeaturePinDesc: string;
  authFeatureQrTitle: string;
  authFeatureQrDesc: string;
  authFeaturePrivacyTitle: string;
  authFeaturePrivacyDesc: string;
  authHeroDesc: string;
  authFooterTag: string;
  authModeAria: string;
  authTabLogin: string;
  authTabRegister: string;
  authDisplayNameLabel: string;
  authDisplayNamePlaceholder: string;
  authEmailLabel: string;
  authEmailPlaceholder: string;
  authPasswordLabel: string;
  authPasswordHint: string;
  authPasswordPlaceholder: string;
  authPasswordRecoveryHintLabel: string;
  authPasswordRecoveryHintPlaceholder: string;
  authPasswordRecoveryHintHelper: string;
  authShowHintsBtn: string;
  authHideHintsBtn: string;
  authShowHintsLoading: string;
  authShowHintsResultTitle: string;
  authShowHintsNeedEmail: string;
  authShowHintsNotFound: string;
  authShowHintsError: string;
  authShowPassword: string;
  authHidePassword: string;
  authSubmitLogin: string;
  authSubmitRegister: string;
  authErrPlaceholderConfig: string;
  authErrEmailRequired: string;
  authErrPasswordMin: string;
  authErrDisplayNameRequired: string;
  authErrOperationNotAllowed: string;
  authErrEmailInUse: string;
  authErrInvalidEmail: string;
  authErrWeakPassword: string;
  authErrInvalidCredential: string;
  authErrTooManyRequests: string;
  authErrGeneric: string;

  // Sidebar & Stories strip
  openMyProfile: string;
  myPinAndQr: string;
  addContactOrScanQr: string;
  logout: string;
  searchChatsPlaceholder: string;
  clearSearch: string;
  noChatsFound: string;
  noChatsYet: string;
  tryOtherKeyword: string;
  addFriendHint: string;
  storiesTitle: string;
  addStoryLabel: string;
  myStoryLabel: string;
  blockedBadge: string;

  // Story Creator & Viewer
  storyCreateTitle: string;
  storyPlaceholder: string;
  storyPickColor: string;
  storyShareBtn: string;
  storySharingBtn: string;
  storyEmptyErr: string;
  storyCreateErr: string;
  storyDeleteConfirm: string;
  storyDeleteLabel: string;
  storyPrevLabel: string;
  storyNextLabel: string;

  // Profile Drawer & Settings
  profileTitle: string;
  profileAndPin: string;
  closeProfile: string;
  closeDrawer: string;
  defaultAbout: string;
  changeProfilePhoto: string;
  changePhoto: string;
  photoHint: string;
  chooseImageFile: string;
  photoUpdating: string;
  photoUpdated: string;
  photoUpdatedSuccess: string;
  photoUpdateErr: string;
  photoUploadFailed: string;
  pinQrCardTitle: string;
  myPinLabel: string;
  pin10CharLabel: string;
  copyPin: string;
  copiedPin: string;
  qrShareHint: string;
  displayNameLabel: string;
  aboutLabel: string;
  aboutStatusLabel: string;
  displayNameRequired: string;
  profileSaved: string;
  profileUpdatedSuccess: string;
  profileSaveErr: string;
  profileUpdateFailed: string;
  saveChanges: string;
  languageSectionTitle: string;
  languageSectionDesc: string;
  languageLabel: string;
  languageAutoOption: string;
  languageIdOption: string;
  languageEnOption: string;
  indonesian: string;
  english: string;
  blockedUsersTitle: string;
  blockedUsersEmpty: string;
  noBlockedUsers: string;
  unblockBtn: string;
  unblock: string;
  unblockingBtn: string;
  userUnblocked: string;
  unblockFailed: string;
  privacySettingsTitle: string;
  hideFromRadarTitle: string;
  hideFromRadarActiveDesc: string;
  hideFromRadarInactiveDesc: string;
  hiddenBtn: string;
  hideBtn: string;
  radarHiddenSuccess: string;
  radarVisibleSuccess: string;
  errGpsUnsupported: string;
  errGpsPermission: string;
  errGpsRetrieve: string;
  errRadarUpdate: string;
  privateEmailTitle: string;
  privateEmailNote: string;
  pushStatusTitle: string;
  pushNotifTitle: string;
  pushStatusActive: string;
  pushStatusWebActive: string;
  pushStatusAppMintActive: string;
  pushStatusRegistering: string;
  pushStatusError: string;
  pushStatusFailed: string;
  pushStatusIdle: string;
  pushStatusRetryBtn: string;
  retryPushBtn: string;
  pushStatusTokenLabel: string;
  pushDebugTitle: string;
  pushDebugBridgeLabel: string;
  pushDebugKeysLabel: string;
  pushDebugRegisteredLabel: string;
  pushDebugTopicLabel: string;
  pushDebugFirestoreLabel: string;
  pushDebugUserObject: string;
  pushDebugYes: string;
  pushDebugNo: string;
  pushDebugSaved: string;
  pushDebugEmpty: string;
  testNativeNotifBtn: string;
  dangerZoneTitle: string;
  deleteAccountBtn: string;
  deleteAccountPermanent: string;
  deleteAccountDesc: string;
  deleteModalTitle: string;
  deleteAccountTitle: string;
  deleteModalWarning: string;
  deleteAccountWarning: string;
  deleteModalPasswordLabel: string;
  currentPasswordLabel: string;
  deleteModalPasswordPlaceholder: string;
  enterPasswordPlaceholder: string;
  deleteModalConfirmBtn: string;
  confirmDeleteAccount: string;
  deleteModalDeleting: string;
  deletingAccount: string;
  deleteModalPasswordRequired: string;
  enterPasswordConfirm: string;
  deleteModalWrongPassword: string;
  wrongPasswordError: string;
  recentLoginRequired: string;
  deleteModalFailed: string;
  deleteAccountFailed: string;

  // Game Arena & My Pet
  gameArenaTitle: string;
  tabTicTacToe: string;
  tabSnakesLadders: string;
  tabMemory: string;
  lobbyTitle: string;
  botEasy: string;
  botHard: string;
  playVsBot: string;
  playSolo: string;
  playSoloSnakes: string;
  playMemoryLevel: string;
  incomingGameInvites: string;
  accept: string;
  decline: string;
  rematch: string;
  exit: string;
  backToLobby: string;
  youWin: string;
  botWin: string;
  draw: string;
  yourTurn: string;
  waitingOpponent: string;
  diceRoll: string;
  rolling: string;
  memoryScore: string;
  memoryWrong: string;
  memoryPairs: string;
  memoryGameOver: string;
  memoryLevelWon: string;
  memoryAllCleared: string;
  myPetTitle: string;
  tabCare: string;
  tabTrain: string;
  tabBattle: string;
  tabFriends: string;
  feed: string;
  play: string;
  shop: string;
  customize: string;
  expedition: string;
  missions: string;
  hungerLabel: string;
  happinessLabel: string;
  levelLabel: string;
  coinsLabel: string;
  expLabel: string;
  visitFriend: string;
  alreadyVisited: string;
  noFriendPet: string;
  wildMonster: string;
  standardAttack: string;
  defendHeal: string;
  runnerGameTitle: string;
  timingGameTitle: string;
  petCareTab: string;
  petTrainTab: string;
  petBattleTab: string;
  petFriendsTab: string;
  feedPetBtn: string;
  playPetBtn: string;
  shopTitle: string;
  customizeTitle: string;
  expeditionTitle: string;
  dailyMissionsTitle: string;
  wildMonsterArena: string;
  inviteFriendBattle: string;
  petCareHeaderDesc: string;
  petExpeditionDesc: string;
  petStartExpedition: string;
  petClaimExpedition: string;
  petExpeditionRunning: string;
  petExpeditionReady: string;
  petTrainHeaderTitle: string;
  petTrainHeaderDesc: string;
  runnerGameDesc: string;
  runnerPlayBtn: string;
  timingGameDesc: string;
  timingPlayBtn: string;
  dailyMissionsHeader: string;
  claimBtn: string;
  claimedBtn: string;
  bonusMissionTitle: string;
  petBattleHeaderTitle: string;
  petBattleHeaderDesc: string;
  wildMonsterDesc: string;
  wildMonsterBtn: string;
  friendBattleInvites: string;
  visitFriendsHeaderTitle: string;
  visitFriendsHeaderDesc: string;
  noFriendsYetPet: string;
  shopModalTitle: string;
  buyAndEquip: string;
  equipped: string;
  owned: string;
  customizeModalTitle: string;
  petNameLabel: string;
  petSpeciesLabel: string;
  runnerBack: string;
  runnerSurviving: string;
  runnerFinished: string;
  runnerWonTitle: string;
  runnerWonDesc: string;
  runnerCrashedTitle: string;
  runnerRetry: string;
  runnerJumpBtn: string;
  runnerBackToMission: string;
  timingBack: string;
  timingAttempt: string;
  timingInstruction: string;
  timingSuccessMsg: string;
  timingFailedMsg: string;
  timingHit: string;
  timingMiss: string;
  timingActive: string;
  timingReady: string;
  timingFocusBtn: string;
  timingRetry: string;
  timingBackToMission: string;

  // Add Contact Modal
  closeModal: string;
  tabInputPin: string;
  tabScanQr: string;
  enterFriendPinLabel: string;
  yourPinLabel: string;
  openCameraProgress: string;
  pointCameraHint: string;
  chooseQrImage: string;
  startChatBtn: string;
  openingChatBtn: string;
  errInvalidPinFormat: string;
  errOwnPin: string;
  errPinNotFound: string;
  errAddSelf: string;
  errSearchUserFailed: string;
  errCameraPermission: string;
  errCameraNotFound: string;
  errCameraGeneric: string;
  errQrInvalidPin: string;
  errQrNotReadable: string;
  errStartChatFailed: string;

  // Chat Window & Message Bubble
  welcomeTitle: string;
  welcomeDesc: string;
  yourSsmPin: string;
  backToChats: string;
  lastSeenTodayAt: string;
  lastSeenDateAt: string;
  chatConnectedTitle: string;
  chatConnectedDesc: string;
  closeAlert: string;
  replyingTo: string;
  cancelReply: string;
  sendPhotoTitle: string;
  shareLocationTitle: string;
  typeMessagePlaceholder: string;
  sendMessageAria: string;
  closePhotoPreview: string;
  photoFullAlt: string;
  moreOptionsAria: string;
  blockUserBtn: string;
  unblockUserBtn: string;
  blockedBannerText: string;
  blockedNotifBlocked: string;
  errSendFailed: string;
  errPhotoFailed: string;
  errGeoUnsupported: string;
  errShareLocationFailed: string;
  errLocationPermissionDenied: string;
  errLocationUnavailable: string;
  errDeleteMessageFailed: string;
  errBlockActionFailed: string;
  msgOptionsAria: string;
  msgDeletedText: string;
  msgSharedLocation: string;
  msgOpenMaps: string;
  msgPhotoAlt: string;
  msgReadStatus: string;
  msgSentStatus: string;
  notifNewMessageTitle: string;
  notifNewMessageBody: string;

  // Sidebar, ChatWindow, AddContact, ProfileDrawer extras, App banners
  youLabel: string;
  chatBtn: string;
  openingBtn: string;
  openGameArenaAria: string;
  openGameArenaTitle: string;
  pendingGameInvitesAria: string;
  pendingPetInvitesAria: string;
  petNeedsAttentionAria: string;
  myPetLabel: string;
  myPetWithName: string;
  nearbyUsersAria: string;
  nearbyUsersTitle: string;
  searchFriendsPlaceholder: string;
  tabChatsCount: string;
  tabFriendsCount: string;
  contactFallbackName: string;
  friendRequestsTitle: string;
  acceptFriendRequestAria: string;
  declineFriendRequestAria: string;
  friendsListCount: string;
  noFriendsFoundTitle: string;
  noFriendsSavedTitle: string;
  tryOtherNameOrPin: string;
  addFriendViaMenuHint: string;
  removeFriendAria: string;
  removeFromFriends: string;
  deleteChatTitle: string;
  deleteChatConfirmDesc: string;
  deleting: string;
  viewMyPinQr: string;
  photoLabel: string;
  alreadyFriends: string;
  acceptFriendRequestBtn: string;
  friendRequestPending: string;
  sendingRequest: string;
  addFriendBtn: string;
  errAcceptFriendFailed: string;
  errSendFriendFailed: string;
  pinLocationHintPrefix: string;
  pinLocationHintBold: string;
  errReadImageFile: string;
  errInvalidImageFormat: string;
  errCanvasUnsupported: string;
  inviteBannerPetBattle: string;
  inviteBannerSnakes: string;
  inviteBannerTicTacToe: string;
  inviteBannerMiniChess: string;
  gameMiniChessSubTitle: string;
  gameMiniChessCardSub: string;

  // Nearby Users Modal
  nearbyTitle: string;
  nearbySubtitle: string;
  nearbyLocationHidden: string;
  nearbyRadarActiveCoords: string;
  nearbyDetectingGps: string;
  nearbyHideTitle: string;
  nearbyShowTitle: string;
  nearbyShowBtn: string;
  nearbyScanBtn: string;
  nearbyScanning: string;
  nearbyFetchingGps: string;
  nearbyEmptyTitle: string;
  nearbyEmptyDesc: string;
  nearbyPinHidden: string;
  nearbyAlreadyFriendsTitle: string;
  nearbyRequestSentTitle: string;
  nearbyAddFriendTitle: string;
  nearbyChatReqSentTitle: string;
  nearbyPending: string;
  nearbyOpenChatTitle: string;
  nearbyAcceptChatTitle: string;
  nearbySendChatReqTitle: string;
  nearbyAcceptChatBtn: string;
  nearbyReqChatBtn: string;
  nearbyChatReqModalTitle: string;
  nearbyChatReqModalDescPrefix: string;
  nearbyChatReqModalDescSuffix: string;
  nearbyChatReqPlaceholder: string;
  nearbySendRequestBtn: string;
  nearbyDefaultGreeting: string;
  nearbyErrLoadFailed: string;
  nearbyErrHideFailed: string;
  nearbyErrAcceptChat: string;
  nearbyErrChatAlreadySent: string;
  nearbyErrSendChat: string;
  nearbyErrFriendReq: string;

  // Game Hub & Snakes and Ladders extras
  gameSoundOnTitle: string;
  gameSoundOffTitle: string;
  gameSoundMuteAria: string;
  gameSoundUnmuteAria: string;
  gameArenaCloseAria: string;
  gameArenaHeaderTemplate: string;
  gameSoloModeTemplate: string;
  gameSnakesSoloTitle: string;
  gameCoinRewardToast: string;
  gameErrSendInvite: string;
  gameErrCancelInvite: string;
  gameErrAcceptInvite: string;
  gameErrDeclineInvite: string;
  gameErrSendMove: string;
  gameErrRematch: string;
  gameErrExitArena: string;
  gameOpponentLeft: string;
  gameOpponentWon: string;
  gameYourTurnSymbol: string;
  gameOpponentTurn: string;
  gameBotTurn: string;
  gamePlayerX: string;
  gamePlayerO: string;
  gameBoardCellAria: string;
  gameBoardCellEmpty: string;
  gameScoreWin: string;
  gameScoreDraw: string;
  gameScoreLose: string;
  memoryWrongProgress: string;
  memoryPairsProgress: string;
  memoryMatchHint: string;
  memoryCardOpenAria: string;
  memoryCardClosedAria: string;
  memoryRetryLevel: string;
  memoryNextLevel: string;
  memoryRestartLevel1: string;
  gameIncomingInvitesCount: string;
  gameSnakesSubTitle: string;
  gameTttSubTitle: string;
  gameWaitingInvite: string;
  gameCancelInviteBtn: string;
  gameSec1Title: string;
  gameSnakesVsBotTitle: string;
  gameSnakesVsBotDesc: string;
  gamePlaySnakesVsBotBtn: string;
  gameSec2Title: string;
  gameVsBotSoloTitle: string;
  gameVsBotSoloDesc: string;
  gameDiffEasy: string;
  gameDiffHard: string;
  gameStartPlayBtn: string;
  gameMultiSectionTitle: string;
  gameMultiSectionDesc: string;
  gameModeSnakesChip: string;
  gameModeTttChip: string;
  gameNoOnlineFriends: string;
  gameWaitingStatus: string;
  gameInvitingStatus: string;
  gameInvitePlayBtn: string;
  gameSec3Title: string;
  gameMemoryCardTitle: string;
  gameMemoryCardDesc: string;
  gameStartMemoryBtn: string;
  gameChooseHint: string;
  gameBackAllGames: string;
  gameTileSoloOnline: string;
  gameTileSoloLevels: string;
  gameInviteThisGameDesc: string;
  gameSelectLevelLabel: string;
  gameLevelOptionDetail: string;
  gameMemoryTileSub: string;
  gameMemoryDailyQuota: string;
  gameMemoryDailyLimitReached: string;
  gameMemoryDailyLimitError: string;
  gameMemoryLevelLockedError: string;
  gameMemoryLockedHint: string;
  gameMemoryRewardBadge: string;
  gameMemoryLevelRewardDetail: string;
  gameMemoryLevelWonReward: string;
  gameMemoryAllClearedReward: string;
  slDiceAriaVal: string;
  slDiceAriaReady: string;
  slCellLabel: string;
  slStartHint: string;
  slSoloPassLog: string;
  slMultiPassLog: string;
  slMultiStartHint: string;
  slMultiYouWon: string;
  slYourTurnRoll: string;
  slWaitingRoll: string;
  slRollingDice: string;
  slBotMoving: string;
  slYouPos: string;
  slBotPos: string;
  slSoloWon: string;
  slSoloBotWon: string;
  slYourTurnP1: string;
  slBotTurnBanner: string;
  slRolledDice: string;
  slBouncedTo: string;
  slClimbedLadder: string;
  slBittenSnake: string;
  slBumpedOther: string;
  slSteppingStatus: string;
  slDailyBotQuota: string;
  slDailyBotLimitReached: string;
  slDailyBotLimitError: string;
  slBotRematchCount: string;
  gameSnakesTileSub: string;
  slInsufficientCoinsError: string;
  slInsufficientCoinsBtn: string;
  slPlayBotWithFeeBtn: string;
  slRematchWithFeeBtn: string;
  slTreasureFoundLog: string;
  slBombHitLog: string;
  slTreasureFxTitle: string;
  slBombFxTitle: string;
  slCoinDeltaNegToast: string;
  slHiddenProgressLabel: string;

  // My Pet & Battle Arena extras
  petCoinsDisplay: string;
  petSoundMuteAria: string;
  petSoundUnmuteAria: string;
  petCloseAria: string;
  petNavAria: string;
  petIncomingBanner: string;
  petViewBtn: string;
  petExpeditionBadge: string;
  petSwitchHabitatAria: string;
  petSwitchHabitatTitle: string;
  petSadBubble: string;
  petHungryFullBubble: string;
  petFedBubble: string;
  petHappyFullBubble: string;
  petPlayedBubble: string;
  petStatHunger: string;
  petStatHappiness: string;
  petFeedTitleFull: string;
  petFeedTitleGain: string;
  petFeedBtnFull: string;
  petFeedBtnAction: string;
  petPlayTitleFull: string;
  petPlayTitleGain: string;
  petPlayBtnFull: string;
  petPlayBtnAction: string;
  petExpTitle: string;
  petExpSchedule: string;
  petExpUsedToday: string;
  petExpClaimBtn: string;
  petExpRunningLabel: string;
  petExpOpensMorning: string;
  petExpQuotaFull: string;
  petExpSessionDoneMorning: string;
  petExpSessionDoneAfternoon: string;
  petExpStartBtn: string;
  petExpStartedBubble: string;
  petExpReturnedBubble: string;
  petExpClaimToast: string;
  petExpClaimLevelUpToast: string;
  petShopBtn: string;
  petCustomizeBtn: string;
  petCritBuffActive: string;
  petNextBattleLabel: string;
  petTrainHeader: string;
  petRunnerCardTitle: string;
  petRunnerCardDescPrefix: string;
  petRunnerCardReward: string;
  petRunnerQuotaFull: string;
  petRunnerStartBtn: string;
  petTimingCardTitle: string;
  petTimingCardDescPrefix: string;
  petTimingCardReward: string;
  petTimingQuotaFull: string;
  petTimingStartBtn: string;
  petCooldownLabel: string;
  petMissionsSectionTitle: string;
  petMissionsResetHint: string;
  petMissionRewardLine: string;
  petMissionProgressBtn: string;
  petMissionClaimIconBtn: string;
  petBonusClaimedBtn: string;
  petBonusClaimBtn: string;
  petRunnerDoneToast: string;
  petRunnerLevelUpToast: string;
  petTimingDoneToast: string;
  petTimingLevelUpToast: string;
  petMissionClaimedToast: string;
  petMissionClaimedLevelUpToast: string;
  petBonusClaimedToast: string;
  petBonusClaimedLevelUpToast: string;
  petBattleHubTitle: string;
  petDailyMonsterCounter: string;
  petIncomingDuelCount: string;
  petIncomingDuelFrom: string;
  petIncomingDuelReward: string;
  petOutgoingDuelWaiting: string;
  petWildMonsterCardTitle: string;
  petFitBonusBadge: string;
  petWildMonsterRulePrefix: string;
  petWildMonsterRuleReward: string;
  petWildMonsterRuleLimit: string;
  petWildMonsterRemainingBtn: string;
  petWildMonsterEmptyBtn: string;
  petWildMonsterQuotaErr: string;
  petInviteFriendTitle: string;
  petInviteFriendDescPrefix: string;
  petInviteFriendDescReward: string;
  petNoOnlineFriends: string;
  petInviteDuelBtn: string;
  petBattleRewardToast: string;
  petBattleRewardLevelUpToast: string;
  petMonsterAppeared: string;
  petDuelStarted: string;
  petWildMonsterOwner: string;
  petRematchCount: string;
  petRematchQuotaEmpty: string;
  petErrSendDuel: string;
  petErrCancelDuel: string;
  petErrAcceptDuel: string;
  petErrDeclineDuel: string;
  petErrSendBattleAction: string;
  petErrRematchDuel: string;
  petErrExitDuel: string;
  petFriendsRefreshAria: string;
  petFriendsPetHint: string;
  petHeartBubble: string;
  petGreetToast: string;
  petGreetLevelUpToast: string;
  petGreetBanner: string;
  petNoFriendsDesc: string;
  petVisitActionBtn: string;
  petVisitingBtn: string;
  petNoPetBtn: string;
  petNoPetToast: string;
  petShopCloseAria: string;
  petShopWearing: string;
  petShopNotWearing: string;
  petShopPreviewHint: string;
  petShopPrice: string;
  petShopUnequipBtn: string;
  petShopEquipBtn: string;
  petShopBuyBtn: string;
  petShopNotEnoughCoins: string;
  petShopUnequippedBubble: string;
  petShopEquippedBubble: string;
  petShopBoughtBubble: string;
  petShopBoughtToast: string;
  petCustomizeHeader: string;
  petCustomizeCloseAria: string;
  petCustomizeNameLabel: string;
  petCustomizeNamePlaceholder: string;
  petCustomizeSpeciesLabel: string;
  petCustomizeSavedBubble: string;
  petBattleDefendingTitle: string;
  petBattleDefendingAria: string;
  petBattleOpponentLeft: string;
  petBattlePetWonStatus: string;
  petBattlePetAheadStatus: string;
  petBattleEnemyPreparing: string;
  petBattleYourPetTurn: string;
  petBattleWaitingOpponent: string;
  petBattleDefaultLog: string;
  petBattleOpponentExitedBanner: string;
  petBattleWonBanner: string;
  petBattleLostBanner: string;
  petBattleSpecialCooldown: string;
  runnerStageAria: string;

  // Daily Boss Raid
  bossRaidCardTitle: string;
  bossRaidScheduleLabel: string;
  bossRaidLiveBadge: string;
  bossRaidClearedBadge: string;
  bossRaidClosedBadge: string;
  bossRaidSlotsLabel: string;
  bossRaidOpenArenaBtn: string;
  bossRaidViewLeaderboardBtn: string;
  bossRaidClaimReadyBtn: string;
  bossRaidArenaTitle: string;
  bossRaidBackBtn: string;
  bossRaidLevelTag: string;
  bossRaidMaxLevelCleared: string;
  bossRaidHpScaleHint: string;
  bossRaidOpensIn: string;
  bossRaidEndsIn: string;
  bossRaidEndedNotice: string;
  bossRaidNotOpenYetNotice: string;
  bossRaidWaitingFirstHit: string;
  bossRaidMysteryBossTitle: string;
  bossRaidMysteryBossDesc: string;
  bossRaidFullNotice: string;
  bossRaidAttackBtn: string;
  bossRaidSpecialBtn: string;
  bossRaidCooldownSec: string;
  bossRaidLastHitLog: string;
  bossRaidDefeatedNextLevelToast: string;
  bossRaidClearedAllToast: string;
  bossRaidLeaderboardTitle: string;
  bossRaidLeaderboardEmpty: string;
  bossRaidDamageLabel: string;
  bossRaidAttacksCount: string;
  bossRaidRewardTierHint: string;
  bossRaidRewardPair: string;
  bossRaidClaimTitle: string;
  bossRaidClaimDesc: string;
  bossRaidClaimBtn: string;
  bossRaidClaimingBtn: string;
  bossRaidClaimedDone: string;
  bossRaidClaimToast: string;
  bossRaidClaimLevelUpToast: string;
  bossRaidErrClosed: string;
  bossRaidErrFull: string;
  bossRaidErrCleared: string;
  bossRaidErrGeneric: string;
  bossRaidErrPetKo: string;
  bossRaidPendingYesterdayNotice: string;
  bossRaidViewYesterdayBtn: string;
  bossRaidDefendBtn: string;
  bossRaidRageLabel: string;
  bossRaidMegaReadyAlert: string;
  bossRaidShieldActive: string;
  bossRaidPetKoStatus: string;
  bossRaidPetKoToast: string;
  bossRaidDeadBadge: string;
  bossRaidDefendToast: string;
  bossRaidBossAttackLogBasic: string;
  bossRaidBossAttackLogSpecial: string;
  bossRaidBossAttackLogMega: string;
  bossRaidBlockedTag: string;
  bossRaidTierBasicBadge: string;
  bossRaidTierSpecialBadge: string;
  bossRaidTierMegaBadge: string;

  // Toko Central, Egg Hatchery, Main Pet Roster & Team Battle
  petShopTabAccessories: string;
  petShopTabEggs: string;
  petShopTabMore: string;
  petShopEggCardTitle: string;
  petShopEggCardDesc: string;
  petShopEggPriceTag: string;
  petShopEggOwnedLabel: string;
  petShopEggIncubatingNote: string;
  petShopEggBuyBtn: string;
  petShopEggPoolTitle: string;
  petShopEggPoolDesc: string;
  petShopMoreTitle: string;
  petShopMoreDesc: string;
  petShopEggBoughtIncubatingToast: string;
  petShopEggBoughtBagToast: string;
  petHatcheryTitle: string;
  petHatcheryHint: string;
  petHatcheryBagCount: string;
  petHatcheryIncubatingTitle: string;
  petHatcheryRemaining: string;
  petHatcheryReadyTitle: string;
  petHatcheryReadyDesc: string;
  petHatcheryHatchBtn: string;
  petHatcheryStartIncubateBtn: string;
  petHatcheryNoEggHint: string;
  petHatchedToast: string;
  petRosterTitle: string;
  petRosterMainRuleHint: string;
  petMainBadge: string;
  petEggOriginBadge: string;
  petStarterOriginBadge: string;
  petSetMainBtn: string;
  petSwitchedMainToast: string;
  petCustomizeEggSpeciesLocked: string;
  petTeamBattleTitle: string;
  petTeamBattleLockedHint: string;
  petTeamBattleDesc: string;
  petTeamBattleSelectHint: string;
  petTeamBattleReward2: string;
  petTeamBattleReward3: string;
  petTeamBattleStartBtn: string;
  petTeamBattleQuotaCount: string;
  petTeamBattleQuotaFull: string;
  petTeamArenaTitle: string;
  petTeamRoundLabel: string;
  petTeamPlanTitle: string;
  petTeamQueueRuleTip: string;
  petTeamActiveUnitPrompt: string;
  petTeamTargetLabel: string;
  petTeamIntentAttack: string;
  petTeamIntentSpecial: string;
  petTeamIntentDefend: string;
  petTeamActionQueuedAtk: string;
  petTeamActionQueuedSpc: string;
  petTeamActionQueuedDef: string;
  petTeamExecuteBtn: string;
  petTeamExecutingBtn: string;
  petTeamUndoBtn: string;
  petTeamWonBanner: string;
  petTeamLostBanner: string;
  petTeamBackBtn: string;
  petTeamKoBadge: string;
}

const id: Translations = {
  appName: 'SSM',
  appSubtitle: 'Sapa Sapa Messenger',
  appTagline: 'Sapa Aman Pakai PIN & QR',
  loadingConnection: 'Menyiapkan koneksi aman dan PIN Anda...',
  close: 'Tutup',
  cancel: 'Batal',
  save: 'Simpan',
  saving: 'Menyimpan...',
  savingProfile: 'Menyimpan profil...',
  delete: 'Hapus',
  reply: 'Balas',
  search: 'Cari',
  searching: 'Cari...',
  online: 'Online',
  offline: 'Offline',
  connecting: 'Menghubungkan...',
  yesterday: 'Kemarin',
  justNow: 'Baru saja',
  minutesAgo: '{n}m lalu',
  hoursAgo: '{n}j lalu',
  processing: 'Memproses...',
  copied: 'Tersalin!',
  ssmUserFallback: 'Pengguna SSM',

  errConnectionTitle: 'Koneksi SSM Terganggu',
  errFirestorePermission:
    'Akses ditolak oleh aturan keamanan Firestore. Pastikan akun Anda aktif dan memiliki izin.',
  errGenericApp: 'Terjadi kesalahan pada aplikasi.',
  errReloadApp: 'Muat Ulang Aplikasi',

  authFirebaseBannerTitle: 'Panduan Konfigurasi Firebase (src/firebase.js)',
  authFirebaseBannerBodyPrefix:
    'Konfigurasi Firebase saat ini masih berupa placeholder manual. Buka berkas',
  authFirebaseBannerBodyMid: 'lalu ganti kredensial proyek Firebase Anda dan aktifkan',
  authFirebaseBannerBodySuffix: 'Authentication (Email/Password) dan Firestore Database.',
  authFeaturePinTitle: 'PIN 10 Karakter Unik',
  authFeaturePinDesc:
    'Terbentuk otomatis dan dijamin bebas duplikasi untuk identifikasi cepat.',
  authFeatureQrTitle: 'Pindai QR Instan',
  authFeatureQrDesc:
    'Tambah kontak cukup dengan mengarahkan kamera ke kartu QR teman Anda.',
  authFeaturePrivacyTitle: 'Privasi Email Terlindungi',
  authFeaturePrivacyDesc:
    'Kontak lain hanya melihat nama tampilan, info status, dan PIN SSM Anda.',
  authHeroDesc:
    'Hubungkan obrolan real-time tanpa membagikan nomor telepon pribadi. Setiap akun otomatis mendapatkan PIN 10 karakter unik dan kode QR pribadi.',
  authFooterTag: 'PIN & QR Messenger',
  authModeAria: 'Mode Autentikasi',
  authTabLogin: 'Masuk (Login)',
  authTabRegister: 'Daftar Akun Baru',
  authDisplayNameLabel: 'Nama Tampilan',
  authDisplayNamePlaceholder: 'Contoh: Raka Pratama',
  authEmailLabel: 'Email',
  authEmailPlaceholder: 'nama@email.com',
  authPasswordLabel: 'Kata Sandi',
  authPasswordHint: '(min. 6 karakter)',
  authPasswordPlaceholder: 'Minimal 6 karakter',
  authPasswordRecoveryHintLabel: 'Hints / Kata Kunci Lupa Password',
  authPasswordRecoveryHintPlaceholder: 'Contoh: Nama hewan pertama / kota lahir',
  authPasswordRecoveryHintHelper:
    'Isi petunjuk pribadi agar bisa dilihat lewat menu Show Hints jika lupa kata sandi saat login.',
  authShowHintsBtn: 'Show Hints',
  authHideHintsBtn: 'Tutup Hints',
  authShowHintsLoading: 'Mencari hints...',
  authShowHintsResultTitle: 'Hints Kata Sandi',
  authShowHintsNeedEmail: 'Masukkan alamat email Anda terlebih dahulu untuk melihat hints.',
  authShowHintsNotFound: 'Belum ada hints kata kunci yang tersimpan untuk email ini.',
  authShowHintsError: 'Gagal mengambil hints saat ini. Coba lagi.',
  authShowPassword: 'Lihat kata sandi',
  authHidePassword: 'Sembunyikan kata sandi',
  authSubmitLogin: 'Masuk ke SSM',
  authSubmitRegister: 'Daftar & Buat PIN Unik',
  authErrPlaceholderConfig:
    'Konfigurasi Firebase masih menggunakan placeholder di src/firebase.js. Lengkapi kredensial proyek Firebase Anda terlebih dahulu.',
  authErrEmailRequired: 'Masukkan alamat email Anda.',
  authErrPasswordMin: 'Kata sandi minimal 6 karakter.',
  authErrDisplayNameRequired: 'Nama tampilan wajib diisi.',
  authErrOperationNotAllowed:
    'Metode masuk Email/Kata Sandi belum diaktifkan di Firebase Console (Authentication -> Sign-in method).',
  authErrEmailInUse: 'Email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk.',
  authErrInvalidEmail: 'Format alamat email tidak valid.',
  authErrWeakPassword: 'Kata sandi minimal harus 6 karakter.',
  authErrInvalidCredential: 'Email atau kata sandi tidak sesuai. Periksa kembali data Anda.',
  authErrTooManyRequests:
    'Terlalu banyak percobaan masuk. Tunggu beberapa saat sebelum mencoba lagi.',
  authErrGeneric: 'Terjadi kesalahan saat autentikasi.',

  openMyProfile: 'Buka Profil Saya',
  myPinAndQr: 'PIN Saya & QR Code',
  addContactOrScanQr: 'Tambah Kontak / Scan QR',
  logout: 'Keluar',
  searchChatsPlaceholder: 'Cari obrolan atau PIN...',
  clearSearch: 'Bersihkan pencarian',
  noChatsFound: 'Obrolan tidak ditemukan',
  noChatsYet: 'Belum ada percakapan',
  tryOtherKeyword: 'Coba kata kunci nama atau PIN 10 karakter lain.',
  addFriendHint:
    'Tambahkan teman menggunakan PIN 10 karakter atau pindai QR Code mereka untuk mulai menyapa.',
  storiesTitle: 'Status 24 Jam',
  addStoryLabel: 'Buat Status',
  myStoryLabel: 'Status Saya',
  blockedBadge: 'Diblokir',

  storyCreateTitle: 'Buat Status Teks',
  storyPlaceholder: 'Tulis pembaruan singkat Anda...',
  storyPickColor: 'Pilih warna latar',
  storyShareBtn: 'Bagikan Status',
  storySharingBtn: 'Membagikan...',
  storyEmptyErr: 'Tulis teks status terlebih dahulu.',
  storyCreateErr: 'Gagal membagikan status. Coba lagi.',
  storyDeleteConfirm: 'Hapus status ini?',
  storyDeleteLabel: 'Hapus status',
  storyPrevLabel: 'Status sebelumnya',
  storyNextLabel: 'Status berikutnya',

  profileTitle: 'Profil & Pengaturan',
  profileAndPin: 'Profil & PIN Saya',
  closeProfile: 'Tutup Profil Saya',
  closeDrawer: 'Tutup Panel',
  defaultAbout: 'Ada di SSM!',
  changeProfilePhoto: 'Ubah foto profil',
  changePhoto: 'Ubah foto profil',
  photoHint: 'Ketuk ikon kamera untuk mengganti foto profil (otomatis dikompresi).',
  chooseImageFile: 'Pilih berkas gambar yang valid.',
  photoUpdating: 'Mengompresi & menyimpan foto...',
  photoUpdated: 'Foto profil diperbarui.',
  photoUpdatedSuccess: 'Foto profil berhasil diperbarui.',
  photoUpdateErr: 'Gagal memperbarui foto profil.',
  photoUploadFailed: 'Gagal mengunggah foto profil.',
  pinQrCardTitle: 'Kartu PIN & QR Code',
  myPinLabel: 'PIN Saya',
  pin10CharLabel: 'PIN SSM 10 Karakter',
  copyPin: 'Salin PIN',
  copiedPin: 'Tersalin!',
  qrShareHint: 'Bagikan PIN atau QR Code ini agar teman dapat menambahkan Anda.',
  displayNameLabel: 'Nama Tampilan',
  aboutLabel: 'Info / Status',
  aboutStatusLabel: 'Info / Status',
  displayNameRequired: 'Nama tampilan tidak boleh kosong.',
  profileSaved: 'Profil berhasil diperbarui.',
  profileUpdatedSuccess: 'Profil berhasil diperbarui.',
  profileSaveErr: 'Gagal menyimpan profil.',
  profileUpdateFailed: 'Gagal memperbarui profil.',
  saveChanges: 'Simpan Perubahan',
  languageSectionTitle: 'Bahasa Aplikasi',
  languageSectionDesc: 'Pilih bahasa antarmuka atau ikuti pengaturan perangkat Anda.',
  languageLabel: 'Bahasa Antarmuka',
  languageAutoOption: 'Ikuti Bahasa Perangkat (Otomatis)',
  languageIdOption: 'Bahasa Indonesia',
  languageEnOption: 'English',
  indonesian: 'Bahasa Indonesia',
  english: 'English',
  blockedUsersTitle: 'Pengguna Diblokir',
  blockedUsersEmpty: 'Belum ada pengguna yang diblokir.',
  noBlockedUsers: 'Belum ada pengguna yang diblokir.',
  unblockBtn: 'Buka Blokir',
  unblock: 'Buka Blokir',
  unblockingBtn: 'Membuka...',
  userUnblocked: 'Blokir pengguna berhasil dibuka.',
  unblockFailed: 'Gagal membuka blokir pengguna.',
  privacySettingsTitle: 'Pengaturan Privasi',
  hideFromRadarTitle: 'Sembunyikan Saya dari Radar',
  hideFromRadarActiveDesc:
    'Aktif: lokasi & profil Anda tidak muncul di pencarian radar 25 KM.',
  hideFromRadarInactiveDesc:
    'Nonaktif: Anda dapat ditemukan dalam radius 25 KM saat radar aktif.',
  hiddenBtn: 'Disembunyikan',
  hideBtn: 'Sembunyikan',
  radarHiddenSuccess: 'Lokasi Anda disembunyikan dari pencarian radar 25 KM.',
  radarVisibleSuccess: 'Anda kini kembali tampil di radar 25 KM.',
  errGpsUnsupported: 'Perangkat ini tidak mendukung GPS / Geolokasi.',
  errGpsPermission: 'Izin lokasi ditolak. Aktifkan GPS untuk tampil di radar.',
  errGpsRetrieve: 'Gagal mengambil lokasi GPS.',
  errRadarUpdate: 'Gagal mengubah pengaturan radar.',
  privateEmailTitle: 'Email Terdaftar (Privat)',
  privateEmailNote: 'Email Anda tidak pernah ditampilkan kepada pengguna lain.',
  pushStatusTitle: 'Status Push Notification (FCM)',
  pushNotifTitle: 'Status Push Notification',
  pushStatusActive: 'Aktif — Perangkat siap menerima notifikasi latar belakang.',
  pushStatusWebActive: 'Aktif — Notifikasi peramban siap digunakan.',
  pushStatusAppMintActive: 'AppMint Push Active — Topik FCM terhubung.',
  pushStatusRegistering: 'Mendaftarkan Service Worker & mengambil token FCM...',
  pushStatusError: 'Gagal mengaktifkan Push Notification:',
  pushStatusFailed: 'Gagal mengaktifkan Push Notification.',
  pushStatusIdle: 'Belum terdaftar di sesi ini.',
  pushStatusRetryBtn: 'Coba Daftar Ulang Token',
  retryPushBtn: 'Coba Lagi',
  pushStatusTokenLabel: 'Token Perangkat:',
  pushDebugTitle: 'Info Debug Push',
  pushDebugBridgeLabel: 'Status Bridge:',
  pushDebugKeysLabel: 'Daftar fungsi asli AppMint:',
  pushDebugRegisteredLabel: 'Status pushRegistered:',
  pushDebugTopicLabel: 'Topic FCM Aktif:',
  pushDebugFirestoreLabel: 'Status fcmToken di Firestore:',
  pushDebugUserObject: 'window.WebToApk.getPushUser():',
  pushDebugYes: 'Terdeteksi (WebToApk)',
  pushDebugNo: 'Tidak Ada',
  pushDebugSaved: 'Tersimpan',
  pushDebugEmpty: 'Kosong',
  testNativeNotifBtn: 'Tes Notifikasi Native',
  dangerZoneTitle: 'Zona Berbahaya',
  deleteAccountBtn: 'Hapus Akun Permanen',
  deleteAccountPermanent: 'Hapus Akun Permanen',
  deleteAccountDesc:
    'Menghapus akun akan menghapus profil dan akses masuk Anda secara permanen.',
  deleteModalTitle: 'Hapus Akun Secara Permanen?',
  deleteAccountTitle: 'Hapus Akun Secara Permanen?',
  deleteModalWarning:
    'Tindakan ini tidak dapat dibatalkan. Profil, PIN SSM, dan status Anda akan dihapus permanen. Masukkan kata sandi Anda untuk mengonfirmasi.',
  deleteAccountWarning:
    'Tindakan ini tidak dapat dibatalkan. Profil, PIN SSM, dan status Anda akan dihapus permanen. Masukkan kata sandi Anda untuk mengonfirmasi.',
  deleteModalPasswordLabel: 'Konfirmasi Kata Sandi',
  currentPasswordLabel: 'Kata Sandi Saat Ini',
  deleteModalPasswordPlaceholder: 'Masukkan kata sandi akun Anda',
  enterPasswordPlaceholder: 'Masukkan kata sandi akun Anda',
  deleteModalConfirmBtn: 'Ya, Hapus Akun Saya',
  confirmDeleteAccount: 'Ya, Hapus Akun Saya',
  deleteModalDeleting: 'Menghapus Akun...',
  deletingAccount: 'Menghapus Akun...',
  deleteModalPasswordRequired: 'Masukkan kata sandi Anda untuk konfirmasi.',
  enterPasswordConfirm: 'Masukkan kata sandi Anda untuk konfirmasi.',
  deleteModalWrongPassword: 'Kata sandi salah. Silakan periksa kembali.',
  wrongPasswordError: 'Kata sandi salah. Silakan periksa kembali.',
  recentLoginRequired: 'Sesi masuk telah kedaluwarsa. Silakan masuk ulang lalu coba lagi.',
  deleteModalFailed: 'Gagal menghapus akun. Silakan coba lagi.',
  deleteAccountFailed: 'Gagal menghapus akun. Silakan coba lagi.',

  closeModal: 'Tutup modal',
  tabInputPin: 'Input PIN',
  tabScanQr: 'Pindai QR',
  enterFriendPinLabel: 'Masukkan 10 Karakter PIN Teman',
  yourPinLabel: 'PIN Anda:',
  openCameraProgress: 'Membuka kamera belakang...',
  pointCameraHint: 'Arahkan kamera ke Kartu QR SSM teman.',
  chooseQrImage: 'Pilih Gambar QR',
  startChatBtn: 'Mulai Chat',
  openingChatBtn: 'Membuka Obrolan...',
  errInvalidPinFormat:
    'Masukkan 10 karakter PIN SSM yang valid (huruf kapital A-Z & angka 2-9, tanpa O, 0, I, 1).',
  errOwnPin: 'Ini adalah PIN milik Anda sendiri. Masukkan PIN teman untuk memulai obrolan.',
  errPinNotFound: 'Pengguna dengan PIN {pin} tidak ditemukan.',
  errAddSelf: 'Anda tidak dapat menambahkan diri sendiri sebagai kontak.',
  errSearchUserFailed: 'Gagal mencari pengguna.',
  errCameraPermission:
    'Izin kamera ditolak. Aktifkan akses kamera di pengaturan peramban Anda atau unggah gambar QR di bawah.',
  errCameraNotFound:
    'Kamera belakang tidak ditemukan pada perangkat ini. Anda dapat mengunggah gambar kode QR atau memasukkan PIN secara manual.',
  errCameraGeneric:
    'Kamera tidak dapat dibuka pada lingkungan ini. Gunakan unggah gambar QR atau tab Input PIN.',
  errQrInvalidPin: 'Gambar QR tidak berisi PIN SSM 10 karakter yang valid.',
  errQrNotReadable:
    'Kode QR tidak terbaca dari gambar tersebut. Pastikan gambar jelas dan tidak terpotong.',
  errStartChatFailed: 'Gagal memulai obrolan.',

  welcomeTitle: 'SSM — Sapa Sapa Messenger',
  welcomeDesc:
    'Pilih percakapan di sebelah kiri atau tambahkan teman baru menggunakan PIN 10 karakter dan pemindai kode QR.',
  yourSsmPin: 'PIN SSM Anda',
  backToChats: 'Kembali ke daftar obrolan',
  lastSeenTodayAt: 'Terakhir dilihat hari ini pukul {time}',
  lastSeenDateAt: 'Terakhir dilihat {date}, {time}',
  chatConnectedTitle: 'Obrolan terhubung melalui PIN SSM',
  chatConnectedDesc:
    'Kirim pesan teks, foto terkompresi, atau bagikan lokasi terkini Anda.',
  closeAlert: 'Tutup peringatan',
  replyingTo: 'Membalas {name}',
  cancelReply: 'Batalkan balasan',
  sendPhotoTitle: 'Kirim Foto',
  shareLocationTitle: 'Bagikan Lokasi',
  typeMessagePlaceholder: 'Ketik pesan...',
  sendMessageAria: 'Kirim pesan',
  closePhotoPreview: 'Tutup pratinjau foto',
  photoFullAlt: 'Foto ukuran penuh',
  moreOptionsAria: 'Opsi obrolan lainnya',
  blockUserBtn: 'Blokir Pengguna',
  unblockUserBtn: 'Buka Blokir',
  blockedBannerText: 'Anda telah memblokir pengguna ini. Ketuk untuk membuka blokir',
  blockedNotifBlocked: 'Pengguna berhasil diblokir.',
  errSendFailed: 'Gagal mengirim pesan.',
  errPhotoFailed: 'Gagal memproses atau mengirim foto.',
  errGeoUnsupported: 'Peramban Anda tidak mendukung fitur lokasi GPS.',
  errShareLocationFailed: 'Gagal membagikan lokasi.',
  errLocationPermissionDenied:
    'Izin lokasi ditolak. Aktifkan izin lokasi di peramban untuk menggunakan Bagikan Lokasi.',
  errLocationUnavailable:
    'Lokasi GPS tidak dapat dideteksi saat ini. Coba lagi nanti.',
  errDeleteMessageFailed: 'Gagal menghapus pesan.',
  errBlockActionFailed: 'Gagal memperbarui status blokir pengguna.',
  msgOptionsAria: 'Opsi pesan',
  msgDeletedText: '🚫 Pesan ini telah dihapus',
  msgSharedLocation: 'Lokasi Dibagikan',
  msgOpenMaps: 'Buka di Google Maps',
  msgPhotoAlt: 'Lampiran foto',
  msgReadStatus: 'Dibaca',
  msgSentStatus: 'Terkirim',
  notifNewMessageTitle: 'Pesan Baru',
  notifNewMessageBody: 'Mengirim pesan baru',
  gameArenaTitle: 'Arena Game SSM',
  tabTicTacToe: 'Tic-Tac-Toe',
  tabSnakesLadders: 'Ular Tangga',
  tabMemory: 'Tebak Gambar',
  lobbyTitle: 'Lobby Game',
  botEasy: 'Bot Mudah',
  botHard: 'Bot Sulit',
  playVsBot: 'Lawan Bot',
  playSolo: 'Main Solo',
  playSoloSnakes: 'Ular Tangga 100 Kotak',
  playMemoryLevel: 'Level {n}',
  incomingGameInvites: 'Undangan Bermain Masuk',
  accept: 'Terima',
  decline: 'Tolak',
  rematch: 'Main Lagi',
  exit: 'Keluar',
  backToLobby: 'Kembali ke Lobby',
  youWin: 'Kamu Menang!',
  botWin: 'Bot Menang!',
  draw: 'Hasil Seri!',
  yourTurn: 'Giliran Kamu',
  waitingOpponent: 'Menunggu lawan...',
  diceRoll: 'Lempar Dadu',
  rolling: 'Mengocok...',
  memoryScore: 'Skor Memory',
  memoryWrong: 'Salah',
  memoryPairs: 'Pasang',
  memoryGameOver: 'Yah, Jatah Salah Habis! (Game Over)',
  memoryLevelWon: 'Level Selesai!',
  memoryAllCleared: '🎉 Selamat! Semua 5 Level Tamat!',
  myPetTitle: 'My Pet & Mini Game',
  tabCare: 'Perawatan',
  tabTrain: 'Latihan',
  tabBattle: 'Adu Pet',
  tabFriends: 'Teman',
  feed: 'Beri Makan',
  play: 'Main',
  shop: 'Toko',
  customize: 'Ubah Pet',
  expedition: 'Jelajah',
  missions: 'Misi Harian',
  hungerLabel: 'Kelaparan',
  happinessLabel: 'Kebahagiaan',
  levelLabel: 'Level',
  coinsLabel: 'Koin',
  expLabel: 'XP',
  visitFriend: 'Kunjungi & Elus',
  alreadyVisited: '✓ Dikunjungi',
  noFriendPet: 'Teman Anda belum memiliki pet',
  wildMonster: 'Lawan Monster Liar',
  standardAttack: 'Serang Biasa',
  defendHeal: 'Bertahan & Pulih',
  runnerGameTitle: 'Latihan Lari Pet',
  timingGameTitle: 'Jurus Refleks Cepat',
  petCareTab: 'Perawatan',
  petTrainTab: 'Latihan',
  petBattleTab: 'Adu Pet',
  petFriendsTab: 'Teman',
  feedPetBtn: 'Beri Makan Pet',
  playPetBtn: 'Main Bersama Pet',
  shopTitle: 'Toko Aksesoris',
  customizeTitle: 'Ubah Karakter Pet',
  expeditionTitle: 'Jelajah Alam Pet',
  dailyMissionsTitle: 'Misi Harian Pet',
  wildMonsterArena: 'Lawan Monster Liar',
  inviteFriendBattle: 'Tantang Teman',
  petCareHeaderDesc: 'Beri makan, elus, dan temani pet kesayanganmu.',
  petExpeditionDesc: 'Kirim pet berpetualang ke alam bebas untuk kumpulkan XP & Koin.',
  petStartExpedition: 'Mulai Jelajah (30 Menit)',
  petClaimExpedition: 'Klaim Hasil Jelajah (+25 XP)',
  petExpeditionRunning: 'Sedang menjelajah alam...',
  petExpeditionReady: 'Hasil jelajah siap diklaim!',
  petTrainHeaderTitle: 'Latihan & Misi Harian',
  petTrainHeaderDesc: 'Tingkatkan kemampuan pet melalui mini-game dan misi setiap hari.',
  runnerGameDesc: 'Lari lincah menghindari rintangan batu & pohon.',
  runnerPlayBtn: 'Mainkan Latihan Lari',
  timingGameDesc: 'Hentikan jarum di zona hijau untuk buff Crit.',
  timingPlayBtn: 'Mainkan Jurus Refleks',
  dailyMissionsHeader: 'Misi Harian',
  claimBtn: 'Klaim',
  claimedBtn: '✓ Diklaim',
  bonusMissionTitle: 'Bonus Selesai Semua Misi (+50 XP & +50 Koin)',
  petBattleHeaderTitle: 'Adu Pet Real-Time',
  petBattleHeaderDesc: 'Lawan monster liar atau tantang pet teman online.',
  wildMonsterDesc: 'Lawan monster liar berlevel untuk uji kekuatan pet.',
  wildMonsterBtn: 'Lawan Monster Liar (5/hari)',
  friendBattleInvites: 'Undangan Adu Pet Masuk',
  visitFriendsHeaderTitle: 'Kunjungi Pet Teman',
  visitFriendsHeaderDesc: 'Elus pet teman untuk mendapatkan XP bonus harian.',
  noFriendsYetPet: 'Belum Ada Teman',
  shopModalTitle: 'Toko Central',
  buyAndEquip: 'Beli & Pakai',
  equipped: '✓ Dipakai',
  owned: 'Dimiliki',
  customizeModalTitle: 'Ubah Karakter & Nama Pet',
  petNameLabel: 'Nama Pet',
  petSpeciesLabel: 'Spesies Pet',
  runnerBack: 'Kembali',
  runnerSurviving: 'Bertahan',
  runnerFinished: 'Selesai!',
  runnerWonTitle: 'Latihan Lari Berhasil!',
  runnerWonDesc: '{name} bertahan 20 detik · +10 XP & +5 Koin',
  runnerCrashedTitle: 'Ups, Menabrak Rintangan!',
  runnerRetry: 'Coba Lagi',
  runnerJumpBtn: 'Lompat! (Ketuk atau Tekan Spasi)',
  runnerBackToMission: 'Kembali ke Latihan & Misi',
  timingBack: 'Kembali',
  timingAttempt: 'Percobaan',
  timingInstruction: 'Hentikan jarum tepat di zona hijau!',
  timingSuccessMsg: 'Tepat sasaran! {name} mendapat +10 XP & +5% Crit Chance!',
  timingFailedMsg: 'Semua 3 percobaan meleset. Yuk coba ulang!',
  timingHit: 'Tepat!',
  timingMiss: 'Meleset',
  timingActive: 'Aktif',
  timingReady: 'Siap',
  timingFocusBtn: 'Fokus Jurus! (Ketuk / Spasi)',
  timingRetry: 'Coba Lagi',
  timingBackToMission: 'Kembali ke Latihan & Misi',

  youLabel: 'Kamu',
  chatBtn: 'Chat',
  openingBtn: 'Membuka...',
  openGameArenaAria: 'Arena Game SSM',
  openGameArenaTitle: 'Arena Game',
  pendingGameInvitesAria: '{n} undangan game masuk',
  pendingPetInvitesAria: '{n} undangan Adu Pet masuk',
  petNeedsAttentionAria: 'My Pet butuh perhatian',
  myPetLabel: 'My Pet',
  myPetWithName: 'My Pet: {name}',
  nearbyUsersAria: 'User Sekitar (Radius 25 KM)',
  nearbyUsersTitle: 'User Sekitar (25 KM)',
  searchFriendsPlaceholder: 'Cari teman tersimpan...',
  tabChatsCount: 'Chats ({n})',
  tabFriendsCount: 'Friends ({n})',
  contactFallbackName: 'Kontak SSM',
  friendRequestsTitle: 'Permintaan Pertemanan',
  acceptFriendRequestAria: 'Terima permintaan teman',
  declineFriendRequestAria: 'Tolak permintaan teman',
  friendsListCount: 'Daftar Teman ({n})',
  noFriendsFoundTitle: 'Teman tidak ditemukan',
  noFriendsSavedTitle: 'Belum ada teman tersimpan',
  tryOtherNameOrPin: 'Coba cari dengan nama atau PIN lain.',
  addFriendViaMenuHint: 'Tambahkan teman melalui menu Tambah Kontak dengan PIN atau scan QR.',
  removeFriendAria: 'Hapus {name} dari teman',
  removeFromFriends: 'Hapus dari Teman',
  deleteChatTitle: 'Hapus Chat',
  deleteChatConfirmDesc:
    'Apakah Anda yakin ingin menghapus riwayat obrolan ini dari perangkat Anda? Obrolan di perangkat lawan bicara akan tetap utuh.',
  deleting: 'Menghapus...',
  viewMyPinQr: 'Lihat PIN & QR Saya',
  photoLabel: '📷 Foto',
  alreadyFriends: 'Sudah Berteman',
  acceptFriendRequestBtn: 'Terima Permintaan Teman',
  friendRequestPending: 'Permintaan Terkirim (Pending)',
  sendingRequest: 'Mengirim...',
  addFriendBtn: 'Tambahkan Teman',
  errAcceptFriendFailed: 'Gagal menerima permintaan teman.',
  errSendFriendFailed: 'Gagal mengirim permintaan teman.',
  pinLocationHintPrefix: 'PIN SSM Anda tersedia di menu',
  pinLocationHintBold: 'Profil & QR',
  errReadImageFile: 'Gagal membaca file gambar.',
  errInvalidImageFormat: 'Format gambar tidak valid.',
  errCanvasUnsupported: 'Canvas tidak didukung browser.',
  inviteBannerPetBattle: 'Undangan Adu Pet dari {name}',
  inviteBannerSnakes: 'Undangan Ular Tangga dari {name}',
  inviteBannerTicTacToe: 'Undangan Bermain Tic-Tac-Toe dari {name}',
  inviteBannerMiniChess: 'Undangan SSM Mini Chess dari {name}',
  gameMiniChessSubTitle: 'SSM Mini Chess (6x6 · Waiting Room)',
  gameMiniChessCardSub: '6x6 · Bot / Teman · Top 2',

  nearbyTitle: 'User Sekitar (25 KM)',
  nearbySubtitle: 'Temukan pengguna SSM di sekitar Anda',
  nearbyLocationHidden: 'Lokasi disembunyikan dari radar',
  nearbyRadarActiveCoords: 'Radar aktif ({lat}, {lng})',
  nearbyDetectingGps: 'Mendeteksi lokasi GPS...',
  nearbyHideTitle: 'Sembunyikan lokasi saya dari radar',
  nearbyShowTitle: 'Tampilkan lokasi saya di radar',
  nearbyShowBtn: 'Tampilkan',
  nearbyScanBtn: 'Pindai',
  nearbyScanning: 'Memindai pengguna dalam radius 25 KM...',
  nearbyFetchingGps: 'Mengambil koordinat GPS perangkat',
  nearbyEmptyTitle: 'Tidak ada pengguna ditemukan dalam 25 KM',
  nearbyEmptyDesc:
    'Pengguna lain akan muncul di sini setelah membuka User Sekitar dan mengaktifkan lokasi.',
  nearbyPinHidden: 'PIN tersembunyi',
  nearbyAlreadyFriendsTitle: 'Sudah Berteman',
  nearbyRequestSentTitle: 'Permintaan Terkirim',
  nearbyAddFriendTitle: 'Tambahkan Teman',
  nearbyChatReqSentTitle: 'Permintaan Chat Terkirim',
  nearbyPending: 'Menunggu',
  nearbyOpenChatTitle: 'Buka Obrolan',
  nearbyAcceptChatTitle: 'Terima Permintaan Chat',
  nearbySendChatReqTitle: 'Kirim Permintaan Chat',
  nearbyAcceptChatBtn: 'Terima Chat',
  nearbyReqChatBtn: 'Minta Chat',
  nearbyChatReqModalTitle: 'Permintaan Chat ke {name}',
  nearbyChatReqModalDescPrefix:
    'Karena kalian belum berteman, kirim permintaan chat terlebih dahulu. Obrolan akan terbuka setelah',
  nearbyChatReqModalDescSuffix: 'menerimanya.',
  nearbyChatReqPlaceholder: 'Tulis sapaan singkat...',
  nearbySendRequestBtn: 'Kirim Permintaan',
  nearbyDefaultGreeting: 'Hai {name}, boleh kita chat di SSM?',
  nearbyErrLoadFailed: 'Gagal memuat pengguna sekitar.',
  nearbyErrHideFailed: 'Gagal menyembunyikan lokasi.',
  nearbyErrAcceptChat: 'Gagal menerima permintaan chat.',
  nearbyErrChatAlreadySent: 'Permintaan chat sudah dikirim. Menunggu persetujuan.',
  nearbyErrSendChat: 'Gagal mengirim permintaan chat.',
  nearbyErrFriendReq: 'Gagal memproses permintaan teman.',

  gameSoundOnTitle: 'Suara Aktif',
  gameSoundOffTitle: 'Suara Mati',
  gameSoundMuteAria: 'Matikan suara game',
  gameSoundUnmuteAria: 'Nyalakan suara game',
  gameArenaCloseAria: 'Tutup Arena Game',
  gameArenaHeaderTemplate: 'Arena {name}',
  gameSoloModeTemplate: '{name} Solo',
  gameSnakesSoloTitle: 'Ular Tangga (100 Kotak)',
  gameCoinRewardToast: '+{coins} Koin untuk {pet}!',
  gameErrSendInvite: 'Gagal mengirim undangan.',
  gameErrCancelInvite: 'Gagal membatalkan undangan.',
  gameErrAcceptInvite: 'Gagal menerima undangan.',
  gameErrDeclineInvite: 'Gagal menolak undangan.',
  gameErrSendMove: 'Gagal mengirim langkah.',
  gameErrRematch: 'Gagal memulai ulang.',
  gameErrExitArena: 'Gagal keluar dari arena.',
  gameOpponentLeft: '{name} telah keluar dari permainan',
  gameOpponentWon: '{name} Menang!',
  gameYourTurnSymbol: 'Giliran Kamu ({symbol})',
  gameOpponentTurn: 'Giliran {name}',
  gameBotTurn: '{bot} sedang melangkah...',
  gamePlayerX: 'Pemain X',
  gamePlayerO: 'Pemain O',
  gameBoardCellAria: 'Kotak {n}: {val}',
  gameBoardCellEmpty: 'Kosong',
  gameScoreWin: 'Menang {n}',
  gameScoreDraw: 'Seri {n}',
  gameScoreLose: 'Kalah {n}',
  memoryWrongProgress: 'Salah: {wrong} / {max}',
  memoryPairsProgress: '{matched} / {total} Pasang',
  memoryMatchHint: 'Cocokkan {total} pasang gambar (maks. {max} kali salah)',
  memoryCardOpenAria: 'Kartu {n}: {symbol}',
  memoryCardClosedAria: 'Kartu {n}: Tertutup',
  memoryRetryLevel: 'Ulangi Level Ini',
  memoryNextLevel: 'Lanjut Level Berikutnya',
  memoryRestartLevel1: 'Main Ulang dari Level 1',
  gameIncomingInvitesCount: 'Undangan Bermain Masuk ({n})',
  gameSnakesSubTitle: 'Ular Tangga 100 Kotak Real-Time',
  gameTttSubTitle: 'Tic-Tac-Toe 3x3 Real-Time',
  gameWaitingInvite: 'Menunggu {name} menerima undangan {game}...',
  gameCancelInviteBtn: 'Batalkan',
  gameSec1Title: '01. Ular Tangga (100 Kotak)',
  gameSnakesVsBotTitle: 'Ular Tangga vs Bot (100 Kotak)',
  gameSnakesVsBotDesc:
    'Masuk {fee} Koin · Menang +{reward} Koin · 10 Item (+5..+50) & 5 Ranjau · Maks. 10x/hari',
  gamePlaySnakesVsBotBtn: 'Main Ular Tangga vs Bot',
  gameSec2Title: '02. Tic-Tac-Toe',
  gameVsBotSoloTitle: 'Lawan Bot (Solo Mode)',
  gameVsBotSoloDesc: 'Main offline cepat melawan AI SSM',
  gameDiffEasy: 'Mudah',
  gameDiffHard: 'Sulit',
  gameStartPlayBtn: 'Mulai Main',
  gameMultiSectionTitle: 'Main Berdua (Undang Teman Online)',
  gameMultiSectionDesc: 'Pilih game lalu undang teman yang sedang online',
  gameModeSnakesChip: '🪜 Ular Tangga (+30)',
  gameModeTttChip: '⭕ Tic-Tac-Toe',
  gameNoOnlineFriends:
    'Belum ada teman yang sedang online saat ini. Ajak temanmu online atau main Lawan Bot dulu!',
  gameWaitingStatus: 'Menunggu...',
  gameInvitingStatus: 'Mengundang...',
  gameInvitePlayBtn: 'Undang Main',
  gameSec3Title: '03. Tebak Gambar (Memory Pairing)',
  gameMemoryCardTitle: 'Tebak Gambar / Pairing (Solo Mode)',
  gameMemoryCardDesc: 'Progres saat ini: Level {level} / 5 · Maks. salah 30%',
  gameStartMemoryBtn: 'Mulai Tebak Gambar',
  gameChooseHint: 'Ketuk ikon game untuk memilih mode main & pengaturan',
  gameBackAllGames: 'Semua Game',
  gameTileSoloOnline: 'Solo · Online',
  gameTileSoloLevels: 'Solo · Lv. 1–5',
  gameInviteThisGameDesc: 'Undang teman yang sedang online untuk bertanding langsung',
  gameSelectLevelLabel: 'Pilih Level Permainan',
  gameLevelOptionDetail: '{pairs} pasang gambar · Maks. {max} salah',
  gameMemoryTileSub: 'Solo · Sisa {n}/5',
  gameMemoryDailyQuota: 'Sisa {remaining}/{max}x hari ini',
  gameMemoryDailyLimitReached: 'Kuota Harian Habis (0/{max})',
  gameMemoryDailyLimitError:
    'Kuota harian Memory Match hari ini sudah habis (maks. {max}x per hari). Coba lagi besok!',
  gameMemoryLevelLockedError:
    'Level {n} masih terkunci. Selesaikan Level {prev} terlebih dahulu!',
  gameMemoryLockedHint: 'Terkunci · Selesaikan Lv.{prev} dulu',
  gameMemoryRewardBadge: 'Hadiah +{coins} Koin',
  gameMemoryLevelRewardDetail:
    '{pairs} pasang · Maks. {max} salah · Hadiah +{coins} Koin Pet',
  gameMemoryLevelWonReward:
    '🎉 Hebat! Level {level} Selesai (+{coins} Koin Pet)! Level berikutnya terbuka.',
  gameMemoryAllClearedReward:
    '🏆 Luar Biasa! Semua 5 Level Selesai! Hadiah +{coins} Koin Pet!',
  slDiceAriaVal: 'Dadu angka {n}',
  slDiceAriaReady: 'Dadu siap dilempar',
  slCellLabel: 'Kotak {n} / 100',
  slStartHint: 'Giliran kamu! Tekan "Lempar Dadu" untuk mulai.',
  slSoloPassLog: 'Waktu habis ({sec}d)! Giliran langsung lanjut ke Bot untuk melempar dadu.',
  slMultiPassLog: '{actor} melewati giliran karena batas waktu {sec}d habis.',
  slMultiStartHint: 'Pertandingan dimulai! Capai kotak 100 lebih dulu.',
  slMultiYouWon: '🎉 Kamu Menang Mencapai Kotak 100!',
  slYourTurnRoll: 'Giliran Kamu Lempar Dadu!',
  slWaitingRoll: 'Menunggu {name} melempar dadu...',
  slRollingDice: 'Mengocok Dadu...',
  slBotMoving: 'Bot Berjalan...',
  slYouPos: 'Kamu: {n}',
  slBotPos: 'Bot: {n}',
  slSoloWon: '🎉 Selamat! Kamu Mencapai Kotak 100!',
  slSoloBotWon: 'Bot Mencapai Kotak 100 Lebih Dulu!',
  slYourTurnP1: 'Giliran Kamu (P1)',
  slBotTurnBanner: 'Giliran Bot SSM...',
  slRolledDice: '{actor} melempar dadu {dice} ({from} → {landed})',
  slBouncedTo: ' memantul ke {n}',
  slClimbedLadder: ' 🪜 naik tangga ke {n}!',
  slBittenSnake: ' 🐍 digigit ular turun ke {n}!',
  slBumpedOther: ' 💥 menendang {victim} kembali ke Kotak 1!',
  slSteppingStatus: 'Melangkah...',
  slDailyBotQuota: 'Sisa vs Bot: {remaining}/{max}x hari ini',
  slDailyBotLimitReached: 'Kuota Lawan Bot Habis (0/{max})',
  slDailyBotLimitError:
    'Kuota Ular Tangga lawan Bot hari ini sudah habis (maks. {max}x per hari). Ajak teman online untuk lanjut bermain!',
  slBotRematchCount: '{label} ({remaining}/{max})',
  gameSnakesTileSub: 'Bot {n}/10 · Online',
  slInsufficientCoinsError:
    'Koin Pet tidak cukup! Butuh {fee} Koin untuk bermain Ular Tangga vs Bot.',
  slInsufficientCoinsBtn: 'Koin Kurang (Butuh {fee} Koin)',
  slPlayBotWithFeeBtn: 'Main vs Bot (-{fee} Koin)',
  slRematchWithFeeBtn: '{label} (-{fee} Koin · {remaining}/{max})',
  slTreasureFoundLog: ' 🎁 menemukan item koin +{coins}!',
  slBombHitLog: ' 💣 kena ranjau ({coins} Koin)!',
  slTreasureFxTitle: 'Asyik! Dapat Harta Koin!',
  slBombFxTitle: 'Duar! Kena Ranjau Kocak!',
  slCoinDeltaNegToast: '💥 -{coins} Koin {pet} kena ranjau!',
  slHiddenProgressLabel: '🎁 {items}/10 · 💣 {bombs}/5 · 🪙 {coins}',

  petCoinsDisplay: '{n} Koin',
  petSoundMuteAria: 'Matikan suara pet',
  petSoundUnmuteAria: 'Nyalakan suara pet',
  petCloseAria: 'Tutup My Pet',
  petNavAria: 'Navigasi fitur My Pet',
  petIncomingBanner: '⚔️ {name} mengajak Adu Pet! ({count})',
  petViewBtn: 'Lihat →',
  petExpeditionBadge: 'Jelajah {time}',
  petSwitchHabitatAria: 'Pindah lokasi habitat (Saat ini: {label})',
  petSwitchHabitatTitle: 'Klik untuk ganti lokasi (Saat ini: {label})',
  petSadBubble: 'Aku lapar / butuh main nih!',
  petHungryFullBubble: 'Aku sudah kenyang banget! 🐾',
  petFedBubble: 'Nyam nyam! +5 XP 🍖',
  petHappyFullBubble: 'Aku sudah puas bermain! 😸',
  petPlayedBubble: 'Asyik! Seru! +5 XP 🎾',
  petStatHunger: 'Kenyang',
  petStatHappiness: 'Senang',
  petFeedTitleFull: 'Sudah kenyang (100%)',
  petFeedTitleGain: '+25% Kenyang & +5 XP (-10 Koin)',
  petFeedBtnFull: '🍖 Kenyang (100%)',
  petFeedBtnAction: '🍖 Makan (-10 Koin)',
  petPlayTitleFull: 'Sudah puas bermain (100%)',
  petPlayTitleGain: '+20% Senang & +5 XP (-5 Koin)',
  petPlayBtnFull: '🎾 Puas (100%)',
  petPlayBtnAction: '🎾 Elus / Main (-5 Koin)',
  petExpTitle: 'Jelajah Alam (30 Menit)',
  petExpSchedule: 'Pagi 05:00–14:59 · Sore 15:00–23:59 WIB',
  petExpUsedToday: '{n}/2 Hari Ini',
  petExpClaimBtn: '🎁 Klaim Hasil Jelajah (+25 XP & +15 Koin)',
  petExpRunningLabel: 'Sedang Menjelajah Alam...',
  petExpOpensMorning: '🧭 Sesi Pagi Dibuka 05:00 WIB',
  petExpQuotaFull: '🧭 Kuota Jelajah Hari Ini Habis (2/2)',
  petExpSessionDoneMorning: '🧭 Sesi Pagi Selesai — Tunggu Sesi Sore',
  petExpSessionDoneAfternoon: '🧭 Sesi Sore Selesai — Kembali Besok',
  petExpStartBtn: '🧭 Mulai Jelajah (30 Menit)',
  petExpStartedBubble: 'Berangkat menjelajah alam! 🧭',
  petExpReturnedBubble: 'Pulang bawa harta karun! +25 XP 🎁',
  petExpClaimToast: 'Hasil Jelajah diklaim: +25 XP & +15 Koin!',
  petExpClaimLevelUpToast: '+25 XP & +15 Koin · {name} Naik ke Lv.{level}! 🎉',
  petShopBtn: 'Toko Central',
  petCustomizeBtn: 'Nama / Hewan',
  petCritBuffActive: 'Buff Aktif: +{n}% Crit Chance',
  petNextBattleLabel: 'Adu Pet Berikutnya',
  petTrainHeader: 'Latihan Pet Harian (Cooldown 15 Menit)',
  petRunnerCardTitle: 'Lari Rintangan',
  petRunnerCardDescPrefix: 'Bertahan 20 dtk untuk dapat',
  petRunnerCardReward: '+10 XP & +5 Koin',
  petRunnerQuotaFull: 'Kuota Lari Habis Hari Ini (0/3)',
  petRunnerStartBtn: '🏃 Mulai Lari Rintangan ({n}/3)',
  petTimingCardTitle: 'Latihan Jurus (Timing Bar)',
  petTimingCardDescPrefix: 'Hentikan di zona hijau:',
  petTimingCardReward: '+10 XP & +5% Crit',
  petTimingQuotaFull: 'Kuota Jurus Habis Hari Ini (0/3)',
  petTimingStartBtn: '🎯 Mulai Latihan Jurus ({n}/3)',
  petCooldownLabel: 'Cooldown {time}',
  petMissionsSectionTitle: 'Misi Harian Pet',
  petMissionsResetHint: 'Reset tiap hari',
  petMissionRewardLine: 'Hadiah: +{xp} XP & +{coins} Koin',
  petMissionProgressBtn: 'Proses',
  petMissionClaimIconBtn: '🎁 Klaim',
  petBonusClaimedBtn: '✓ Bonus Selesai Semua (+50 XP & +50 Koin) Diklaim',
  petBonusClaimBtn: 'Klaim Bonus Selesai Semua (+50 XP & +50 Koin)',
  petRunnerDoneToast: 'Latihan Lari selesai: +10 XP & +5 Koin!',
  petRunnerLevelUpToast: '+10 XP & +5 Koin · {name} Naik ke Lv.{level}! 🎉',
  petTimingDoneToast: 'Jurus Terfokus! +10 XP & +5% Crit Chance aktif!',
  petTimingLevelUpToast: '+10 XP & +5% Crit Chance · {name} Naik ke Lv.{level}! 🎉',
  petMissionClaimedToast: 'Misi diklaim: +{xp} XP & +{coins} Koin!',
  petMissionClaimedLevelUpToast: 'Misi diklaim (+{xp} XP & +{coins} Koin) · Naik ke Lv.{level}! 🎉',
  petBonusClaimedToast: 'Bonus Selesai Semua diklaim: +50 XP & +50 Koin!',
  petBonusClaimedLevelUpToast: 'Bonus Semua Misi (+50 XP & +50 Koin) · {name} Naik ke Lv.{level}! 🎉',
  petBattleHubTitle: 'Arena Pertarungan Pet',
  petDailyMonsterCounter: 'Monster Harian: {n}/{max}',
  petIncomingDuelCount: 'Undangan Adu Pet Masuk ({n})',
  petIncomingDuelFrom: 'Undangan Adu Pet dari {name}',
  petIncomingDuelReward: 'Menang: +30 XP & +25 Koin',
  petOutgoingDuelWaiting: 'Menunggu {name} menerima undangan Adu Pet...',
  petWildMonsterCardTitle: 'Lawan Monster Liar (Solo Bot)',
  petFitBonusBadge: 'Bugar! +15% ATK 🔥',
  petWildMonsterRulePrefix: 'Monster memiliki HP +10% lebih tinggi. Menang berhadiah',
  petWildMonsterRuleReward: '+15 XP & +15 Koin',
  petWildMonsterRuleLimit: '(maks. 5x/hari).',
  petWildMonsterRemainingBtn: 'Lawan Monster Liar (Sisa {n}/5 hari ini)',
  petWildMonsterEmptyBtn: 'Kuota Monster Liar Habis (0/5 hari ini)',
  petWildMonsterQuotaErr:
    'Kuota Lawan Monster Liar hari ini (5/5) sudah habis. Coba lagi besok atau tantang teman online!',
  petInviteFriendTitle: 'Undang Teman Adu Pet',
  petInviteFriendDescPrefix: 'Duel real-time berhadiah',
  petInviteFriendDescReward: '+30 XP & +25 Koin',
  petNoOnlineFriends:
    'Belum ada teman online saat ini. Lawan Monster Liar sambil menunggu temanmu masuk!',
  petInviteDuelBtn: 'Ajak Adu Pet',
  petBattleRewardToast: '+{xp} XP & +{coins} Koin untuk {name}!',
  petBattleRewardLevelUpToast: '+{xp} XP & +{coins} Koin · {name} Naik ke Lv.{level}! 🎉',
  petMonsterAppeared: '{monster} muncul! Siapkan {pet}!',
  petDuelStarted: 'Duel Pet dimulai!',
  petWildMonsterOwner: 'Monster Liar',
  petRematchCount: 'Lawan Lagi ({n}/5)',
  petRematchQuotaEmpty: 'Kuota Harian Habis (0/5)',
  petErrSendDuel: 'Gagal mengirim undangan Adu Pet.',
  petErrCancelDuel: 'Gagal membatalkan undangan.',
  petErrAcceptDuel: 'Gagal menerima undangan Adu Pet.',
  petErrDeclineDuel: 'Gagal menolak undangan.',
  petErrSendBattleAction: 'Gagal mengirim aksi duel.',
  petErrRematchDuel: 'Gagal memulai duel ulang.',
  petErrExitDuel: 'Gagal keluar dari duel.',
  petFriendsRefreshAria: 'Muat ulang pet teman',
  petFriendsPetHint: 'Elus pet teman (+10 XP, maks. 1x per teman/hari)',
  petHeartBubble: 'Elus!',
  petGreetToast: '+10 XP! Kamu mengunjungi & mengelus {pet}',
  petGreetLevelUpToast: '+10 XP mengunjungi {pet} · {myPet} Naik ke Lv.{level}! 🎉',
  petGreetBanner: '{myPet} menyapa & mengelus {friendPet} ({friendName})!',
  petNoFriendsDesc: 'Tambahkan teman lewat PIN atau QR Code untuk mengunjungi pet mereka!',
  petVisitActionBtn: '👋 Kunjungi & Elus (+10 XP)',
  petVisitingBtn: 'Mengunjungi...',
  petNoPetBtn: 'Belum Punya Pet',
  petNoPetToast: 'Teman Anda belum memiliki pet untuk dikunjungi',
  petShopCloseAria: 'Tutup Toko Central',
  petShopWearing: 'Memakai: {item}',
  petShopNotWearing: 'Belum memakai aksesoris',
  petShopPreviewHint: 'Tampil di habitat & saat dikunjungi teman!',
  petShopPrice: 'Harga: {price} Koin',
  petShopUnequipBtn: 'Lepas',
  petShopEquipBtn: 'Pakai',
  petShopBuyBtn: 'Beli ({price})',
  petShopNotEnoughCoins: 'Koin belum cukup (butuh {price} Koin)',
  petShopUnequippedBubble: '{item} dilepas dulu~',
  petShopEquippedBubble: 'Yeay! Pakai {item}! {emoji}',
  petShopBoughtBubble: 'Asyik! {item} baru! {emoji}',
  petShopBoughtToast: 'Berhasil beli & pakai {item} (-{price} Koin)!',
  petCustomizeHeader: 'Atur My Pet',
  petCustomizeCloseAria: 'Tutup pengaturan pet',
  petCustomizeNameLabel: 'Nama Hewan Peliharaan',
  petCustomizeNamePlaceholder: 'Contoh: Mochi',
  petCustomizeSpeciesLabel: 'Pilih Jenis Hewan (Berevolusi di Lv.1, Lv.3, Lv.5+)',
  petCustomizeSavedBubble: 'Halo! Aku {name}! 🎉',
  petBattleDefendingTitle: 'Bertahan (-50% Damage)',
  petBattleDefendingAria: 'Bertahan',
  petBattleOpponentLeft: '{name} meninggalkan arena duel',
  petBattlePetWonStatus: '{name} Menang Duel! 🏆',
  petBattlePetAheadStatus: '{name} Mengungguli Duel!',
  petBattleEnemyPreparing: '{name} sedang bersiap menyerang...',
  petBattleYourPetTurn: 'Giliran {name} — Pilih Aksi!',
  petBattleWaitingOpponent: 'Menunggu giliran {name}...',
  petBattleDefaultLog: 'Pertarungan dimulai! Pilih serangan pertamamu.',
  petBattleOpponentExitedBanner: '{name} keluar dari pertarungan',
  petBattleWonBanner: '🎉 {name} Menang! Hebat sekali!',
  petBattleLostBanner: 'Yah, {name} kalah kali ini. Coba lagi!',
  petBattleSpecialCooldown: 'Cooldown ({n})',
  runnerStageAria: 'Arena Lari Rintangan, ketuk untuk melompat',

  bossRaidCardTitle: 'Boss Monster Harian',
  bossRaidScheduleLabel: 'Muncul setiap hari pukul 18:00–20:00 WIB · Maks. 5 Pet',
  bossRaidLiveBadge: 'LIVE SEKARANG',
  bossRaidClearedBadge: 'BOSS KALAH',
  bossRaidClosedBadge: '18:00–20:00 WIB',
  bossRaidSlotsLabel: '{n}/5 Pemain',
  bossRaidOpenArenaBtn: '⚔️ Masuki Boss Raid ({n}/5)',
  bossRaidViewLeaderboardBtn: '🏆 Lihat Peringkat & Jadwal',
  bossRaidClaimReadyBtn: '🎁 Klaim Hadiah Raid Sekarang!',
  bossRaidArenaTitle: 'Raid Boss Harian',
  bossRaidBackBtn: 'Kembali',
  bossRaidLevelTag: 'BOSS LV. {level}',
  bossRaidMaxLevelCleared: 'Semua Boss (Lv.1–5) Dikalahkan!',
  bossRaidHpScaleHint: 'Lv.1: 20.000 · Lv.2: 40.000 · Lv.3: 60.000 · Lv.4: 75.000 · Lv.5: 100.000 HP',
  bossRaidOpensIn: 'Mulai dalam {time}',
  bossRaidEndsIn: 'Sisa waktu {time}',
  bossRaidEndedNotice: 'Periode Raid hari ini (18:00–20:00 WIB) telah berakhir.',
  bossRaidNotOpenYetNotice: 'Boss Monster muncul pukul 18:00–20:00 WIB. Siapkan pet terbaikmu!',
  bossRaidWaitingFirstHit: 'Boss Lv.1 (20.000 HP) siap diserang! Jadilah penyerang pertama.',
  bossRaidMysteryBossTitle: 'Boss Monster Acak Menanti',
  bossRaidMysteryBossDesc: 'Monster acak muncul otomatis saat raid dibuka pukul 18:00 WIB (maks. 5 penyerang).',
  bossRaidFullNotice: 'Kuota Raid hari ini sudah penuh (5/5 pemain). Kamu tetap bisa memantau peringkat langsung.',
  bossRaidAttackBtn: '⚔️ Serang Boss',
  bossRaidSpecialBtn: '🔥 {skill}',
  bossRaidCooldownSec: 'Tunggu {s}d',
  bossRaidLastHitLog: '{pet} melancarkan {move}: -{dmg} DMG{crit}',
  bossRaidDefeatedNextLevelToast: '💥 Boss Lv.{prev} tumbang! Boss Lv.{next} ({hp} HP) muncul!',
  bossRaidClearedAllToast: '🏆 Luar biasa! Semua Boss hingga Lv.5 (100.000 HP) berhasil dikalahkan!',
  bossRaidLeaderboardTitle: 'Leaderboard Damage Raid',
  bossRaidLeaderboardEmpty: 'Belum ada pet yang menyerang Boss hari ini.',
  bossRaidDamageLabel: '{dmg} DMG',
  bossRaidAttacksCount: '{n}x serang',
  bossRaidRewardTierHint: 'Semua pet yang ikut mendapat Koin & XP sesuai peringkat damage.',
  bossRaidRewardPair: '+{coins} Koin · +{xp} XP',
  bossRaidClaimTitle: 'Hadiah Raid Tersedia (Peringkat #{rank})',
  bossRaidClaimDesc: 'Berdasarkan total damage kamu di Boss Raid ini:',
  bossRaidClaimBtn: '🎁 Klaim +{coins} Koin & +{xp} XP',
  bossRaidClaimingBtn: 'Mengklaim...',
  bossRaidClaimedDone: '✓ Hadiah Raid sudah diklaim (+{coins} Koin & +{xp} XP)',
  bossRaidClaimToast: 'Hadiah Boss Raid (#{rank}): +{coins} Koin & +{xp} XP!',
  bossRaidClaimLevelUpToast: 'Hadiah Boss Raid (#{rank}): +{coins} Koin & +{xp} XP · {name} Naik ke Lv.{level}! 🎉',
  bossRaidErrClosed: 'Raid hanya dibuka pukul 18:00–20:00 WIB.',
  bossRaidErrFull: 'Raid hari ini sudah penuh (maksimal 5 pemain).',
  bossRaidErrCleared: 'Semua Boss Monster hari ini sudah dikalahkan!',
  bossRaidErrGeneric: 'Gagal memproses aksi Boss Raid.',
  bossRaidErrPetKo: 'Pet Anda sudah gugur di periode raid ini (maks. 1x kesempatan per periode).',
  bossRaidPendingYesterdayNotice: 'Kamu punya hadiah Boss Raid ({date}) yang belum diklaim!',
  bossRaidViewYesterdayBtn: 'Klaim Hadiah',
  bossRaidDefendBtn: '🛡️ Bertahan & Pulih',
  bossRaidRageLabel: 'Amarah Boss',
  bossRaidMegaReadyAlert: '⚠️ SERANGAN BESAR SIAP!',
  bossRaidShieldActive: '🛡️ Perisai (-65% DMG)',
  bossRaidPetKoStatus: '💀 Pet gugur di periode ini — Akumulasi {dmg} DMG tetap tercatat untuk klaim hadiah.',
  bossRaidPetKoToast: '💀 {pet} gugur terkena serangan Boss! Akumulasi serangannya tetap tercatat di peringkat.',
  bossRaidDeadBadge: '💀 Gugur',
  bossRaidDefendToast: '🛡️ {pet} memasang perisai & memulihkan HP ({hp}/{maxHp})!',
  bossRaidBossAttackLogBasic: '💥 Boss membalas ke {target} dengan {move}: -{dmg} HP{blocked}',
  bossRaidBossAttackLogSpecial: '🔥 Serangan Spesial Boss ke {target} ({move}): -{dmg} HP{blocked}',
  bossRaidBossAttackLogMega: '☄️ SERANGAN BESAR Boss ke {target} ({move}): -{dmg} HP{blocked}',
  bossRaidBlockedTag: ' (ditahan perisai)',
  bossRaidTierBasicBadge: 'Serangan Dasar',
  bossRaidTierSpecialBadge: 'Serangan Spesial',
  bossRaidTierMegaBadge: 'SERANGAN BESAR',

  petShopTabAccessories: '🏷️ Aksesoris',
  petShopTabEggs: '🥚 Telur Pet',
  petShopTabMore: '✨ Lainnya',
  petShopEggCardTitle: 'Telur Pet Misterius',
  petShopEggCardDesc: 'Menetas dalam 24 jam menjadi 1 dari 10 hewan langka eksklusif!',
  petShopEggPriceTag: 'Harga: 500 Koin · Masa Tetas: 24 Jam',
  petShopEggOwnedLabel: 'Telur di Tas: {n}',
  petShopEggIncubatingNote: 'Sedang mengerami telur ({time}). Telur tambahan masuk ke tas.',
  petShopEggBuyBtn: '🥚 Beli Telur (500 Koin)',
  petShopEggPoolTitle: '10 Hewan Langka Misterius (Dirahasiakan)',
  petShopEggPoolDesc: 'Wujud & nama hewan disembunyikan dulu biar makin penasaran—baru terungkap saat telur menetas!',
  petShopMoreTitle: 'Item Toko Central Berikutnya',
  petShopMoreDesc: 'Kategori baru seperti item perawatan spesial, kostum tema, dan booster pet akan menyusul!',
  petShopEggBoughtIncubatingToast: '🥚 Telur dibeli (-500 Koin) & mulai dierami (24 jam)!',
  petShopEggBoughtBagToast: '🥚 Telur dibeli (-500 Koin) & disimpan ke tas telur!',
  petHatcheryTitle: 'Penetasan Telur & Koleksi Pet',
  petHatcheryHint: 'Beli telur (500 Koin) di Toko Central · Menetas dalam 24 jam',
  petHatcheryBagCount: '{n} Telur di Tas',
  petHatcheryIncubatingTitle: 'Telur Sedang Dierami',
  petHatcheryRemaining: 'Sisa waktu tetas: {time}',
  petHatcheryReadyTitle: 'Telur Siap Menetas!',
  petHatcheryReadyDesc: 'Masa penetasan 24 jam selesai! Ketuk untuk membuka hewan acak barumu.',
  petHatcheryHatchBtn: '🐣 Tetaskan Telur Sekarang!',
  petHatcheryStartIncubateBtn: '🔥 Mulai Penetasan (24 Jam)',
  petHatcheryNoEggHint: 'Belum ada telur. Beli di Toko Central (500 Koin) untuk menambah Pet & membuka Team Battle!',
  petHatchedToast: '🎉 Selamat! Telur menetas menjadi {name} ({species})!',
  petRosterTitle: 'Koleksi Pet ({n})',
  petRosterMainRuleHint: 'Hanya 1 Pet Utama aktif: semua Training & perolehan Koin masuk ke Pet Utama ini.',
  petMainBadge: '★ Pet Utama',
  petEggOriginBadge: '🥚 Dari Telur',
  petStarterOriginBadge: '🐾 Starter',
  petSetMainBtn: 'Jadikan Pet Utama',
  petSwitchedMainToast: '★ {name} sekarang dipilih sebagai Pet Utama!',
  petCustomizeEggSpeciesLocked: 'Pet langka hasil penetasan telur (spesies tetap, nama dapat diubah).',
  petTeamBattleTitle: 'Team Battle (2–3 Pet)',
  petTeamBattleLockedHint: 'Tetaskan minimal 1 telur (miliki min. 2 Pet) untuk membuka mode Team Battle (maks. 3 Pet)!',
  petTeamBattleDesc: 'Atur antrian aksi Serang, Spesial, atau Bertahan untuk 2–3 Pet. Hadiah XP & Koin masuk ke Pet Utama!',
  petTeamBattleSelectHint: 'Pilih 2–3 Pet untuk bertarung ({n}/3 dipilih):',
  petTeamBattleReward2: 'Menang 2v2: +20 XP & +25 Koin ke Pet Utama',
  petTeamBattleReward3: 'Menang 3v3: +30 XP & +35 Koin ke Pet Utama',
  petTeamBattleStartBtn: '⚔️ Mulai Team Battle ({n}v{n})',
  petTeamBattleQuotaCount: 'Team Harian: {n}/{max}',
  petTeamBattleQuotaFull: 'Kuota Team Battle Hari Ini Habis (0/5)',
  petTeamArenaTitle: 'Arena Team Battle',
  petTeamRoundLabel: 'Ronde {n}',
  petTeamPlanTitle: 'Susun Antrian Aksi ({done}/{total} Pet Siap)',
  petTeamQueueRuleTip: 'Aturan Antrian: Bertahan & Pulih jalan duluan (perisai -50% DMG 1 ronde), lalu Serang/Spesial bergantian!',
  petTeamActiveUnitPrompt: 'Pilih Aksi untuk {name} (Slot #{slot})',
  petTeamTargetLabel: 'Target Monster:',
  petTeamIntentAttack: '⚔️ Akan Serang',
  petTeamIntentSpecial: '🔥 Akan Jurus',
  petTeamIntentDefend: '🛡️ Akan Bertahan',
  petTeamActionQueuedAtk: '⚔️ Serang → {target}',
  petTeamActionQueuedSpc: '🔥 Spesial → {target}',
  petTeamActionQueuedDef: '🛡️ Bertahan (+15% HP)',
  petTeamExecuteBtn: '🚀 Jalankan Antrian Aksi Tim!',
  petTeamExecutingBtn: 'Menjalankan Antrian Aksi...',
  petTeamUndoBtn: 'Ubah Antrian',
  petTeamWonBanner: '🏆 Tim Pet Menang! +{xp} XP & +{coins} Koin masuk ke {mainPet}!',
  petTeamLostBanner: '💀 Semua pet tim tumbang kali ini. Atur ulang strategi & coba lagi!',
  petTeamBackBtn: 'Kembali ke Hub',
  petTeamKoBadge: '💀 Tumbang',
};

const en: Translations = {
  appName: 'SSM',
  appSubtitle: 'Sapa Sapa Messenger',
  appTagline: 'Safe Greetings with PIN & QR',
  loadingConnection: 'Setting up secure connection and your PIN...',
  close: 'Close',
  cancel: 'Cancel',
  save: 'Save',
  saving: 'Saving...',
  savingProfile: 'Saving profile...',
  delete: 'Delete',
  reply: 'Reply',
  search: 'Search',
  searching: 'Searching...',
  online: 'Online',
  offline: 'Offline',
  connecting: 'Connecting...',
  yesterday: 'Yesterday',
  justNow: 'Just now',
  minutesAgo: '{n}m ago',
  hoursAgo: '{n}h ago',
  processing: 'Processing...',
  copied: 'Copied!',
  ssmUserFallback: 'SSM User',

  errConnectionTitle: 'SSM Connection Interrupted',
  errFirestorePermission:
    'Access denied by Firestore security rules. Please ensure your account is active and authorized.',
  errGenericApp: 'An application error occurred.',
  errReloadApp: 'Reload Application',

  authFirebaseBannerTitle: 'Firebase Configuration Guide (src/firebase.js)',
  authFirebaseBannerBodyPrefix:
    'Firebase configuration is currently using manual placeholders. Open',
  authFirebaseBannerBodyMid: 'and replace with your Firebase project credentials, then enable',
  authFirebaseBannerBodySuffix: 'Authentication (Email/Password) and Firestore Database.',
  authFeaturePinTitle: 'Unique 10-Character PIN',
  authFeaturePinDesc:
    'Automatically generated and collision-checked for quick, private identification.',
  authFeatureQrTitle: 'Instant QR Scan',
  authFeatureQrDesc:
    'Add contacts simply by pointing your camera at a friend’s QR card.',
  authFeaturePrivacyTitle: 'Email Privacy Protected',
  authFeaturePrivacyDesc:
    'Other contacts only see your display name, about status, and SSM PIN.',
  authHeroDesc:
    'Connect in real time without sharing your personal phone number. Every account gets a unique 10-character PIN and personal QR code.',
  authFooterTag: 'PIN & QR Messenger',
  authModeAria: 'Authentication Mode',
  authTabLogin: 'Sign In',
  authTabRegister: 'Create New Account',
  authDisplayNameLabel: 'Display Name',
  authDisplayNamePlaceholder: 'Example: Alex Mercer',
  authEmailLabel: 'Email',
  authEmailPlaceholder: 'name@email.com',
  authPasswordLabel: 'Password',
  authPasswordHint: '(min. 6 characters)',
  authPasswordPlaceholder: 'Minimum 6 characters',
  authPasswordRecoveryHintLabel: 'Hints / Recovery Keyword',
  authPasswordRecoveryHintPlaceholder: 'Example: First pet name / birth city',
  authPasswordRecoveryHintHelper:
    'Enter a personal clue so you can view it via Show Hints if you forget your password when signing in.',
  authShowHintsBtn: 'Show Hints',
  authHideHintsBtn: 'Hide Hints',
  authShowHintsLoading: 'Looking up hints...',
  authShowHintsResultTitle: 'Password Hints',
  authShowHintsNeedEmail: 'Please enter your account email first to view your hints.',
  authShowHintsNotFound: 'No password hints saved for this email yet.',
  authShowHintsError: 'Unable to load hints right now. Please try again.',
  authShowPassword: 'Show password',
  authHidePassword: 'Hide password',
  authSubmitLogin: 'Sign In to SSM',
  authSubmitRegister: 'Register & Generate Unique PIN',
  authErrPlaceholderConfig:
    'Firebase configuration in src/firebase.js still uses placeholders. Complete your Firebase project credentials first.',
  authErrEmailRequired: 'Please enter your email address.',
  authErrPasswordMin: 'Password must be at least 6 characters.',
  authErrDisplayNameRequired: 'Display name is required.',
  authErrOperationNotAllowed:
    'Email/Password sign-in is not enabled in Firebase Console (Authentication -> Sign-in method).',
  authErrEmailInUse: 'This email is already registered. Please sign in instead.',
  authErrInvalidEmail: 'Invalid email address format.',
  authErrWeakPassword: 'Password must be at least 6 characters.',
  authErrInvalidCredential: 'Incorrect email or password. Please check your credentials.',
  authErrTooManyRequests:
    'Too many sign-in attempts. Please wait a moment before trying again.',
  authErrGeneric: 'An error occurred during authentication.',

  openMyProfile: 'Open My Profile',
  myPinAndQr: 'My PIN & QR Code',
  addContactOrScanQr: 'Add Contact / Scan QR',
  logout: 'Sign Out',
  searchChatsPlaceholder: 'Search chats or PIN...',
  clearSearch: 'Clear search',
  noChatsFound: 'No chats found',
  noChatsYet: 'No conversations yet',
  tryOtherKeyword: 'Try another display name or 10-character PIN.',
  addFriendHint:
    'Add a friend using their 10-character PIN or scan their QR Code to start chatting.',
  storiesTitle: '24h Stories',
  addStoryLabel: 'Add Story',
  myStoryLabel: 'My Story',
  blockedBadge: 'Blocked',

  storyCreateTitle: 'Create Text Story',
  storyPlaceholder: 'Write a quick status update...',
  storyPickColor: 'Choose background color',
  storyShareBtn: 'Share Story',
  storySharingBtn: 'Sharing...',
  storyEmptyErr: 'Please enter some text for your story.',
  storyCreateErr: 'Failed to share story. Please try again.',
  storyDeleteConfirm: 'Delete this story?',
  storyDeleteLabel: 'Delete story',
  storyPrevLabel: 'Previous story',
  storyNextLabel: 'Next story',

  profileTitle: 'Profile & Settings',
  profileAndPin: 'Profile & My PIN',
  closeProfile: 'Close My Profile',
  closeDrawer: 'Close Panel',
  defaultAbout: 'Available on SSM!',
  changeProfilePhoto: 'Change profile photo',
  changePhoto: 'Change profile photo',
  photoHint: 'Tap the camera icon to update your profile photo (automatically compressed).',
  chooseImageFile: 'Please select a valid image file.',
  photoUpdating: 'Compressing & saving photo...',
  photoUpdated: 'Profile photo updated.',
  photoUpdatedSuccess: 'Profile photo updated successfully.',
  photoUpdateErr: 'Failed to update profile photo.',
  photoUploadFailed: 'Failed to upload profile photo.',
  pinQrCardTitle: 'PIN & QR Code Card',
  myPinLabel: 'My PIN',
  pin10CharLabel: '10-Character SSM PIN',
  copyPin: 'Copy PIN',
  copiedPin: 'Copied!',
  qrShareHint: 'Share your PIN or QR Code so friends can add you.',
  displayNameLabel: 'Display Name',
  aboutLabel: 'About / Status',
  aboutStatusLabel: 'About / Status',
  displayNameRequired: 'Display name cannot be empty.',
  profileSaved: 'Profile updated successfully.',
  profileUpdatedSuccess: 'Profile updated successfully.',
  profileSaveErr: 'Failed to save profile.',
  profileUpdateFailed: 'Failed to update profile.',
  saveChanges: 'Save Changes',
  languageSectionTitle: 'App Language',
  languageSectionDesc: 'Choose the interface language or follow your device settings.',
  languageLabel: 'Interface Language',
  languageAutoOption: 'Follow Device Language (Auto)',
  languageIdOption: 'Bahasa Indonesia',
  languageEnOption: 'English',
  indonesian: 'Bahasa Indonesia',
  english: 'English',
  blockedUsersTitle: 'Blocked Users',
  blockedUsersEmpty: 'No blocked users yet.',
  noBlockedUsers: 'No blocked users yet.',
  unblockBtn: 'Unblock',
  unblock: 'Unblock',
  unblockingBtn: 'Unblocking...',
  userUnblocked: 'User unblocked.',
  unblockFailed: 'Failed to unblock user.',
  privacySettingsTitle: 'Privacy Settings',
  hideFromRadarTitle: 'Hide Me from Radar',
  hideFromRadarActiveDesc:
    'Active: your location & profile do not appear in 25 KM radar search.',
  hideFromRadarInactiveDesc:
    'Inactive: you can be discovered within a 25 KM radius when radar is active.',
  hiddenBtn: 'Hidden',
  hideBtn: 'Hide',
  radarHiddenSuccess: 'Your location is hidden from 25 KM radar search.',
  radarVisibleSuccess: 'You are visible again on the 25 KM radar.',
  errGpsUnsupported: 'This device does not support GPS / Geolocation.',
  errGpsPermission: 'Location permission denied. Enable GPS to appear on radar.',
  errGpsRetrieve: 'Failed to retrieve GPS location.',
  errRadarUpdate: 'Failed to update radar settings.',
  privateEmailTitle: 'Registered Email (Private)',
  privateEmailNote: 'Your email is never shared with other users.',
  pushStatusTitle: 'Push Notification Status (FCM)',
  pushNotifTitle: 'Push Notification Status',
  pushStatusActive: 'Active — Device is ready for background notifications.',
  pushStatusWebActive: 'Active — Browser notifications are ready.',
  pushStatusAppMintActive: 'AppMint Push Active — Subscribed to FCM Topic.',
  pushStatusRegistering: 'Registering Service Worker & fetching FCM token...',
  pushStatusError: 'Failed to enable Push Notification:',
  pushStatusFailed: 'Failed to enable Push Notification.',
  pushStatusIdle: 'Not registered in this session yet.',
  pushStatusRetryBtn: 'Retry Token Registration',
  retryPushBtn: 'Retry',
  pushStatusTokenLabel: 'Device Token:',
  pushDebugTitle: 'Push Debug Info',
  pushDebugBridgeLabel: 'Bridge Status:',
  pushDebugKeysLabel: 'Native AppMint Functions:',
  pushDebugRegisteredLabel: 'pushRegistered Status:',
  pushDebugTopicLabel: 'Active FCM Topic:',
  pushDebugFirestoreLabel: 'Firestore fcmToken Status:',
  pushDebugUserObject: 'window.WebToApk.getPushUser():',
  pushDebugYes: 'Detected (WebToApk)',
  pushDebugNo: 'None',
  pushDebugSaved: 'Saved',
  pushDebugEmpty: 'Empty',
  testNativeNotifBtn: 'Test Native Notification',
  dangerZoneTitle: 'Danger Zone',
  deleteAccountBtn: 'Delete Account Permanently',
  deleteAccountPermanent: 'Delete Account Permanently',
  deleteAccountDesc:
    'Deleting your account permanently removes your profile and login access.',
  deleteModalTitle: 'Delete Account Permanently?',
  deleteAccountTitle: 'Delete Account Permanently?',
  deleteModalWarning:
    'This action cannot be undone. Your profile, SSM PIN, and active stories will be permanently removed. Enter your password to confirm.',
  deleteAccountWarning:
    'This action cannot be undone. Your profile, SSM PIN, and active stories will be permanently removed. Enter your password to confirm.',
  deleteModalPasswordLabel: 'Confirm Password',
  currentPasswordLabel: 'Current Password',
  deleteModalPasswordPlaceholder: 'Enter your account password',
  enterPasswordPlaceholder: 'Enter your account password',
  deleteModalConfirmBtn: 'Yes, Delete My Account',
  confirmDeleteAccount: 'Yes, Delete My Account',
  deleteModalDeleting: 'Deleting Account...',
  deletingAccount: 'Deleting Account...',
  deleteModalPasswordRequired: 'Please enter your password to confirm.',
  enterPasswordConfirm: 'Please enter your password to confirm.',
  deleteModalWrongPassword: 'Incorrect password. Please try again.',
  wrongPasswordError: 'Incorrect password. Please try again.',
  recentLoginRequired: 'Recent sign-in is required. Please sign in again and try.',
  deleteModalFailed: 'Failed to delete account. Please try again.',
  deleteAccountFailed: 'Failed to delete account. Please try again.',

  closeModal: 'Close modal',
  tabInputPin: 'Enter PIN',
  tabScanQr: 'Scan QR',
  enterFriendPinLabel: 'Enter Friend’s 10-Character PIN',
  yourPinLabel: 'Your PIN:',
  openCameraProgress: 'Opening rear camera...',
  pointCameraHint: 'Point the camera at your friend’s SSM QR Card.',
  chooseQrImage: 'Choose QR Image',
  startChatBtn: 'Start Chat',
  openingChatBtn: 'Opening Chat...',
  errInvalidPinFormat:
    'Enter a valid 10-character SSM PIN (uppercase A-Z & digits 2-9, excluding O, 0, I, 1).',
  errOwnPin: 'This is your own PIN. Enter a friend’s PIN to start chatting.',
  errPinNotFound: 'No user found with PIN {pin}.',
  errAddSelf: 'You cannot add yourself as a contact.',
  errSearchUserFailed: 'Failed to search user.',
  errCameraPermission:
    'Camera permission denied. Enable camera access in browser settings or upload a QR image below.',
  errCameraNotFound:
    'Rear camera not found on this device. You can upload a QR image or enter the PIN manually.',
  errCameraGeneric:
    'Camera could not be opened in this environment. Upload a QR image or use the Enter PIN tab.',
  errQrInvalidPin: 'The QR image does not contain a valid 10-character SSM PIN.',
  errQrNotReadable:
    'Could not read a QR code from that image. Make sure it is clear and uncropped.',
  errStartChatFailed: 'Failed to start chat.',

  welcomeTitle: 'SSM — Sapa Sapa Messenger',
  welcomeDesc:
    'Select a conversation on the left or add a new friend using their 10-character PIN and QR scanner.',
  yourSsmPin: 'Your SSM PIN',
  backToChats: 'Back to chat list',
  lastSeenTodayAt: 'Last seen today at {time}',
  lastSeenDateAt: 'Last seen {date}, {time}',
  chatConnectedTitle: 'Connected via SSM PIN',
  chatConnectedDesc:
    'Send text messages, compressed photos, or share your current location.',
  closeAlert: 'Dismiss alert',
  replyingTo: 'Replying to {name}',
  cancelReply: 'Cancel reply',
  sendPhotoTitle: 'Send Photo',
  shareLocationTitle: 'Share Location',
  typeMessagePlaceholder: 'Type a message...',
  sendMessageAria: 'Send message',
  closePhotoPreview: 'Close photo preview',
  photoFullAlt: 'Full size photo',
  moreOptionsAria: 'More chat options',
  blockUserBtn: 'Block User',
  unblockUserBtn: 'Unblock User',
  blockedBannerText: 'You have blocked this user. Tap to unblock',
  blockedNotifBlocked: 'User blocked.',
  errSendFailed: 'Failed to send message.',
  errPhotoFailed: 'Failed to process or send photo.',
  errGeoUnsupported: 'Your browser does not support GPS location.',
  errShareLocationFailed: 'Failed to share location.',
  errLocationPermissionDenied:
    'Location permission denied. Enable location access in your browser to share location.',
  errLocationUnavailable: 'GPS location is unavailable right now. Please try again later.',
  errDeleteMessageFailed: 'Failed to delete message.',
  errBlockActionFailed: 'Failed to update block status.',
  msgOptionsAria: 'Message options',
  msgDeletedText: '🚫 This message was deleted',
  msgSharedLocation: 'Shared Location',
  msgOpenMaps: 'Open in Google Maps',
  msgPhotoAlt: 'Photo attachment',
  msgReadStatus: 'Read',
  msgSentStatus: 'Sent',
  notifNewMessageTitle: 'New Message',
  notifNewMessageBody: 'Sent a new message',
  gameArenaTitle: 'SSM Game Arena',
  tabTicTacToe: 'Tic-Tac-Toe',
  tabSnakesLadders: 'Snakes & Ladders',
  tabMemory: 'Memory Match',
  lobbyTitle: 'Game Lobby',
  botEasy: 'Easy Bot',
  botHard: 'Hard Bot',
  playVsBot: 'Play vs Bot',
  playSolo: 'Play Solo',
  playSoloSnakes: 'Snakes & Ladders 100 Cells',
  playMemoryLevel: 'Level {n}',
  incomingGameInvites: 'Incoming Game Invites',
  accept: 'Accept',
  decline: 'Decline',
  rematch: 'Play Again',
  exit: 'Exit',
  backToLobby: 'Back to Lobby',
  youWin: 'You Win!',
  botWin: 'Bot Wins!',
  draw: "It's a Draw!",
  yourTurn: 'Your Turn',
  waitingOpponent: 'Waiting for opponent...',
  diceRoll: 'Roll Dice',
  rolling: 'Rolling...',
  memoryScore: 'Memory Score',
  memoryWrong: 'Wrong',
  memoryPairs: 'Pairs',
  memoryGameOver: 'Out of mistakes! (Game Over)',
  memoryLevelWon: 'Level Completed!',
  memoryAllCleared: '🎉 Congrats! All 5 Levels Cleared!',
  myPetTitle: 'My Pet & Mini Games',
  tabCare: 'Care',
  tabTrain: 'Training',
  tabBattle: 'Pet Battle',
  tabFriends: 'Friends',
  feed: 'Feed',
  play: 'Play',
  shop: 'Shop',
  customize: 'Customize',
  expedition: 'Expedition',
  missions: 'Daily Missions',
  hungerLabel: 'Hunger',
  happinessLabel: 'Happiness',
  levelLabel: 'Level',
  coinsLabel: 'Coins',
  expLabel: 'XP',
  visitFriend: 'Visit & Pet',
  alreadyVisited: '✓ Visited',
  noFriendPet: 'Your friend does not have a pet yet',
  wildMonster: 'Battle Wild Monster',
  standardAttack: 'Standard Attack',
  defendHeal: 'Defend & Heal',
  runnerGameTitle: 'Pet Running Training',
  timingGameTitle: 'Quick Reflex Training',
  petCareTab: 'Care',
  petTrainTab: 'Training',
  petBattleTab: 'Pet Battle',
  petFriendsTab: 'Friends',
  feedPetBtn: 'Feed Pet',
  playPetBtn: 'Play with Pet',
  shopTitle: 'Accessory Shop',
  customizeTitle: 'Customize Pet',
  expeditionTitle: 'Pet Expedition',
  dailyMissionsTitle: 'Daily Missions',
  wildMonsterArena: 'Battle Wild Monster',
  inviteFriendBattle: 'Challenge Friend',
  petCareHeaderDesc: 'Feed, pet, and care for your beloved pet.',
  petExpeditionDesc: 'Send your pet on wilderness expeditions to collect XP & Coins.',
  petStartExpedition: 'Start Expedition (30 Mins)',
  petClaimExpedition: 'Claim Expedition Rewards (+25 XP)',
  petExpeditionRunning: 'Expedition in progress...',
  petExpeditionReady: 'Expedition rewards ready to claim!',
  petTrainHeaderTitle: 'Training & Daily Missions',
  petTrainHeaderDesc: 'Improve your pet abilities through mini-games and daily tasks.',
  runnerGameDesc: 'Run agilely avoiding rocks and obstacles.',
  runnerPlayBtn: 'Play Running Training',
  timingGameDesc: 'Stop the needle in the green zone for Crit buff.',
  timingPlayBtn: 'Play Reflex Training',
  dailyMissionsHeader: 'Daily Missions',
  claimBtn: 'Claim',
  claimedBtn: '✓ Claimed',
  bonusMissionTitle: 'All Missions Bonus (+50 XP & +50 Coins)',
  petBattleHeaderTitle: 'Real-Time Pet Battle',
  petBattleHeaderDesc: 'Battle wild monsters or challenge online friends.',
  wildMonsterDesc: 'Battle leveled wild monsters to test your pet strength.',
  wildMonsterBtn: 'Battle Wild Monster (5/day)',
  friendBattleInvites: 'Incoming Pet Battle Invites',
  visitFriendsHeaderTitle: 'Visit Friend Pets',
  visitFriendsHeaderDesc: 'Pet your friends’ pets to earn daily bonus XP.',
  noFriendsYetPet: 'No Friends Yet',
  shopModalTitle: 'Central Shop',
  buyAndEquip: 'Buy & Equip',
  equipped: '✓ Equipped',
  owned: 'Owned',
  customizeModalTitle: 'Customize Pet & Name',
  petNameLabel: 'Pet Name',
  petSpeciesLabel: 'Pet Species',
  runnerBack: 'Back',
  runnerSurviving: 'Surviving',
  runnerFinished: 'Finished!',
  runnerWonTitle: 'Running Training Successful!',
  runnerWonDesc: '{name} survived 20s · +10 XP & +5 Coins',
  runnerCrashedTitle: 'Oops, Hit an Obstacle!',
  runnerRetry: 'Try Again',
  runnerJumpBtn: 'Jump! (Tap or Press Space)',
  runnerBackToMission: 'Back to Training & Missions',
  timingBack: 'Back',
  timingAttempt: 'Attempt',
  timingInstruction: 'Stop the needle right in the green zone!',
  timingSuccessMsg: 'Bullseye! {name} gained +10 XP & +5% Crit Chance!',
  timingFailedMsg: 'All 3 attempts missed. Let’s try again!',
  timingHit: 'Hit!',
  timingMiss: 'Miss',
  timingActive: 'Active',
  timingReady: 'Ready',
  timingFocusBtn: 'Focus Move! (Tap / Space)',
  timingRetry: 'Try Again',
  timingBackToMission: 'Back to Training & Missions',

  youLabel: 'You',
  chatBtn: 'Chat',
  openingBtn: 'Opening...',
  openGameArenaAria: 'SSM Game Arena',
  openGameArenaTitle: 'Game Arena',
  pendingGameInvitesAria: '{n} incoming game invites',
  pendingPetInvitesAria: '{n} incoming Pet Battle invites',
  petNeedsAttentionAria: 'My Pet needs attention',
  myPetLabel: 'My Pet',
  myPetWithName: 'My Pet: {name}',
  nearbyUsersAria: 'Nearby Users (25 KM Radius)',
  nearbyUsersTitle: 'Nearby Users (25 KM)',
  searchFriendsPlaceholder: 'Search saved friends...',
  tabChatsCount: 'Chats ({n})',
  tabFriendsCount: 'Friends ({n})',
  contactFallbackName: 'SSM Contact',
  friendRequestsTitle: 'Friend Requests',
  acceptFriendRequestAria: 'Accept friend request',
  declineFriendRequestAria: 'Decline friend request',
  friendsListCount: 'Friends List ({n})',
  noFriendsFoundTitle: 'No friends found',
  noFriendsSavedTitle: 'No saved friends yet',
  tryOtherNameOrPin: 'Try searching with another name or PIN.',
  addFriendViaMenuHint: 'Add friends via the Add Contact menu using PIN or QR scan.',
  removeFriendAria: 'Remove {name} from friends',
  removeFromFriends: 'Remove Friend',
  deleteChatTitle: 'Delete Chat',
  deleteChatConfirmDesc:
    'Are you sure you want to delete this chat history from your device? The chat on the other person’s device will remain intact.',
  deleting: 'Deleting...',
  viewMyPinQr: 'View My PIN & QR',
  photoLabel: '📷 Photo',
  alreadyFriends: 'Already Friends',
  acceptFriendRequestBtn: 'Accept Friend Request',
  friendRequestPending: 'Request Sent (Pending)',
  sendingRequest: 'Sending...',
  addFriendBtn: 'Add Friend',
  errAcceptFriendFailed: 'Failed to accept friend request.',
  errSendFriendFailed: 'Failed to send friend request.',
  pinLocationHintPrefix: 'Your SSM PIN is available in the',
  pinLocationHintBold: 'Profile & QR',
  errReadImageFile: 'Failed to read image file.',
  errInvalidImageFormat: 'Invalid image format.',
  errCanvasUnsupported: 'Canvas is not supported by this browser.',
  inviteBannerPetBattle: 'Pet Battle invite from {name}',
  inviteBannerSnakes: 'Snakes & Ladders invite from {name}',
  inviteBannerTicTacToe: 'Tic-Tac-Toe game invite from {name}',
  inviteBannerMiniChess: 'SSM Mini Chess invite from {name}',
  gameMiniChessSubTitle: 'SSM Mini Chess (6x6 · Waiting Room)',
  gameMiniChessCardSub: '6x6 · Bot / Friend · Top 2',

  nearbyTitle: 'Nearby Users (25 KM)',
  nearbySubtitle: 'Find SSM users around you',
  nearbyLocationHidden: 'Location hidden from radar',
  nearbyRadarActiveCoords: 'Radar active ({lat}, {lng})',
  nearbyDetectingGps: 'Detecting GPS location...',
  nearbyHideTitle: 'Hide my location from radar',
  nearbyShowTitle: 'Show my location on radar',
  nearbyShowBtn: 'Show',
  nearbyScanBtn: 'Scan',
  nearbyScanning: 'Scanning users within 25 KM...',
  nearbyFetchingGps: 'Fetching device GPS coordinates',
  nearbyEmptyTitle: 'No users found within 25 KM',
  nearbyEmptyDesc:
    'Other users will appear here after they open Nearby Users and enable their location.',
  nearbyPinHidden: 'PIN hidden',
  nearbyAlreadyFriendsTitle: 'Already Friends',
  nearbyRequestSentTitle: 'Request Sent',
  nearbyAddFriendTitle: 'Add Friend',
  nearbyChatReqSentTitle: 'Chat Request Sent',
  nearbyPending: 'Pending',
  nearbyOpenChatTitle: 'Open Chat',
  nearbyAcceptChatTitle: 'Accept Chat Request',
  nearbySendChatReqTitle: 'Send Chat Request',
  nearbyAcceptChatBtn: 'Accept Chat',
  nearbyReqChatBtn: 'Req Chat',
  nearbyChatReqModalTitle: 'Chat Request to {name}',
  nearbyChatReqModalDescPrefix:
    'Since you are not friends yet, send a chat request first. The chat will open after',
  nearbyChatReqModalDescSuffix: 'accepts it.',
  nearbyChatReqPlaceholder: 'Write a short greeting...',
  nearbySendRequestBtn: 'Send Request',
  nearbyDefaultGreeting: 'Hi {name}, can we chat on SSM?',
  nearbyErrLoadFailed: 'Failed to load nearby users.',
  nearbyErrHideFailed: 'Failed to hide location.',
  nearbyErrAcceptChat: 'Failed to accept chat request.',
  nearbyErrChatAlreadySent: 'Chat request already sent. Waiting for approval.',
  nearbyErrSendChat: 'Failed to send chat request.',
  nearbyErrFriendReq: 'Failed to process friend request.',

  gameSoundOnTitle: 'Sound On',
  gameSoundOffTitle: 'Sound Off',
  gameSoundMuteAria: 'Mute game sound',
  gameSoundUnmuteAria: 'Unmute game sound',
  gameArenaCloseAria: 'Close Game Arena',
  gameArenaHeaderTemplate: '{name} Arena',
  gameSoloModeTemplate: '{name} Solo',
  gameSnakesSoloTitle: 'Snakes & Ladders (100 Cells)',
  gameCoinRewardToast: '+{coins} Coins for {pet}!',
  gameErrSendInvite: 'Failed to send invite.',
  gameErrCancelInvite: 'Failed to cancel invite.',
  gameErrAcceptInvite: 'Failed to accept invite.',
  gameErrDeclineInvite: 'Failed to decline invite.',
  gameErrSendMove: 'Failed to send move.',
  gameErrRematch: 'Failed to start rematch.',
  gameErrExitArena: 'Failed to exit arena.',
  gameOpponentLeft: '{name} has left the game',
  gameOpponentWon: '{name} Wins!',
  gameYourTurnSymbol: 'Your Turn ({symbol})',
  gameOpponentTurn: "{name}'s Turn",
  gameBotTurn: '{bot} is thinking...',
  gamePlayerX: 'Player X',
  gamePlayerO: 'Player O',
  gameBoardCellAria: 'Cell {n}: {val}',
  gameBoardCellEmpty: 'Empty',
  gameScoreWin: 'Win {n}',
  gameScoreDraw: 'Draw {n}',
  gameScoreLose: 'Lose {n}',
  memoryWrongProgress: 'Wrong: {wrong} / {max}',
  memoryPairsProgress: '{matched} / {total} Pairs',
  memoryMatchHint: 'Match {total} pairs (max {max} mistakes)',
  memoryCardOpenAria: 'Card {n}: {symbol}',
  memoryCardClosedAria: 'Card {n}: Face down',
  memoryRetryLevel: 'Retry This Level',
  memoryNextLevel: 'Next Level',
  memoryRestartLevel1: 'Play Again from Level 1',
  gameIncomingInvitesCount: 'Incoming Game Invites ({n})',
  gameSnakesSubTitle: 'Real-Time 100-Cell Snakes & Ladders',
  gameTttSubTitle: 'Real-Time 3x3 Tic-Tac-Toe',
  gameWaitingInvite: 'Waiting for {name} to accept {game} invite...',
  gameCancelInviteBtn: 'Cancel',
  gameSec1Title: '01. Snakes & Ladders (100 Cells)',
  gameSnakesVsBotTitle: 'Snakes & Ladders vs Bot (100 Cells)',
  gameSnakesVsBotDesc:
    'Entry {fee} Coins · Win +{reward} Coins · 10 Items (+5..+50) & 5 Mines · Max 10x/day',
  gamePlaySnakesVsBotBtn: 'Play Snakes & Ladders vs Bot',
  gameSec2Title: '02. Tic-Tac-Toe',
  gameVsBotSoloTitle: 'Battle Bot (Solo Mode)',
  gameVsBotSoloDesc: 'Quick offline match against SSM AI',
  gameDiffEasy: 'Easy',
  gameDiffHard: 'Hard',
  gameStartPlayBtn: 'Start Game',
  gameMultiSectionTitle: 'Play Together (Invite Online Friend)',
  gameMultiSectionDesc: 'Choose a game and invite an online friend',
  gameModeSnakesChip: '🪜 Snakes & Ladders (+30)',
  gameModeTttChip: '⭕ Tic-Tac-Toe',
  gameNoOnlineFriends:
    'No friends are online right now. Invite a friend online or play vs Bot first!',
  gameWaitingStatus: 'Waiting...',
  gameInvitingStatus: 'Inviting...',
  gameInvitePlayBtn: 'Invite',
  gameSec3Title: '03. Memory Match (Card Pairing)',
  gameMemoryCardTitle: 'Memory Match / Pairing (Solo Mode)',
  gameMemoryCardDesc: 'Current progress: Level {level} / 5 · Max 30% mistakes',
  gameStartMemoryBtn: 'Start Memory Match',
  gameChooseHint: 'Tap a game icon to open play modes & settings',
  gameBackAllGames: 'All Games',
  gameTileSoloOnline: 'Solo · Online',
  gameTileSoloLevels: 'Solo · Lv. 1–5',
  gameInviteThisGameDesc: 'Invite an online friend for a real-time match',
  gameSelectLevelLabel: 'Select Game Level',
  gameLevelOptionDetail: '{pairs} card pairs · Max {max} mistakes',
  gameMemoryTileSub: 'Solo · {n}/5 left',
  gameMemoryDailyQuota: '{remaining}/{max} left today',
  gameMemoryDailyLimitReached: 'Daily Quota Used (0/{max})',
  gameMemoryDailyLimitError:
    'Today\'s Memory Match limit reached (max {max}x per day). Come back tomorrow!',
  gameMemoryLevelLockedError:
    'Level {n} is locked. Complete Level {prev} first!',
  gameMemoryLockedHint: 'Locked · Clear Lv.{prev} first',
  gameMemoryRewardBadge: 'Reward +{coins} Coins',
  gameMemoryLevelRewardDetail:
    '{pairs} pairs · Max {max} mistakes · Reward +{coins} Pet Coins',
  gameMemoryLevelWonReward:
    '🎉 Great! Level {level} Completed (+{coins} Pet Coins)! Next level unlocked.',
  gameMemoryAllClearedReward:
    '🏆 Amazing! All 5 Levels Cleared! Reward +{coins} Pet Coins!',
  slDiceAriaVal: 'Dice rolled {n}',
  slDiceAriaReady: 'Dice ready to roll',
  slCellLabel: 'Cell {n} / 100',
  slStartHint: 'Your turn! Press "Roll Dice" to start.',
  slSoloPassLog: 'Time up ({sec}s)! Turn passed straight to Bot to roll the dice.',
  slMultiPassLog: '{actor} passed the turn after {sec}s timeout.',
  slMultiStartHint: 'Match started! Reach cell 100 first.',
  slMultiYouWon: '🎉 You Reached Cell 100 First!',
  slYourTurnRoll: 'Your Turn to Roll the Dice!',
  slWaitingRoll: 'Waiting for {name} to roll...',
  slRollingDice: 'Rolling Dice...',
  slBotMoving: 'Bot Moving...',
  slYouPos: 'You: {n}',
  slBotPos: 'Bot: {n}',
  slSoloWon: '🎉 Congrats! You Reached Cell 100!',
  slSoloBotWon: 'Bot Reached Cell 100 First!',
  slYourTurnP1: 'Your Turn (P1)',
  slBotTurnBanner: 'SSM Bot Turn...',
  slRolledDice: '{actor} rolled {dice} ({from} → {landed})',
  slBouncedTo: ' bounced back to {n}',
  slClimbedLadder: ' 🪜 climbed ladder to {n}!',
  slBittenSnake: ' 🐍 slid down snake to {n}!',
  slBumpedOther: ' 💥 knocked {victim} back to Cell 1!',
  slSteppingStatus: 'Stepping...',
  slDailyBotQuota: 'Bot limit: {remaining}/{max} left today',
  slDailyBotLimitReached: 'Daily Bot Quota Used (0/{max})',
  slDailyBotLimitError:
    'Today\'s Snakes & Ladders vs Bot limit reached (max {max}x per day). Invite an online friend to play!',
  slBotRematchCount: '{label} ({remaining}/{max})',
  gameSnakesTileSub: 'Bot {n}/10 · Online',
  slInsufficientCoinsError:
    'Not enough Pet Coins! You need {fee} Coins to play Snakes & Ladders vs Bot.',
  slInsufficientCoinsBtn: 'Need {fee} Coins to Play',
  slPlayBotWithFeeBtn: 'Play vs Bot (-{fee} Coins)',
  slRematchWithFeeBtn: '{label} (-{fee} Coins · {remaining}/{max})',
  slTreasureFoundLog: ' 🎁 found hidden coin item +{coins}!',
  slBombHitLog: ' 💣 hit a hidden mine ({coins} Coins)!',
  slTreasureFxTitle: 'Yay! Hidden Coin Bonus!',
  slBombFxTitle: 'Kaboom! Hit a Silly Mine!',
  slCoinDeltaNegToast: '💥 -{coins} Coins from {pet} (mine)!',
  slHiddenProgressLabel: '🎁 {items}/10 · 💣 {bombs}/5 · 🪙 {coins}',

  petCoinsDisplay: '{n} Coins',
  petSoundMuteAria: 'Mute pet sound',
  petSoundUnmuteAria: 'Unmute pet sound',
  petCloseAria: 'Close My Pet',
  petNavAria: 'My Pet feature navigation',
  petIncomingBanner: '⚔️ {name} challenged you to a Pet Battle! ({count})',
  petViewBtn: 'View →',
  petExpeditionBadge: 'Explore {time}',
  petSwitchHabitatAria: 'Switch habitat scene (Current: {label})',
  petSwitchHabitatTitle: 'Click to switch scene (Current: {label})',
  petSadBubble: "I'm hungry / need to play!",
  petHungryFullBubble: "I'm already completely full! 🐾",
  petFedBubble: 'Yum yum! +5 XP 🍖',
  petHappyFullBubble: "I've had enough playtime! 😸",
  petPlayedBubble: 'Yay! So fun! +5 XP 🎾',
  petStatHunger: 'Hunger',
  petStatHappiness: 'Happiness',
  petFeedTitleFull: 'Already full (100%)',
  petFeedTitleGain: '+25% Hunger & +5 XP (-10 Coins)',
  petFeedBtnFull: '🍖 Full (100%)',
  petFeedBtnAction: '🍖 Feed (-10 Coins)',
  petPlayTitleFull: 'Already happy (100%)',
  petPlayTitleGain: '+20% Happiness & +5 XP (-5 Coins)',
  petPlayBtnFull: '🎾 Happy (100%)',
  petPlayBtnAction: '🎾 Pet / Play (-5 Coins)',
  petExpTitle: 'Wild Expedition (30 Mins)',
  petExpSchedule: 'Morning 05:00–14:59 · Afternoon 15:00–23:59 WIB',
  petExpUsedToday: '{n}/2 Today',
  petExpClaimBtn: '🎁 Claim Expedition (+25 XP & +15 Coins)',
  petExpRunningLabel: 'Exploring the Wild...',
  petExpOpensMorning: '🧭 Morning Session Opens at 05:00 WIB',
  petExpQuotaFull: '🧭 Daily Expedition Quota Reached (2/2)',
  petExpSessionDoneMorning: '🧭 Morning Done — Wait for Afternoon',
  petExpSessionDoneAfternoon: '🧭 Afternoon Done — Come Back Tomorrow',
  petExpStartBtn: '🧭 Start Expedition (30 Mins)',
  petExpStartedBubble: 'Heading out on an expedition! 🧭',
  petExpReturnedBubble: 'Back with treasure! +25 XP 🎁',
  petExpClaimToast: 'Expedition claimed: +25 XP & +15 Coins!',
  petExpClaimLevelUpToast: '+25 XP & +15 Coins · {name} Leveled up to Lv.{level}! 🎉',
  petShopBtn: 'Central Shop',
  petCustomizeBtn: 'Name / Species',
  petCritBuffActive: 'Active Buff: +{n}% Crit Chance',
  petNextBattleLabel: 'Next Pet Battle',
  petTrainHeader: 'Daily Pet Training (15 Min Cooldown)',
  petRunnerCardTitle: 'Obstacle Run',
  petRunnerCardDescPrefix: 'Survive 20s to earn',
  petRunnerCardReward: '+10 XP & +5 Coins',
  petRunnerQuotaFull: 'Daily Run Quota Reached (0/3)',
  petRunnerStartBtn: '🏃 Start Obstacle Run ({n}/3)',
  petTimingCardTitle: 'Skill Timing (Timing Bar)',
  petTimingCardDescPrefix: 'Stop in green zone:',
  petTimingCardReward: '+10 XP & +5% Crit',
  petTimingQuotaFull: 'Daily Timing Quota Reached (0/3)',
  petTimingStartBtn: '🎯 Start Timing Training ({n}/3)',
  petCooldownLabel: 'Cooldown {time}',
  petMissionsSectionTitle: 'Pet Daily Missions',
  petMissionsResetHint: 'Resets daily',
  petMissionRewardLine: 'Reward: +{xp} XP & +{coins} Coins',
  petMissionProgressBtn: 'In Progress',
  petMissionClaimIconBtn: '🎁 Claim',
  petBonusClaimedBtn: '✓ All Missions Bonus (+50 XP & +50 Coins) Claimed',
  petBonusClaimBtn: 'Claim All Missions Bonus (+50 XP & +50 Coins)',
  petRunnerDoneToast: 'Obstacle Run completed: +10 XP & +5 Coins!',
  petRunnerLevelUpToast: '+10 XP & +5 Coins · {name} Leveled up to Lv.{level}! 🎉',
  petTimingDoneToast: 'Skill Focused! +10 XP & +5% Crit Chance active!',
  petTimingLevelUpToast: '+10 XP & +5% Crit Chance · {name} Leveled up to Lv.{level}! 🎉',
  petMissionClaimedToast: 'Mission claimed: +{xp} XP & +{coins} Coins!',
  petMissionClaimedLevelUpToast: 'Mission claimed (+{xp} XP & +{coins} Coins) · Leveled up to Lv.{level}! 🎉',
  petBonusClaimedToast: 'All Missions Bonus claimed: +50 XP & +50 Coins!',
  petBonusClaimedLevelUpToast: 'All Missions Bonus (+50 XP & +50 Coins) · {name} Leveled up to Lv.{level}! 🎉',
  petBattleHubTitle: 'Pet Battle Arena',
  petDailyMonsterCounter: 'Daily Monsters: {n}/{max}',
  petIncomingDuelCount: 'Incoming Pet Battle Invites ({n})',
  petIncomingDuelFrom: 'Pet Battle invite from {name}',
  petIncomingDuelReward: 'Win: +30 XP & +25 Coins',
  petOutgoingDuelWaiting: 'Waiting for {name} to accept Pet Battle invite...',
  petWildMonsterCardTitle: 'Battle Wild Monster (Solo Bot)',
  petFitBonusBadge: 'Fit! +15% ATK 🔥',
  petWildMonsterRulePrefix: 'Monsters have +10% higher HP. Win rewards',
  petWildMonsterRuleReward: '+15 XP & +15 Coins',
  petWildMonsterRuleLimit: '(max 5x/day).',
  petWildMonsterRemainingBtn: 'Battle Wild Monster ({n}/5 left today)',
  petWildMonsterEmptyBtn: 'Daily Monster Quota Reached (0/5 today)',
  petWildMonsterQuotaErr:
    'Daily Wild Monster quota (5/5) is used up. Try again tomorrow or challenge an online friend!',
  petInviteFriendTitle: 'Challenge Friend to Pet Battle',
  petInviteFriendDescPrefix: 'Real-time duel rewards',
  petInviteFriendDescReward: '+30 XP & +25 Coins',
  petNoOnlineFriends:
    'No friends are online right now. Battle Wild Monsters while waiting for friends!',
  petInviteDuelBtn: 'Challenge',
  petBattleRewardToast: '+{xp} XP & +{coins} Coins for {name}!',
  petBattleRewardLevelUpToast: '+{xp} XP & +{coins} Coins · {name} Leveled up to Lv.{level}! 🎉',
  petMonsterAppeared: '{monster} appeared! Get ready, {pet}!',
  petDuelStarted: 'Pet Battle started!',
  petWildMonsterOwner: 'Wild Monster',
  petRematchCount: 'Battle Again ({n}/5)',
  petRematchQuotaEmpty: 'Daily Quota Reached (0/5)',
  petErrSendDuel: 'Failed to send Pet Battle invite.',
  petErrCancelDuel: 'Failed to cancel invite.',
  petErrAcceptDuel: 'Failed to accept Pet Battle invite.',
  petErrDeclineDuel: 'Failed to decline invite.',
  petErrSendBattleAction: 'Failed to send battle action.',
  petErrRematchDuel: 'Failed to start rematch.',
  petErrExitDuel: 'Failed to leave battle.',
  petFriendsRefreshAria: 'Refresh friend pets',
  petFriendsPetHint: 'Pet friends’ pets (+10 XP, max 1x per friend/day)',
  petHeartBubble: 'Pet!',
  petGreetToast: '+10 XP! You visited & petted {pet}',
  petGreetLevelUpToast: '+10 XP visiting {pet} · {myPet} Leveled up to Lv.{level}! 🎉',
  petGreetBanner: '{myPet} greets & pets {friendPet} ({friendName})!',
  petNoFriendsDesc: 'Add friends using PIN or QR Code to visit their pets!',
  petVisitActionBtn: '👋 Visit & Pet (+10 XP)',
  petVisitingBtn: 'Visiting...',
  petNoPetBtn: 'No Pet Yet',
  petNoPetToast: 'Your friend does not have a pet to visit yet',
  petShopCloseAria: 'Close Central Shop',
  petShopWearing: 'Wearing: {item}',
  petShopNotWearing: 'No accessory equipped',
  petShopPreviewHint: 'Visible in habitat & when friends visit!',
  petShopPrice: 'Price: {price} Coins',
  petShopUnequipBtn: 'Unequip',
  petShopEquipBtn: 'Equip',
  petShopBuyBtn: 'Buy ({price})',
  petShopNotEnoughCoins: 'Not enough coins (need {price} Coins)',
  petShopUnequippedBubble: 'Took off {item}~',
  petShopEquippedBubble: 'Yay! Equipped {item}! {emoji}',
  petShopBoughtBubble: 'Awesome! New {item}! {emoji}',
  petShopBoughtToast: 'Purchased & equipped {item} (-{price} Coins)!',
  petCustomizeHeader: 'Customize My Pet',
  petCustomizeCloseAria: 'Close pet settings',
  petCustomizeNameLabel: 'Pet Name',
  petCustomizeNamePlaceholder: 'Example: Mochi',
  petCustomizeSpeciesLabel: 'Choose Pet Species (Evolves at Lv.1, Lv.3, Lv.5+)',
  petCustomizeSavedBubble: "Hi! I'm {name}! 🎉",
  petBattleDefendingTitle: 'Defending (-50% Damage)',
  petBattleDefendingAria: 'Defending',
  petBattleOpponentLeft: '{name} left the battle arena',
  petBattlePetWonStatus: '{name} Won the Duel! 🏆',
  petBattlePetAheadStatus: '{name} Leads the Duel!',
  petBattleEnemyPreparing: '{name} is preparing to attack...',
  petBattleYourPetTurn: "{name}'s Turn — Choose Action!",
  petBattleWaitingOpponent: "Waiting for {name}'s turn...",
  petBattleDefaultLog: 'Battle started! Choose your first move.',
  petBattleOpponentExitedBanner: '{name} left the battle',
  petBattleWonBanner: '🎉 {name} Won! Amazing job!',
  petBattleLostBanner: 'Aww, {name} lost this time. Try again!',
  petBattleSpecialCooldown: 'Cooldown ({n})',
  runnerStageAria: 'Obstacle Run Arena, tap to jump',

  bossRaidCardTitle: 'Daily Boss Monster',
  bossRaidScheduleLabel: 'Spawns daily 18:00–20:00 WIB · Max 5 Pets',
  bossRaidLiveBadge: 'LIVE NOW',
  bossRaidClearedBadge: 'BOSS DEFEATED',
  bossRaidClosedBadge: '18:00–20:00 WIB',
  bossRaidSlotsLabel: '{n}/5 Players',
  bossRaidOpenArenaBtn: '⚔️ Enter Boss Raid ({n}/5)',
  bossRaidViewLeaderboardBtn: '🏆 View Leaderboard & Schedule',
  bossRaidClaimReadyBtn: '🎁 Claim Raid Reward Now!',
  bossRaidArenaTitle: 'Daily Boss Raid',
  bossRaidBackBtn: 'Back',
  bossRaidLevelTag: 'BOSS LV. {level}',
  bossRaidMaxLevelCleared: 'All Bosses (Lv.1–5) Defeated!',
  bossRaidHpScaleHint: 'Lv.1: 20,000 · Lv.2: 40,000 · Lv.3: 60,000 · Lv.4: 75,000 · Lv.5: 100,000 HP',
  bossRaidOpensIn: 'Starts in {time}',
  bossRaidEndsIn: 'Ends in {time}',
  bossRaidEndedNotice: 'Today’s Raid period (18:00–20:00 WIB) has ended.',
  bossRaidNotOpenYetNotice: 'Boss Monster spawns daily from 18:00–20:00 WIB. Prepare your pet!',
  bossRaidWaitingFirstHit: 'Boss Lv.1 (20,000 HP) is ready! Be the first attacker.',
  bossRaidMysteryBossTitle: 'Random Boss Monster Awaits',
  bossRaidMysteryBossDesc: 'A random boss spawns when the raid opens at 18:00 WIB (max 5 attackers).',
  bossRaidFullNotice: 'Today’s Raid is full (5/5 players). You can still watch the live leaderboard.',
  bossRaidAttackBtn: '⚔️ Attack Boss',
  bossRaidSpecialBtn: '🔥 {skill}',
  bossRaidCooldownSec: 'Wait {s}s',
  bossRaidLastHitLog: '{pet} used {move}: -{dmg} DMG{crit}',
  bossRaidDefeatedNextLevelToast: '💥 Boss Lv.{prev} defeated! Boss Lv.{next} ({hp} HP) appeared!',
  bossRaidClearedAllToast: '🏆 Amazing! All Bosses up to Lv.5 (100,000 HP) have been defeated!',
  bossRaidLeaderboardTitle: 'Raid Damage Leaderboard',
  bossRaidLeaderboardEmpty: 'No pets have attacked the Boss today yet.',
  bossRaidDamageLabel: '{dmg} DMG',
  bossRaidAttacksCount: '{n} hits',
  bossRaidRewardTierHint: 'Every participating pet earns Coins & XP scaled by damage rank.',
  bossRaidRewardPair: '+{coins} Coins · +{xp} XP',
  bossRaidClaimTitle: 'Raid Reward Ready (Rank #{rank})',
  bossRaidClaimDesc: 'Based on your total damage in this Boss Raid:',
  bossRaidClaimBtn: '🎁 Claim +{coins} Coins & +{xp} XP',
  bossRaidClaimingBtn: 'Claiming...',
  bossRaidClaimedDone: '✓ Raid Reward claimed (+{coins} Coins & +{xp} XP)',
  bossRaidClaimToast: 'Boss Raid Reward (#{rank}): +{coins} Coins & +{xp} XP!',
  bossRaidClaimLevelUpToast: 'Boss Raid Reward (#{rank}): +{coins} Coins & +{xp} XP · {name} Leveled up to Lv.{level}! 🎉',
  bossRaidErrClosed: 'Raid is only open from 18:00–20:00 WIB.',
  bossRaidErrFull: 'Today’s Raid is full (maximum 5 players).',
  bossRaidErrCleared: 'All Boss Monsters today have been defeated!',
  bossRaidErrGeneric: 'Failed to process Boss Raid action.',
  bossRaidErrPetKo: 'Your pet has already fallen in this raid period (1x chance per period).',
  bossRaidPendingYesterdayNotice: 'You have an unclaimed Boss Raid reward ({date})!',
  bossRaidViewYesterdayBtn: 'Claim Reward',
  bossRaidDefendBtn: '🛡️ Defend & Heal',
  bossRaidRageLabel: 'Boss Rage',
  bossRaidMegaReadyAlert: '⚠️ MEGA ATTACK READY!',
  bossRaidShieldActive: '🛡️ Shield (-65% DMG)',
  bossRaidPetKoStatus: '💀 Pet fell this period — Accumulated {dmg} DMG stays recorded for your reward.',
  bossRaidPetKoToast: '💀 {pet} fell to the Boss! Accumulated attack damage remains on the leaderboard.',
  bossRaidDeadBadge: '💀 Fallen',
  bossRaidDefendToast: '🛡️ {pet} raised a shield & healed ({hp}/{maxHp} HP)!',
  bossRaidBossAttackLogBasic: '💥 Boss countered {target} with {move}: -{dmg} HP{blocked}',
  bossRaidBossAttackLogSpecial: '🔥 Boss Special Attack on {target} ({move}): -{dmg} HP{blocked}',
  bossRaidBossAttackLogMega: '☄️ Boss MEGA ATTACK on {target} ({move}): -{dmg} HP{blocked}',
  bossRaidBlockedTag: ' (shielded)',
  bossRaidTierBasicBadge: 'Basic Attack',
  bossRaidTierSpecialBadge: 'Special Attack',
  bossRaidTierMegaBadge: 'MEGA ATTACK',

  petShopTabAccessories: '🏷️ Accessories',
  petShopTabEggs: '🥚 Pet Eggs',
  petShopTabMore: '✨ More',
  petShopEggCardTitle: 'Mystery Pet Egg',
  petShopEggCardDesc: 'Hatches in 24 hours into 1 of 10 exclusive rare animals!',
  petShopEggPriceTag: 'Price: 500 Coins · Hatch Time: 24 Hours',
  petShopEggOwnedLabel: 'Eggs in Bag: {n}',
  petShopEggIncubatingNote: 'Incubator active ({time}). Extra eggs are stored in your bag.',
  petShopEggBuyBtn: '🥚 Buy Egg (500 Coins)',
  petShopEggPoolTitle: '10 Mystery Rare Animals (Hidden)',
  petShopEggPoolDesc: 'Species & names are hidden for suspense—revealed only when your egg hatches!',
  petShopMoreTitle: 'Upcoming Central Shop Items',
  petShopMoreDesc: 'New categories like special pet treats, themed outfits, and boosters are coming soon!',
  petShopEggBoughtIncubatingToast: '🥚 Egg bought (-500 Coins) & 24h incubation started!',
  petShopEggBoughtBagToast: '🥚 Egg bought (-500 Coins) & saved to your egg bag!',
  petHatcheryTitle: 'Egg Hatchery & Pet Collection',
  petHatcheryHint: 'Buy eggs (500 Coins) in Central Shop · Hatches in 24h',
  petHatcheryBagCount: '{n} Egg(s) in Bag',
  petHatcheryIncubatingTitle: 'Egg Incubating',
  petHatcheryRemaining: 'Time remaining: {time}',
  petHatcheryReadyTitle: 'Egg Ready to Hatch!',
  petHatcheryReadyDesc: '24-hour incubation complete! Tap to reveal your new random pet.',
  petHatcheryHatchBtn: '🐣 Hatch Egg Now!',
  petHatcheryStartIncubateBtn: '🔥 Start Incubation (24h)',
  petHatcheryNoEggHint: 'No eggs yet. Buy one in Central Shop (500 Coins) to grow your squad & unlock Team Battle!',
  petHatchedToast: '🎉 Congrats! Your egg hatched into {name} ({species})!',
  petRosterTitle: 'Owned Pets ({n})',
  petRosterMainRuleHint: 'Only 1 Main Pet is active: all Training & Coins go to your selected Main Pet.',
  petMainBadge: '★ Main Pet',
  petEggOriginBadge: '🥚 Hatched',
  petStarterOriginBadge: '🐾 Starter',
  petSetMainBtn: 'Set as Main Pet',
  petSwitchedMainToast: '★ {name} is now your Main Pet!',
  petCustomizeEggSpeciesLocked: 'Egg-hatched exclusive pet (species is fixed, name can be edited).',
  petTeamBattleTitle: 'Team Battle (2–3 Pets)',
  petTeamBattleLockedHint: 'Hatch at least 1 egg (own min. 2 Pets) to unlock Team Battle (max 3 Pets)!',
  petTeamBattleDesc: 'Plan an Attack, Special, or Defend queue for 2–3 Pets. XP & Coin rewards go to your Main Pet!',
  petTeamBattleSelectHint: 'Pick 2–3 Pets for battle ({n}/3 selected):',
  petTeamBattleReward2: '2v2 Win: +20 XP & +25 Coins to Main Pet',
  petTeamBattleReward3: '3v3 Win: +30 XP & +35 Coins to Main Pet',
  petTeamBattleStartBtn: '⚔️ Start Team Battle ({n}v{n})',
  petTeamBattleQuotaCount: 'Daily Team: {n}/{max}',
  petTeamBattleQuotaFull: 'Daily Team Battle Quota Used (0/5)',
  petTeamArenaTitle: 'Team Battle Arena',
  petTeamRoundLabel: 'Round {n}',
  petTeamPlanTitle: 'Plan Action Queue ({done}/{total} Pets Ready)',
  petTeamQueueRuleTip: 'Queue Rule: Defend & Heal resolves first (-50% DMG shield for the round), then alternating Attacks/Specials!',
  petTeamActiveUnitPrompt: 'Choose Action for {name} (Slot #{slot})',
  petTeamTargetLabel: 'Target Monster:',
  petTeamIntentAttack: '⚔️ Will Attack',
  petTeamIntentSpecial: '🔥 Will Special',
  petTeamIntentDefend: '🛡️ Will Defend',
  petTeamActionQueuedAtk: '⚔️ Attack → {target}',
  petTeamActionQueuedSpc: '🔥 Special → {target}',
  petTeamActionQueuedDef: '🛡️ Defend (+15% HP)',
  petTeamExecuteBtn: '🚀 Execute Team Action Queue!',
  petTeamExecutingBtn: 'Executing Action Queue...',
  petTeamUndoBtn: 'Edit Queue',
  petTeamWonBanner: '🏆 Pet Team Won! +{xp} XP & +{coins} Coins awarded to {mainPet}!',
  petTeamLostBanner: '💀 Your team fell this time. Adjust your queue & try again!',
  petTeamBackBtn: 'Back to Hub',
  petTeamKoBadge: '💀 KO',
};

export const TRANSLATIONS: Record<AppLanguage, Translations> = { id, en };

const STORAGE_KEY = 'ssm_language_pref';

export function detectDeviceLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'id';
  const lang = (navigator.language || '').toLowerCase();
  return lang.startsWith('id') ? 'id' : 'en';
}

export function getSavedLanguagePreference(): LanguagePreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'id' || saved === 'en' || saved === 'auto') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

export function saveLanguagePreference(pref: LanguagePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // Ignore storage access errors
  }
}

export function resolveEffectiveLanguage(pref: LanguagePreference): AppLanguage {
  return pref === 'auto' ? detectDeviceLanguage() : pref;
}