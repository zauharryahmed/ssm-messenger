import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Bell,
  Camera,
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Mail,
  Pencil,
  RefreshCw,
  Save,
  ShieldOff,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatThread, UserProfile } from '../types/chat';
import {
  permanentlyDeleteAccount,
  unblockUser,
  updateProfileDetails,
  updateProfilePhoto,
} from '../services/ssmService';
import { compressAvatarToBase64 } from '../utils/imageUtils';
import { useTranslation } from '../i18n/LanguageContext';
import type { LanguagePreference } from '../i18n/translations';
import type { PushNotificationStatus } from '../utils/pushTokenUtils';
import { triggerNativeNotification } from '../utils/pushTokenUtils';
import { Avatar } from './Avatar';

interface ProfileDrawerProps {
  isOpen: boolean;
  user: UserProfile;
  chats: ChatThread[];
  pushStatus?: PushNotificationStatus;
  onRetryPushSetup?: () => void;
  onClose: () => void;
  onProfileUpdated: (updated: Partial<UserProfile>) => void;
  onAccountDeleted: () => void;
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
  const { t, preference, setPreference } = useTranslation();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [about, setAbout] = useState(user.about);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const [photoErr, setPhotoErr] = useState<string | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  const [unblockingUid, setUnblockingUid] = useState<string | null>(null);

