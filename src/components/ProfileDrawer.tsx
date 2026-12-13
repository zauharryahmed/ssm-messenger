import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Check, Copy, Mail, Pencil, Save, X } from 'lucide-react';
import type { UserProfile } from '../types/chat';
import { demoUpdateProfileDetails } from '../services/demoService';
import { updateProfileDetails } from '../services/ssmService';
import { Avatar } from './Avatar';

interface ProfileDrawerProps {
  isOpen: boolean;
  isDemoMode: boolean;
  user: UserProfile;
  onClose: () => void;
  onProfileUpdated: (updated: Partial<UserProfile>) => void;
}

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({
  isOpen,
  isDemoMode,
  user,
  onClose,
  onProfileUpdated,
}) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [about, setAbout] = useState(user.about);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(user.displayName);
    setAbout(user.about);
  }, [user.displayName, user.about, isOpen]);

  if (!isOpen) return null;

  const handleCopyPin = async () => {
    try {
      await navigator.clipboard.writeText(user.pin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy method
      const tempInput = document.createElement('input');
      tempInput.value = user.pin;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaveMessage(null);

    if (!displayName.trim()) {
      setErrorMsg('Nama tampilan tidak boleh kosong.');
      return;
    }

    setSaving(true);
    try {
      const updated = isDemoMode
        ? demoUpdateProfileDetails(displayName, about)
        : await updateProfileDetails(user.uid, user.pin, displayName, about);
      onProfileUpdated(updated);
      setSaveMessage('Profil berhasil diperbarui.');
      window.setTimeout(() => setSaveMessage(null), 2600);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  const hasChanges =
    displayName.trim() !== user.displayName || about.trim() !== user.about;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profil-saya-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Left Slide-Over Drawer */}
      <aside className="relative z-10 w-full max-w-[420px] bg-[#F0F2F5] h-full flex flex-col shadow-2xl border-r border-black/10">
        {/* Drawer Header */}
        <header className="bg-[#008069] text-white px-4 pt-6 pb-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Profil Saya"
              className="w-11 h-11 -ml-2 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 id="profil-saya-title" className="font-display text-lg font-semibold">
              Profil Saya
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer md:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto ssm-scroll p-4 space-y-4">
          {/* Avatar Summary */}
          <div className="flex flex-col items-center py-3">
            <Avatar name={user.displayName} color={user.avatarColor} size="xl" />
            <p className="mt-3 font-display text-base font-bold text-[#111B21]">
              {user.displayName}
            </p>
            <p className="text-xs text-[#667781] mt-0.5">{user.about || 'Ada di SSM!'}</p>
          </div>

          {/* Kartu PIN & QR Code */}
          <section className="bg-white rounded-2xl border border-black/5 p-5 shadow-xs text-center">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-bold text-[#111B21]">
                Kartu PIN &amp; QR Code
              </h3>
              <span className="text-xs text-[#667781]">PIN Saya</span>
            </div>

            <div className="inline-flex p-4 rounded-2xl bg-white border border-[#E6ECE9] shadow-2xs">
              <QRCodeSVG
                value={user.pin}
                size={168}
                level="M"
                fgColor="#111B21"
                bgColor="#FFFFFF"
                includeMargin={false}
              />
            </div>

            <div className="mt-4">
              <p className="text-xs text-[#667781] mb-1">PIN SSM 10 Karakter</p>
              <p className="font-mono-pin text-xl font-bold tracking-[0.18em] text-[#008069] select-all">
                {user.pin}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyPin}
              className={`mt-4 w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px] ${
                copied
                  ? 'bg-[#D9FDD3] text-[#005C4B] border border-[#008069]/25'
                  : 'bg-[#008069] hover:bg-[#006B57] text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Salin PIN</span>
                </>
              )}
            </button>
          </section>

          {/* Editable Profile Fields */}
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-black/5 p-5 shadow-xs space-y-4"
          >
            <div>
              <label
                htmlFor="profile-display-name"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#008069] mb-1.5"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Nama Tampilan</span>
              </label>
              <input
                id="profile-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={60}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] text-sm text-[#111B21] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-about"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#008069] mb-1.5"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Info / Status</span>
              </label>
              <input
                id="profile-about"
                type="text"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                maxLength={160}
                placeholder="Ada di SSM!"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] text-sm text-[#111B21] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600 font-medium">{errorMsg}</p>
            )}
            {saveMessage && (
              <p className="text-xs text-[#008069] font-semibold">{saveMessage}</p>
            )}

            <button
              type="submit"
              disabled={saving || !hasChanges}
              className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#667781] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed min-h-[44px]"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
            </button>
          </form>

          {/* Read-only Registered Email */}
          <div className="bg-white rounded-2xl border border-black/5 p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#667781] mb-1">
              <Mail className="w-3.5 h-3.5" />
              <span>Email Terdaftar (Privat)</span>
            </div>
            <p className="text-sm text-[#111B21] break-all">{user.email}</p>
            <p className="text-xs text-[#667781] mt-1">
              Email Anda tidak pernah ditampilkan kepada pengguna lain.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
};
