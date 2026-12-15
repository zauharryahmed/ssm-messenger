import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Camera,
  Check,
  Copy,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Radar,
  ShieldBan,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { ChatThread, UserProfile } from '../types/chat';
import {
  blockUser,
  permanentlyDeleteAccount,
  unblockUser,
  updateMyNearbyLocation,
  updateProfileDetails,
  updateProfilePhoto,
} from '../services/ssmService';
import type { PushNotificationStatus } from '../utils/pushTokenUtils';
import { useTranslation } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';

interface ProfileDrawerProps {
  isOpen: boolean;
  user: UserProfile;
  chats: ChatThread[];
  pushStatus: PushNotificationStatus;
  onRetryPushSetup: () => void;
  onClose: () => void;
  onProfileUpdated: (updated: Partial<UserProfile>) => void;
  onAccountDeleted: () => void;
}

function compressImageToDataUrl(file: File, maxSize = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak didukung browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const qualities = [0.72, 0.55, 0.4, 0.28];
        for (const q of qualities) {
          const dataUrl = canvas.toDataURL('image/jpeg', q);
          if (dataUrl.length <= 260_000) {
            resolve(dataUrl);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', 0.22));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({
  isOpen,
  user,
  chats,
  pushStatus,
  onRetryPushSetup,
  onClose,
  onProfileUpdated,
  onAccountDeleted,
}) => {
  const { t, language, setPreference } = useTranslation();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [about, setAbout] = useState(user.about);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyBlockedUid, setBusyBlockedUid] = useState<string | null>(null);
  const [hideFromRadar, setHideFromRadar] = useState<boolean>(
    user.lat == null || user.lng == null
  );
  const [savingRadarPrivacy, setSavingRadarPrivacy] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDisplayName(user.displayName);
    setAbout(user.about);
    setHideFromRadar(user.lat == null || user.lng == null);
  }, [user.displayName, user.about, user.lat, user.lng]);

  if (!isOpen) return null;

  const blockedUsers = user.blockedUsers || [];
  const blockedDetailsMap = new Map<string, { name: string; pin: string }>();
  chats.forEach((chat) => {
    const otherUid = chat.participants.find((uid) => uid !== user.uid);
    if (otherUid && blockedUsers.includes(otherUid)) {
      const detail = chat.participantDetails?.[otherUid];
      blockedDetailsMap.set(otherUid, {
        name: detail?.displayName || t.ssmUserFallback,
        pin: detail?.pin || otherUid,
      });
    }
  });

  const handleCopyPin = async () => {
    try {
      await navigator.clipboard.writeText(user.pin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMessage(`${t.myPinLabel}: ${user.pin}`);
    }
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage(t.chooseImageFile);
      return;
    }

    setUploadingPhoto(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const compressedDataUrl = await compressImageToDataUrl(file);
      await updateProfilePhoto(user.uid, user.pin, compressedDataUrl);
      onProfileUpdated({ photoURL: compressedDataUrl });
      setStatusMessage(t.photoUpdatedSuccess);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t.photoUploadFailed
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const updated = await updateProfileDetails(user.uid, user.pin, displayName, about);
      onProfileUpdated(updated);
      setStatusMessage(t.profileUpdatedSuccess);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.profileUpdateFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHideFromRadar = async () => {
    if (savingRadarPrivacy) return;
    setSavingRadarPrivacy(true);
    setStatusMessage(null);
    setErrorMessage(null);
    const nextHidden = !hideFromRadar;
    try {
      if (nextHidden) {
        await updateMyNearbyLocation(user.pin, null);
        onProfileUpdated({ lat: null, lng: null, locationUpdatedAt: null });
        setHideFromRadar(true);
        setStatusMessage(
          language === 'id'
            ? 'Lokasi Anda disembunyikan dari pencarian radar 25 KM.'
            : 'Your location is hidden from 25 KM radar search.'
        );
      } else {
        if (!navigator.geolocation) {
          throw new Error(
            language === 'id'
              ? 'Perangkat ini tidak mendukung GPS / Geolokasi.'
              : 'This device does not support GPS / Geolocation.'
          );
        }
        await new Promise<void>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              try {
                const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                const nowTs = Date.now();
                await updateMyNearbyLocation(user.pin, coords);
                onProfileUpdated({
                  lat: coords.lat,
                  lng: coords.lng,
                  locationUpdatedAt: nowTs,
                });
                setHideFromRadar(false);
                setStatusMessage(
                  language === 'id'
                    ? 'Anda kini kembali tampil di radar 25 KM.'
                    : 'You are visible again on the 25 KM radar.'
                );
                resolve();
              } catch (err) {
                reject(err);
              }
            },
            (geoErr) => {
              reject(
                new Error(
                  geoErr.code === geoErr.PERMISSION_DENIED
                    ? language === 'id'
                      ? 'Izin lokasi ditolak. Aktifkan GPS untuk tampil di radar.'
                      : 'Location permission denied. Enable GPS to appear on radar.'
                    : language === 'id'
                      ? 'Gagal mengambil lokasi GPS.'
                      : 'Failed to retrieve GPS location.'
                )
              );
            },
            { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
          );
        });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : language === 'id'
            ? 'Gagal mengubah pengaturan radar.'
            : 'Failed to update radar settings.'
      );
    } finally {
      setSavingRadarPrivacy(false);
    }
  };

  const handleUnblock = async (targetUid: string) => {
    setBusyBlockedUid(targetUid);
    setErrorMessage(null);
    try {
      await unblockUser(user.uid, targetUid);
      setStatusMessage(t.userUnblocked);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.unblockFailed);
    } finally {
      setBusyBlockedUid(null);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletePassword.trim()) {
      setDeleteError(t.enterPasswordConfirm);
      return;
    }

    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await permanentlyDeleteAccount(user, deletePassword);
      setShowDeleteConfirm(false);
      onAccountDeleted();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setDeleteError(t.wrongPasswordError);
      } else if (code === 'auth/requires-recent-login') {
        setDeleteError(t.recentLoginRequired);
      } else {
        setDeleteError(err instanceof Error ? err.message : t.deleteAccountFailed);
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-start">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-hidden">
        <header className="bg-[#008069] text-white px-4 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeProfile}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="font-display text-lg font-bold">{t.profileAndPin}</h2>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-6 ssm-scroll">
          {/* Avatar & Photo Upload */}
          <div className="flex flex-col items-center text-center">
            <div className="relative group">
              <Avatar
                name={displayName || user.displayName}
                color={user.avatarColor}
                photoURL={user.photoURL}
                size="xl"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                aria-label={t.changePhoto}
                title={t.changePhoto}
                className="w-10 h-10 rounded-full bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white shadow-md border-2 border-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {uploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelected}
                className="hidden"
              />
            </div>
            <p className="text-[11px] text-[#667781] mt-2">{t.photoHint}</p>
            <p className="text-xs text-[#667781] mt-1">{user.email}</p>
          </div>

          {/* PIN & QR Card */}
          <div className="bg-[#F0F2F5] rounded-2xl p-4 border border-[#E2E6E9] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#54656F]">
                  {t.myPinLabel}
                </p>
                <p className="font-mono-pin text-lg font-bold text-[#008069] tracking-wider mt-0.5">
                  {user.pin}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyPin}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7F9F8] border border-[#D1D7DB] text-xs font-semibold text-[#111B21] flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer min-h-[38px]"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#008069]" />
                    <span className="text-[#008069]">{t.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#54656F]" />
                    <span>{t.copyPin}</span>
                  </>
                )}
              </button>
            </div>

            <div className="bg-white rounded-xl p-4 flex flex-col items-center justify-center border border-[#E6ECE9]">
              <QRCodeSVG
                value={user.pin}
                size={156}
                bgColor="#FFFFFF"
                fgColor="#111B21"
                level="M"
              />
              <p className="text-[11px] text-[#667781] mt-2.5 text-center">
                {t.qrShareHint}
              </p>
            </div>
          </div>

          {/* Language Selector Card */}
          <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E2E6E9] space-y-2.5">
            <p className="text-xs font-semibold text-[#111B21]">{t.languageLabel}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPreference('id')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer min-h-[40px] ${
                  language === 'id'
                    ? 'bg-[#008069] text-white border-[#008069]'
                    : 'bg-white text-[#111B21] border-[#D1D7DB] hover:bg-[#F0F2F5]'
                }`}
              >
                {t.indonesian}
              </button>
              <button
                type="button"
                onClick={() => setPreference('en')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer min-h-[40px] ${
                  language === 'en'
                    ? 'bg-[#008069] text-white border-[#008069]'
                    : 'bg-white text-[#111B21] border-[#D1D7DB] hover:bg-[#F0F2F5]'
                }`}
              >
                {t.english}
              </button>
            </div>
          </div>

          {/* Privacy Settings Card (Radar 25 KM + Blocked Users) */}
          <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E2E6E9] space-y-3.5">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#008069]" />
              <p className="text-xs font-bold text-[#111B21]">
                {language === 'id' ? 'Pengaturan Privasi' : 'Privacy Settings'}
              </p>
            </div>

            {/* Menu Pilihan Sembunyikan Saya dari Radar */}
            <div className="bg-white rounded-xl p-3 border border-[#E6ECE9] flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#F0F2F5] text-[#008069] flex items-center justify-center shrink-0 mt-0.5">
                  {hideFromRadar ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Radar className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111B21]">
                    {language === 'id'
                      ? 'Sembunyikan Saya dari Radar'
                      : 'Hide Me from Radar'}
                  </p>
                  <p className="text-[11px] text-[#667781] leading-snug mt-0.5">
                    {hideFromRadar
                      ? language === 'id'
                        ? 'Aktif: lokasi & profil Anda tidak muncul di pencarian radar 25 KM.'
                        : 'Active: your location & profile do not appear in 25 KM radar search.'
                      : language === 'id'
                        ? 'Nonaktif: Anda dapat ditemukan dalam radius 25 KM saat radar aktif.'
                        : 'Inactive: you can be discovered within a 25 KM radius when radar is active.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={hideFromRadar}
                aria-label={
                  language === 'id'
                    ? 'Sembunyikan Saya dari Radar'
                    : 'Hide Me from Radar'
                }
                disabled={savingRadarPrivacy}
                onClick={() => void handleToggleHideFromRadar()}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 min-h-[34px] flex items-center gap-1 ${
                  hideFromRadar
                    ? 'bg-[#008069] hover:bg-[#006B57] text-white'
                    : 'border border-[#D1D7DB] bg-[#F0F2F5] hover:bg-[#E4E7EB] text-[#111B21]'
                }`}
              >
                {savingRadarPrivacy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : hideFromRadar ? (
                  language === 'id' ? 'Disembunyikan' : 'Hidden'
                ) : (
                  language === 'id' ? 'Sembunyikan' : 'Hide'
                )}
              </button>
            </div>

            {/* Blocked Users List */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5">
                <ShieldBan className="w-3.5 h-3.5 text-[#54656F]" />
                <p className="text-xs font-semibold text-[#111B21]">
                  {t.blockedUsersTitle} ({blockedUsers.length})
                </p>
              </div>
              {blockedUsers.length === 0 ? (
                <p className="text-xs text-[#667781]">{t.noBlockedUsers}</p>
              ) : (
                <div className="space-y-2">
                  {blockedUsers.map((bUid) => {
                    const info = blockedDetailsMap.get(bUid) || {
                      name: t.ssmUserFallback,
                      pin: bUid,
                    };
                    return (
                      <div
                        key={bUid}
                        className="bg-white rounded-xl p-2.5 border border-[#E6ECE9] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111B21] truncate">
                            {info.name}
                          </p>
                          <p className="text-[11px] text-[#667781] font-mono-pin truncate">
                            {info.pin}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyBlockedUid === bUid}
                          onClick={() => void handleUnblock(bUid)}
                          className="px-3 py-1.5 rounded-lg bg-[#F0F2F5] hover:bg-[#E4E7EB] text-xs font-semibold text-[#008069] flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{t.unblock}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Push Notification Status Card */}
          <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E2E6E9] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#008069]" />
                <p className="text-xs font-semibold text-[#111B21]">{t.pushNotifTitle}</p>
              </div>
              {pushStatus.state === 'error' && (
                <button
                  type="button"
                  onClick={onRetryPushSetup}
                  className="px-2.5 py-1 rounded-lg bg-[#008069] hover:bg-[#006B57] text-white text-[11px] font-semibold cursor-pointer"
                >
                  {t.retryPushBtn}
                </button>
              )}
            </div>

            {pushStatus.state === 'active' && (
              <p className="text-xs text-[#008069] font-medium">
                {pushStatus.source === 'appmint'
                  ? t.pushStatusAppMintActive
                  : t.pushStatusWebActive}
              </p>
            )}
            {pushStatus.state === 'registering' && (
              <p className="text-xs text-[#54656F]">{t.pushStatusRegistering}</p>
            )}
            {pushStatus.state === 'idle' && (
              <p className="text-xs text-[#667781]">{t.pushStatusIdle}</p>
            )}
            {pushStatus.state === 'error' && (
              <div className="space-y-1">
                <p className="text-xs text-red-600 font-medium">{t.pushStatusFailed}</p>
                {pushStatus.errorDetail && (
                  <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 break-all font-mono-pin">
                    {pushStatus.errorDetail}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Edit Display Name & Status */}
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
              >
                {t.displayNameLabel}
              </label>
              <input
                id="profile-display-name"
                type="text"
                required
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] text-sm text-[#111B21] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-about"
                className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
              >
                {t.aboutStatusLabel}
              </label>
              <textarea
                id="profile-about"
                rows={2}
                maxLength={160}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] text-sm text-[#111B21] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 resize-none"
              />
            </div>

            {statusMessage && (
              <p className="text-xs text-[#008069] font-medium bg-[#E7F6F2] px-3 py-2 rounded-xl">
                {statusMessage}
              </p>
            )}
            {errorMessage && (
              <p className="text-xs text-red-600 font-medium bg-red-50 px-3 py-2 rounded-xl">
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
            >
              {saving ? t.savingProfile : t.saveChanges}
            </button>
          </form>

          {/* Logout & Danger Zone */}
          <div className="pt-4 border-t border-[#E6ECE9] space-y-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl border border-[#D1D7DB] hover:bg-[#F0F2F5] text-sm font-semibold text-[#111B21] flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px]"
            >
              <LogOut className="w-4 h-4 text-[#54656F]" />
              <span>{t.closeDrawer}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeletePassword('');
                setShowDeleteConfirm(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl border border-red-200 bg-red-50/60 hover:bg-red-50 text-sm font-semibold text-red-600 flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px]"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.deleteAccountPermanent}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Permanent Account Deletion Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => !deletingAccount && setShowDeleteConfirm(false)}
          />
          <form
            onSubmit={handleConfirmDeleteAccount}
            className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-red-100 p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#111B21]">
                  {t.deleteAccountTitle}
                </h3>
                <p className="text-xs text-[#54656F] mt-1 leading-relaxed">
                  {t.deleteAccountWarning}
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="delete-account-password"
                className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
              >
                {t.currentPasswordLabel}
              </label>
              <input
                id="delete-account-password"
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder={t.enterPasswordPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] text-sm text-[#111B21] focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 min-h-[44px]"
              />
            </div>

            {deleteError && (
              <p className="text-xs text-red-600 font-medium bg-red-50 px-3 py-2 rounded-xl">
                {deleteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2.5 rounded-xl border border-[#D1D7DB] text-xs font-semibold text-[#111B21] hover:bg-[#F0F2F5] cursor-pointer min-h-[40px]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={deletingAccount}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer min-h-[40px]"
              >
                {deletingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deletingAccount ? t.deletingAccount : t.confirmDeleteAccount}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};