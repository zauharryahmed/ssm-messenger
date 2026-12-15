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
  bonusMissionTitle: 'Bonus Selesai Semua Misi (+30 XP)',
  petBattleHeaderTitle: 'Adu Pet Real-Time',
  petBattleHeaderDesc: 'Lawan monster liar atau tantang pet teman online.',
  wildMonsterDesc: 'Lawan monster liar berlevel untuk uji kekuatan pet.',
  wildMonsterBtn: 'Lawan Monster Liar (5/hari)',
  friendBattleInvites: 'Undangan Adu Pet Masuk',
  visitFriendsHeaderTitle: 'Kunjungi Pet Teman',
  visitFriendsHeaderDesc: 'Elus pet teman untuk mendapatkan XP bonus harian.',
  noFriendsYetPet: 'Belum Ada Teman',
  shopModalTitle: 'Toko Aksesoris Pet',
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
  bonusMissionTitle: 'All Missions Bonus (+30 XP)',
  petBattleHeaderTitle: 'Real-Time Pet Battle',
  petBattleHeaderDesc: 'Battle wild monsters or challenge online friends.',
  wildMonsterDesc: 'Battle leveled wild monsters to test your pet strength.',
  wildMonsterBtn: 'Battle Wild Monster (5/day)',
  friendBattleInvites: 'Incoming Pet Battle Invites',
  visitFriendsHeaderTitle: 'Visit Friend Pets',
  visitFriendsHeaderDesc: 'Pet your friends’ pets to earn daily bonus XP.',
  noFriendsYetPet: 'No Friends Yet',
  shopModalTitle: 'Pet Accessory Shop',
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