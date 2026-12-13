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
  X,
} from 'lucide-react';
import type { PinDirectoryEntry, UserProfile } from '../types/chat';
import {
  DEMO_SAMPLE_CONTACTS,
  demoCreateOrOpenChat,
  demoSearchUserByPin,
} from '../services/demoService';
import { createOrOpenChat, searchUserByPin } from '../services/ssmService';
import { isValidPinFormat, normalizePinInput } from '../utils/pinUtils';
import { Avatar } from './Avatar';

interface AddContactModalProps {
  isOpen: boolean;
  isDemoMode: boolean;
  currentUser: UserProfile;
  onClose: () => void;
  onChatStarted: (chatId: string) => void;
}

type ModalTab = 'pin' | 'scan';

export const AddContactModal: React.FC<AddContactModalProps> = ({
  isOpen,
  isDemoMode,
  currentUser,
  onClose,
  onChatStarted,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('pin');
  const [pinInput, setPinInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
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
        setErrorMsg('Masukkan 10 karakter PIN SSM yang valid (huruf kapital A-Z & angka 2-9, tanpa O, 0, I, 1).');
        return;
      }

      if (normalized === currentUser.pin) {
        setErrorMsg('Ini adalah PIN milik Anda sendiri. Masukkan PIN teman untuk memulai obrolan.');
        return;
      }

      setSearching(true);
      try {
        const result = isDemoMode
          ? demoSearchUserByPin(normalized)
          : await searchUserByPin(normalized);
        if (!result) {
          setErrorMsg(`Pengguna dengan PIN ${normalized} tidak ditemukan.`);
        } else if (result.uid === currentUser.uid) {
          setErrorMsg('Anda tidak dapat menambahkan diri sendiri sebagai kontak.');
        } else {
          setFoundContact(result);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal mencari pengguna.');
      } finally {
        setSearching(false);
      }
    },
    [currentUser.pin, currentUser.uid, isDemoMode]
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
      // Wait briefly for the DOM container to mount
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
              setCameraError(`QR terbaca ("${decodedText.slice(0, 20)}"), namun bukan PIN SSM 10 karakter yang valid.`);
              return;
            }
            // Valid 10-character PIN scanned: stop camera immediately, fill PIN, and search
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
          setCameraError(
            'Izin kamera ditolak. Aktifkan akses kamera di pengaturan peramban Anda atau unggah gambar QR di bawah.'
          );
        } else if (msg.toLowerCase().includes('notfound') || msg.toLowerCase().includes('no camera')) {
          setCameraError(
            'Kamera belakang tidak ditemukan pada perangkat ini. Anda dapat mengunggah gambar kode QR atau memasukkan PIN secara manual.'
          );
        } else {
          setCameraError(
            'Kamera tidak dapat dibuka pada lingkungan ini. Gunakan unggah gambar QR atau tab Input PIN.'
          );
        }
        setCameraActive(false);
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      void stopCamera();
    };
  }, [activeTab, executePinSearch, isOpen, stopCamera]);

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
        setCameraError('Gambar QR tidak berisi PIN SSM 10 karakter yang valid.');
        return;
      }
      setPinInput(cleaned);
      setActiveTab('pin');
      void executePinSearch(cleaned);
    } catch {
      setCameraError('Kode QR tidak terbaca dari gambar tersebut. Pastikan gambar jelas dan tidak terpotong.');
    }
  };

  const handleStartChat = async () => {
    if (!foundContact) return;
    setStartingChat(true);
    setErrorMsg(null);
    try {
      const chatId = isDemoMode
        ? demoCreateOrOpenChat(currentUser, foundContact)
        : await createOrOpenChat(currentUser, foundContact);
      onChatStarted(chatId);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulai obrolan.');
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
              Tambah Kontak / Scan QR
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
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
              <span>Input PIN</span>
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
              <span>Pindai QR</span>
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
                  Masukkan 10 Karakter PIN Teman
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
                    <span>{searching ? 'Cari...' : 'Cari'}</span>
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-[#667781]">
                  PIN Anda: <span className="font-mono-pin font-semibold text-[#111B21]">{currentUser.pin}</span>
                </p>
                {isDemoMode && (
                  <p className="mt-1 text-xs text-[#008069]">
                    PIN kontak demo untuk dicoba:{' '}
                    <button
                      type="button"
                      onClick={() => {
                        const samplePin = DEMO_SAMPLE_CONTACTS[1].pin;
                        setPinInput(samplePin);
                        void executePinSearch(samplePin);
                      }}
                      className="font-mono-pin font-semibold underline cursor-pointer"
                    >
                      {DEMO_SAMPLE_CONTACTS[1].pin}
                    </button>{' '}
                    ({DEMO_SAMPLE_CONTACTS[1].displayName})
                  </p>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-[#111B21] min-h-[250px] flex items-center justify-center">
                <div id={scannerRegionId} className="w-full" />
                {!cameraActive && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 text-xs gap-2 p-4 text-center">
                    <Camera className="w-7 h-7 text-[#25D366]" />
                    <span>Membuka kamera belakang...</span>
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
                <p className="text-xs text-[#667781]">
                  Arahkan kamera ke Kartu QR SSM teman.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D1D7DB] text-xs font-semibold text-[#111B21] hover:bg-[#F0F2F5] transition-colors cursor-pointer shrink-0 min-h-[40px]"
                >
                  <ImageUp className="w-3.5 h-3.5 text-[#008069]" />
                  <span>Pilih Gambar QR</span>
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

          {foundContact && (
            <div className="rounded-2xl border border-[#D1E7DD] bg-[#F4FBF7] p-4 space-y-3.5">
              <div className="flex items-center gap-3">
                <Avatar
                  name={foundContact.displayName}
                  color={foundContact.avatarColor}
                  size="md"
                  isOnline={foundContact.isOnline}
                  showOnlineIndicator
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-sm font-bold text-[#111B21] truncate">
                    {foundContact.displayName}
                  </h3>
                  <p className="text-xs text-[#54656F] truncate">
                    {foundContact.about || 'Ada di SSM!'}
                  </p>
                  <p className="font-mono-pin text-xs font-semibold text-[#008069] mt-0.5">
                    PIN: {foundContact.pin}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartChat}
                disabled={startingChat}
                className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px]"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{startingChat ? 'Membuka Obrolan...' : 'Mulai Chat'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
