import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertCircle,
  Camera,
  ImageUp,
  KeyRound,
  MessageSquarePlus,
  QrCode,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { Check, Clock } from 'lucide-react';
import type { FriendRequest, PinDirectoryEntry, UserProfile } from '../types/chat';
import {
  acceptFriendRequest,
  createOrOpenChat,
  searchUserByPin,
  sendFriendRequest,
} from '../services/ssmService';
import { isValidPinFormat, normalizePinInput } from '../utils/pinUtils';
import { useTranslation } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';

interface AddContactModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  incomingFriendRequests: FriendRequest[];
  outgoingFriendRequests: FriendRequest[];
  onClose: () => void;
  onChatStarted: (chatId: string) => void;
}

type ModalTab = 'pin' | 'scan';

export const AddContactModal: React.FC<AddContactModalProps> = ({
  isOpen,
  currentUser,
  incomingFriendRequests,
  outgoingFriendRequests,
  onClose,
  onChatStarted,
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<ModalTab>('pin');
  const [pinInput, setPinInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const [addingFriend, setAddingFriend] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [foundContact, setFoundContact] = useState<PinDirectoryEntry | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerRegionId = 'ssm-qr-reader-region';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (instance) {
      scannerRef.current = null;
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
      } catch {
        // Ignore stop errors if already stopped
      }
      try {
        instance.clear();
      } catch {
        // Ignore clear errors
      }
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setPinInput('');
      setFoundContact(null);
      setErrorMsg(null);
      setCameraError(null);
      setActiveTab('pin');
    }
  }, [isOpen, stopCamera]);

  const executePinSearch = useCallback(
    async (rawPin: string) => {
      const normalized = normalizePinInput(rawPin);
      setErrorMsg(null);
      setFoundContact(null);

      if (!isValidPinFormat(normalized)) {
        setErrorMsg(t.errInvalidPinFormat);
        return;
      }

      if (normalized === currentUser.pin) {
        setErrorMsg(t.errOwnPin);
        return;
      }

      setSearching(true);
      try {
        const result = await searchUserByPin(normalized);
        if (!result) {
          setErrorMsg(t.errPinNotFound.replace('{pin}', normalized));
        } else if (result.uid === currentUser.uid) {
          setErrorMsg(t.errAddSelf);
        } else {
          setFoundContact(result);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : t.errSearchUserFailed);
      } finally {
        setSearching(false);
      }
    },
    [currentUser.pin, currentUser.uid, t]
  );

  // Start / stop rear camera when switching to Scan QR tab
  useEffect(() => {
    if (!isOpen || activeTab !== 'scan') {
      stopCamera();
      return;
    }

    let cancelled = false;
    setCameraError(null);

    const startScanner = async () => {
      await new Promise((r) => window.setTimeout(r, 120));
      if (cancelled) return;

      const container = document.getElementById(scannerRegionId);
      if (!container) return;

      try {
        const html5Qr = new Html5Qrcode(scannerRegionId);
        scannerRef.current = html5Qr;

        await html5Qr.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
            aspectRatio: 1,
          },
          async (decodedText) => {
            const cleaned = normalizePinInput(decodedText);
            if (!isValidPinFormat(cleaned)) {
              setCameraError(t.errQrInvalidPin);
              return;
            }
            await stopCamera();
            setPinInput(cleaned);
            setActiveTab('pin');
            void executePinSearch(cleaned);
          },
          () => {
            // Ignore per-frame decode misses
          }
        );

        if (!cancelled) {
          setCameraActive(true);
        } else {
          await stopCamera();
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('notallowed')) {
          setCameraError(t.errCameraPermission);
        } else if (msg.toLowerCase().includes('notfound') || msg.toLowerCase().includes('no camera')) {
          setCameraError(t.errCameraNotFound);
        } else {
          setCameraError(t.errCameraGeneric);
        }
        setCameraActive(false);
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      void stopCamera();
    };
  }, [activeTab, executePinSearch, isOpen, stopCamera, t]);

  if (!isOpen) return null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executePinSearch(pinInput);
  };

  const handleScanImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCameraError(null);
    await stopCamera();
    try {
      const fileScanner = new Html5Qrcode('ssm-qr-file-temp');
      const decoded = await fileScanner.scanFile(file, true);
      fileScanner.clear();
      const cleaned = normalizePinInput(decoded);
      if (!isValidPinFormat(cleaned)) {
        setCameraError(t.errQrInvalidPin);
        return;
      }
      setPinInput(cleaned);
      setActiveTab('pin');
      void executePinSearch(cleaned);
    } catch {
      setCameraError(t.errQrNotReadable);
    }
  };

  const handleStartChat = async () => {
    if (!foundContact) return;
    setStartingChat(true);
    setErrorMsg(null);
    try {
      const chatId = await createOrOpenChat(currentUser, foundContact);
      onChatStarted(chatId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.errStartChatFailed);
    } finally {
      setStartingChat(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tambah-kontak-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl border border-black/5 overflow-hidden">
        {/* Header */}
        <div className="bg-[#008069] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5" />
            <h2 id="tambah-kontak-title" className="font-display text-base font-semibold">
              {t.addContactOrScanQr}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModal}
            className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="p-4 pb-0">
          <div className="grid grid-cols-2 p-1 bg-[#F0F2F5] rounded-xl" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pin'}
              onClick={() => {
                setActiveTab('pin');
                setCameraError(null);
              }}
              className={`py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px] whitespace-nowrap ${
                activeTab === 'pin'
                  ? 'bg-white text-[#008069] shadow-xs'
                  : 'text-[#54656F] hover:text-[#111B21]'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{t.tabInputPin}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'scan'}
              onClick={() => {
                setActiveTab('scan');
                setErrorMsg(null);
              }}
              className={`py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px] whitespace-nowrap ${
                activeTab === 'scan'
                  ? 'bg-white text-[#008069] shadow-xs'
                  : 'text-[#54656F] hover:text-[#111B21]'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>{t.tabScanQr}</span>
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {activeTab === 'pin' ? (
            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="ssm-search-pin"
                  className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
                >
                  {t.enterFriendPinLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="ssm-search-pin"
                    type="text"
                    value={pinInput}
                    onChange={(e) => setPinInput(normalizePinInput(e.target.value))}
                    maxLength={10}
                    placeholder="7A9K2M4X1P"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] font-mono-pin text-base tracking-[0.14em] uppercase text-[#111B21] placeholder:text-[#8696A0] placeholder:tracking-normal focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[46px]"
                  />
                  <button
                    type="submit"
                    disabled={searching || pinInput.length < 10}
                    className="px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#667781] text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed min-h-[46px] shrink-0"
                  >
                    <Search className="w-4 h-4" />
                    <span>{searching ? t.searching : t.search}</span>
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-[#667781]">
                  {t.yourPinLabel}{' '}
                  <span className="font-mono-pin font-semibold text-[#111B21]">
                    {currentUser.pin}
                  </span>
                </p>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-[#111B21] min-h-[250px] flex items-center justify-center">
                <div id={scannerRegionId} className="w-full" />
                {!cameraActive && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 text-xs gap-2 p-4 text-center">
                    <Camera className="w-7 h-7 text-[#25D366]" />
                    <span>{t.openCameraProgress}</span>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <p className="text-xs text-[#667781]">{t.pointCameraHint}</p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D1D7DB] text-xs font-semibold text-[#111B21] hover:bg-[#F0F2F5] transition-colors cursor-pointer shrink-0 min-h-[40px]"
                >
                  <ImageUp className="w-3.5 h-3.5 text-[#008069]" />
                  <span>{t.chooseQrImage}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleScanImageFile}
                  className="hidden"
                />
              </div>
              <div id="ssm-qr-file-temp" className="hidden" />
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {foundContact && (() => {
            const isAlreadyFriend = (currentUser.friends || []).some(
              (f) => f.uid === foundContact.uid
            );
            const outgoingReq = outgoingFriendRequests.find(
              (r) => r.toUid === foundContact.uid && r.status === 'pending'
            );
            const incomingReq = incomingFriendRequests.find(
              (r) => r.fromUid === foundContact.uid && r.status === 'pending'
            );

            return (
              <div className="rounded-2xl border border-[#D1E7DD] bg-[#F4FBF7] p-4 space-y-3.5">
                <div className="flex items-center gap-3">
                  <Avatar
                    name={foundContact.displayName}
                    color={foundContact.avatarColor}
                    photoURL={foundContact.photoURL}
                    size="md"
                    isOnline={foundContact.isOnline}
                    showOnlineIndicator
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-bold text-[#111B21] truncate">
                      {foundContact.displayName}
                    </h3>
                    <p className="text-xs text-[#54656F] truncate">
                      {foundContact.about || t.defaultAbout}
                    </p>
                    <p className="font-mono-pin text-xs font-semibold text-[#008069] mt-0.5">
                      PIN: {foundContact.pin}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  {isAlreadyFriend ? (
                    <button
                      type="button"
                      disabled
                      className="py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 bg-[#D9FDD3] text-[#005C4B] border border-[#008069]/30 cursor-default min-h-[42px]"
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Sudah Berteman</span>
                    </button>
                  ) : incomingReq ? (
                    <button
                      type="button"
                      onClick={async () => {
                        setAddingFriend(true);
                        setErrorMsg(null);
                        try {
                          await acceptFriendRequest(currentUser, incomingReq);
                        } catch (err) {
                          setErrorMsg(
                            err instanceof Error
                              ? err.message
                              : 'Gagal menerima permintaan teman.'
                          );
                        } finally {
                          setAddingFriend(false);
                        }
                      }}
                      disabled={addingFriend}
                      className="py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 bg-[#25D366] hover:bg-[#1FB858] text-white transition-colors cursor-pointer min-h-[42px]"
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      <span>
                        {addingFriend ? 'Memproses...' : 'Terima Permintaan Teman'}
                      </span>
                    </button>
                  ) : outgoingReq ? (
                    <button
                      type="button"
                      disabled
                      className="py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 bg-[#F0F2F5] text-[#54656F] border border-[#D1D7DB] cursor-not-allowed min-h-[42px]"
                    >
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>Permintaan Terkirim (Pending)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        setAddingFriend(true);
                        setErrorMsg(null);
                        try {
                          await sendFriendRequest(currentUser, {
                            uid: foundContact.uid,
                            pin: foundContact.pin,
                            displayName: foundContact.displayName,
                            avatarColor: foundContact.avatarColor,
                            photoURL: foundContact.photoURL ?? null,
                            about: foundContact.about,
                          });
                        } catch (err) {
                          setErrorMsg(
                            err instanceof Error
                              ? err.message
                              : 'Gagal mengirim permintaan teman.'
                          );
                        } finally {
                          setAddingFriend(false);
                        }
                      }}
                      disabled={addingFriend}
                      className="py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[42px] bg-white border border-[#008069] text-[#008069] hover:bg-[#008069]/8"
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>{addingFriend ? 'Mengirim...' : 'Tambahkan Teman'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleStartChat}
                    disabled={startingChat}
                    className="py-2.5 px-3 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[42px]"
                  >
                    <MessageSquarePlus className="w-4 h-4 shrink-0" />
                    <span>{startingChat ? t.openingChatBtn : t.startChatBtn}</span>
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