  const [testNotifStatus, setTestNotifStatus] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(user.displayName);
    setAbout(user.about);
  }, [user.displayName, user.about, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setDeleteModalOpen(false);
      setDeletePassword('');
      setDeleteError(null);
      setShowDeletePassword(false);
    }
  }, [isOpen]);

  const blockedContactList = useMemo(() => {
    const blockedUids = user.blockedUsers || [];
    return blockedUids.map((blockedUid) => {
      for (const chat of chats) {
        const detail = chat.participantDetails?.[blockedUid];
        if (detail) {
          return {
            uid: blockedUid,
            displayName: detail.displayName,
            pin: detail.pin,
            avatarColor: detail.avatarColor,
            photoURL: detail.photoURL ?? null,
          };
        }
      }
      return {
        uid: blockedUid,
        displayName: 'SSM User',
        pin: blockedUid.slice(0, 10).toUpperCase(),
        avatarColor: '#54656F',
        photoURL: null,
      };
    });
  }, [chats, user.blockedUsers]);

  if (!isOpen) return null;

  const handleCopyPin = async () => {
    try {
      await navigator.clipboard.writeText(user.pin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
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

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoErr(null);
    setPhotoMsg(null);
    setUploadingPhoto(true);
    try {
      const compressedBase64 = await compressAvatarToBase64(file);
      await updateProfilePhoto(user.uid, user.pin, compressedBase64);
      onProfileUpdated({ photoURL: compressedBase64 });
      setPhotoMsg(t.photoUpdated);
      window.setTimeout(() => setPhotoMsg(null), 2600);
    } catch (err) {
      setPhotoErr(err instanceof Error ? err.message : t.photoUpdateErr);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaveMessage(null);

    if (!displayName.trim()) {
      setErrorMsg(t.displayNameRequired);
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfileDetails(user.uid, user.pin, displayName, about);
      onProfileUpdated(updated);
      setSaveMessage(t.profileSaved);
      window.setTimeout(() => setSaveMessage(null), 2600);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.profileSaveErr);
    } finally {
      setSaving(false);
    }
  };

  const handleUnblockFromList = async (targetUid: string) => {
    setUnblockingUid(targetUid);
    try {
      await unblockUser(user.uid, targetUid);
      const nextBlocked = (user.blockedUsers || []).filter((id) => id !== targetUid);
      onProfileUpdated({ blockedUsers: nextBlocked });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.errBlockActionFailed);
    } finally {
      setUnblockingUid(null);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);

    if (!deletePassword) {
      setDeleteError(t.deleteModalPasswordRequired);
      return;
    }

    setDeletingAccount(true);
    try {
      await permanentlyDeleteAccount(user, deletePassword);
      setDeleteModalOpen(false);
      onAccountDeleted();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/invalid-login-credentials'
      ) {
        setDeleteError(t.deleteModalWrongPassword);
      } else if (code === 'auth/too-many-requests') {
        setDeleteError(t.authErrTooManyRequests);
      } else {
        setDeleteError(err instanceof Error ? err.message : t.deleteModalFailed);
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const hasChanges =
    displayName.trim() !== user.displayName || about.trim() !== user.about;

  const languageOptions: { value: LanguagePreference; label: string }[] = [
    { value: 'auto', label: t.languageAutoOption },
    { value: 'id', label: t.languageIdOption },
    { value: 'en', label: t.languageEnOption },
  ];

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
              aria-label={t.closeProfile}
              className="w-11 h-11 -ml-2 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 id="profil-saya-title" className="font-display text-lg font-semibold">
              {t.profileTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer md:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto ssm-scroll p-4 space-y-4">
          {/* Avatar Summary with 150x150px Camera Upload */}
          <div className="flex flex-col items-center py-3">
            <div className="relative">
              <Avatar
                name={user.displayName}
                color={user.avatarColor}
                photoURL={user.photoURL}
                size="xl"
              />
              <button
                type="button"
                onClick={() => avatarFileInputRef.current?.click()}
                disabled={uploadingPhoto}
                aria-label={t.changeProfilePhoto}
                title={t.changeProfilePhoto}
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-[#008069] hover:bg-[#006B57] text-white border-2 border-[#F0F2F5] shadow-md flex items-center justify-center transition-colors cursor-pointer disabled:opacity-70"
              >
                {uploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </button>
              <input
                ref={avatarFileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelected}
                className="hidden"
              />
            </div>
            <p className="mt-3 font-display text-base font-bold text-[#111B21]">
              {user.displayName}
            </p>
            <p className="text-xs text-[#667781] mt-0.5">{user.about || t.defaultAbout}</p>
            {uploadingPhoto && (
              <p className="text-xs text-[#008069] font-medium mt-1.5">{t.photoUpdating}</p>
            )}
            {photoMsg && (
              <p className="text-xs text-[#008069] font-semibold mt-1.5">{photoMsg}</p>
            )}
            {photoErr && (
              <p className="text-xs text-red-600 font-medium mt-1.5">{photoErr}</p>
            )}
          </div>

          {/* Kartu PIN & QR Code */}
          <section className="bg-white rounded-2xl border border-black/5 p-5 shadow-xs text-center">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-bold text-[#111B21]">
                {t.pinQrCardTitle}
              </h3>
              <span className="text-xs text-[#667781]">{t.myPinLabel}</span>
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
              <p className="text-xs text-[#667781] mb-1">{t.pin10CharLabel}</p>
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
                  <span>{t.copiedPin}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{t.copyPin}</span>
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
                <span>{t.displayNameLabel}</span>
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
                <span>{t.aboutLabel}</span>
              </label>
              <input
                id="profile-about"
                type="text"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                maxLength={160}
                placeholder={t.defaultAbout}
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
              <span>{saving ? t.saving : t.saveChanges}</span>
            </button>
          </form>

          {/* Language Settings */}
          <section className="bg-white rounded-2xl border border-black/5 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#008069]" />
              <h3 className="font-display text-sm font-bold text-[#111B21]">
                {t.languageSectionTitle}
              </h3>
            </div>
            <p className="text-xs text-[#667781]">{t.languageSectionDesc}</p>

            <div className="space-y-2" role="radiogroup" aria-label={t.languageSectionTitle}>
              {languageOptions.map((opt) => {
                const isSelected = preference === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setPreference(opt.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer min-h-[44px] ${
                      isSelected
                        ? 'border-[#008069] bg-[#008069]/8 text-[#005C4B] font-semibold'
                        : 'border-[#E6ECE9] bg-white hover:bg-[#F7F9F8] text-[#111B21]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="w-4 h-4 text-[#008069] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Blocked Users Management */}
          <section className="bg-white rounded-2xl border border-black/5 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ban className="w-4 h-4 text-[#54656F]" />
                <h3 className="font-display text-sm font-bold text-[#111B21]">
                  {t.blockedUsersTitle}
                </h3>
              </div>
              <span className="font-mono-pin text-xs text-[#667781]">
                {blockedContactList.length}
              </span>
            </div>

            {blockedContactList.length === 0 ? (
              <p className="text-xs text-[#667781]">{t.blockedUsersEmpty}</p>
            ) : (
              <div className="divide-y divide-[#F0F2F5]">
                {blockedContactList.map((contact) => (
                  <div
                    key={contact.uid}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={contact.displayName}
                        color={contact.avatarColor}
                        photoURL={contact.photoURL}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111B21] truncate">
                          {contact.displayName}
                        </p>
                        <p className="font-mono-pin text-[11px] text-[#667781] truncate">
                          {contact.pin}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUnblockFromList(contact.uid)}
                      disabled={unblockingUid === contact.uid}
                      className="px-3 py-1.5 rounded-lg border border-[#008069]/30 bg-[#008069]/8 hover:bg-[#008069]/15 text-[#008069] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 min-h-[38px]"
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      <span>
                        {unblockingUid === contact.uid ? t.unblockingBtn : t.unblockBtn}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Push Notification (FCM) Status */}
          <section className="bg-white rounded-2xl border border-black/5 p-4 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#111B21]">
                <Bell className="w-4 h-4 text-[#008069]" />
                <span>{t.pushStatusTitle}</span>
              </div>
              {onRetryPushSetup && (
                <button
                  type="button"
                  onClick={onRetryPushSetup}
                  disabled={pushStatus?.state === 'registering'}
                  className="px-2.5 py-1 rounded-lg border border-[#D1D7DB] hover:bg-[#F0F2F5] text-[11px] font-semibold text-[#111B21] flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${
                      pushStatus?.state === 'registering' ? 'animate-spin' : ''
                    }`}
                  />
                  <span>{t.pushStatusRetryBtn}</span>
                </button>
              )}
            </div>

            {(() => {
              const hasWebToApk = typeof window !== 'undefined' && Boolean(window.WebToApk);
              const isAppMintConnected =
                hasWebToApk ||
                pushStatus?.source === 'appmint' ||
                Boolean(user.pushRegistered) ||
                Boolean(user.pushTopic);

              if (pushStatus?.state === 'registering') {
                return (
                  <p className="text-xs text-[#008069] font-medium flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{t.pushStatusRegistering}</span>
                  </p>
                );
              }

              if (isAppMintConnected) {
                const activeTopic = user.pushTopic || `user_${user.uid}`;
                return (
                  <div className="rounded-xl bg-[#D9FDD3]/70 border border-[#008069]/25 p-2.5 text-xs text-[#005C4B] space-y-1">
                    <p className="font-semibold">{t.pushStatusAppMintActive}</p>
                    <p className="text-[11px] text-[#3B4A54] font-mono break-all">
                      {t.pushDebugTopicLabel} {activeTopic}
                    </p>
                  </div>
                );
              }

              if (pushStatus?.state === 'error') {
                return (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-700 space-y-1">
                    <p className="font-semibold">{t.pushStatusError}</p>
                    <p className="font-mono break-all text-[11px]">
                      {pushStatus.errorDetail || 'Unknown error'}
                    </p>
                  </div>
                );
              }

              if (pushStatus?.state === 'active' || user.fcmToken) {
                return (
                  <div className="rounded-xl bg-[#D9FDD3]/60 border border-[#008069]/20 p-2.5 text-xs text-[#005C4B] space-y-1">
                    <p className="font-semibold">{t.pushStatusActive}</p>
                    {user.fcmToken && (
                      <p className="text-[11px] text-[#3B4A54] font-mono break-all">
                        {t.pushStatusTokenLabel} {user.fcmToken.slice(0, 22)}...
                      </p>
                    )}
                  </div>
                );
              }

              return <p className="text-xs text-[#667781]">{t.pushStatusIdle}</p>;
            })()}

            {/* Info Debug Push */}
            {(() => {
              const hasWebToApk = typeof window !== 'undefined' && Boolean(window.WebToApk);
              const webToApkKeyList =
                typeof window !== 'undefined'
                  ? Object.keys(window.WebToApk || {}).join(', ')
                  : '';
              const cleanToken = user.fcmToken?.trim() || '';
              const hasSavedToken = cleanToken.length > 0;
              return (
                <div className="rounded-xl bg-[#F8F9FA] border border-black/8 p-3 space-y-1.5 text-[11px]">
                  <p className="font-bold text-[#111B21]">{t.pushDebugTitle}</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#54656F]">{t.pushDebugBridgeLabel}</span>
                    <span
                      className={`font-semibold ${
                        hasWebToApk ? 'text-[#008069]' : 'text-[#667781]'
                      }`}
                    >
                      {hasWebToApk ? t.pushDebugYes : t.pushDebugNo}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[#54656F] block">{t.pushDebugKeysLabel}</span>
                    <p className="font-mono text-[10.5px] text-[#111B21] bg-white border border-black/5 rounded-lg px-2 py-1 break-all">
                      {webToApkKeyList || '-'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#54656F]">{t.pushDebugTopicLabel}</span>
                    <span className="font-semibold font-mono text-[10.5px] text-[#008069] truncate max-w-[190px]">
                      {user.pushTopic || '-'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#54656F]">{t.pushDebugRegisteredLabel}</span>
                    <span
                      className={`font-semibold font-mono text-[10.5px] ${
                        user.pushRegistered ? 'text-[#008069]' : 'text-[#667781]'
                      }`}
                    >
                      {user.pushRegistered ? 'true' : 'false'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#54656F]">{t.pushDebugFirestoreLabel}</span>
                    <span
                      className={`font-semibold font-mono text-[10.5px] ${
                        hasSavedToken ? 'text-[#008069]' : 'text-amber-700'
                      }`}
                    >
                      {hasSavedToken
                        ? `${t.pushDebugSaved} (${cleanToken.slice(0, 12)}...)`
                        : t.pushDebugEmpty}
                    </span>
                  </div>

                  <div className="space-y-0.5 pt-1">
                    <span className="text-[#54656F] block">{t.pushDebugUserObject}</span>
                    <p className="font-mono text-[10px] text-[#111B21] bg-white border border-black/5 rounded-lg px-2 py-1 break-all">
                      {(() => {
                        try {
                          const userObj = window.WebToApk?.getPushUser?.();
                          const tagsObj = window.WebToApk?.getPushTags?.();
                          const userStr =
                            userObj !== undefined
                              ? typeof userObj === 'string'
                                ? userObj
                                : JSON.stringify(userObj)
                              : 'undefined';
                          const tagsStr =
                            tagsObj !== undefined
                              ? typeof tagsObj === 'string'
                                ? tagsObj
                                : JSON.stringify(tagsObj)
                              : 'undefined';
                          return `user: ${userStr} | tags: ${tagsStr}`;
                        } catch (e) {
                          return String(e);
                        }
                      })()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const res = triggerNativeNotification('Tes SSM', 'Notifikasi Native Berhasil!');
                      if (res.success) {
                        setTestNotifStatus({
                          success: true,
                          message: 'Perintah dikirim ke WebToApk',
                        });
                      } else {
                        setTestNotifStatus({
                          success: false,
                          message: `Gagal: ${res.error || 'Unknown error'}`,
                        });
                      }
                      window.setTimeout(() => setTestNotifStatus(null), 3500);
                    }}
                    className="mt-2 w-full py-2 px-3 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{t.testNativeNotifBtn}</span>
                  </button>

                  {testNotifStatus && (
                    <p
                      className={`text-[11px] font-medium text-center mt-1 ${
                        testNotifStatus.success ? 'text-[#008069]' : 'text-red-600'
                      }`}
                    >
                      {testNotifStatus.message}
                    </p>
                  )}
                </div>
              );
            })()}
          </section>

          {/* Read-only Registered Email */}
          <div className="bg-white rounded-2xl border border-black/5 p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#667781] mb-1">
              <Mail className="w-3.5 h-3.5" />
              <span>{t.privateEmailTitle}</span>
            </div>
            <p className="text-sm text-[#111B21] break-all">{user.email}</p>
            <p className="text-xs text-[#667781] mt-1">{t.privateEmailNote}</p>
          </div>

          {/* Delete Account Danger Zone */}
          <section className="bg-white rounded-2xl border border-red-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <h3 className="font-display text-sm font-bold">{t.dangerZoneTitle}</h3>
            </div>
            <p className="text-xs text-[#54656F] leading-relaxed">
              {t.deleteAccountDesc}
            </p>
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeletePassword('');
                setDeleteModalOpen(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px]"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.deleteAccountBtn}</span>
            </button>
          </section>
        </div>
      </aside>

      {/* Permanent Account Deletion Confirmation Modal */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => {
              if (!deletingAccount) setDeleteModalOpen(false);
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl border border-red-100 overflow-hidden">
            <div className="bg-red-600 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5" />
                <h3
                  id="delete-account-modal-title"
                  className="font-display text-base font-bold"
                >
                  {t.deleteModalTitle}
                </h3>
              </div>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteModalOpen(false)}
                aria-label={t.close}
                className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeleteAccount} className="p-5 space-y-4">
              <p className="text-sm text-[#3B4A54] leading-relaxed">
                {t.deleteModalWarning}
              </p>

              <div>
                <label
                  htmlFor="delete-account-password"
                  className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
                >
                  {t.deleteModalPasswordLabel}
                </label>
                <div className="relative">
                  <input
                    id="delete-account-password"
                    type={showDeletePassword ? 'text' : 'password'}
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder={t.deleteModalPasswordPlaceholder}
                    autoComplete="current-password"
                    required
                    className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-[#D1D7DB] text-sm text-[#111B21] focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeletePassword((prev) => !prev)}
                    aria-label={
                      showDeletePassword ? t.authHidePassword : t.authShowPassword
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#667781] hover:text-[#111B21] rounded-lg cursor-pointer"
                  >
                    {showDeletePassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {deleteError && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                  {deleteError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setDeleteModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-sm font-semibold text-[#111B21] cursor-pointer min-h-[44px]"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={deletingAccount || !deletePassword}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer min-h-[44px]"
                >
                  {deletingAccount ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t.deleteModalDeleting}</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>{t.deleteModalConfirmBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
