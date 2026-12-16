import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Loader2,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase.js';
import { useTranslation } from '../i18n/LanguageContext';
import { lookupPasswordHintByEmail, savePasswordHint } from '../services/ssmService';
import { SsmLogo } from './SsmLogo';

interface AuthScreenProps {
  onPendingDisplayName: (name: string) => void;
  onPendingPasswordHint?: (hint: string) => void;
}

type AuthTab = 'login' | 'register';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onPendingDisplayName,
  onPendingPasswordHint,
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordHint, setPasswordHint] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showHintsOpen, setShowHintsOpen] = useState(false);
  const [hintsLoading, setHintsLoading] = useState(false);
  const [foundHint, setFoundHint] = useState<string | null>(null);
  const [hintsNotice, setHintsNotice] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    switch (code) {
      case 'auth/operation-not-allowed':
        return t.authErrOperationNotAllowed;
      case 'auth/email-already-in-use':
        return t.authErrEmailInUse;
      case 'auth/invalid-email':
        return t.authErrInvalidEmail;
      case 'auth/weak-password':
        return t.authErrWeakPassword;
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return t.authErrInvalidCredential;
      case 'auth/too-many-requests':
        return t.authErrTooManyRequests;
      default:
        return err instanceof Error ? err.message : t.authErrGeneric;
    }
  };

  const resetHintsState = () => {
    setShowHintsOpen(false);
    setHintsLoading(false);
    setFoundHint(null);
    setHintsNotice(null);
  };

  const handleShowHints = async () => {
    if (showHintsOpen && !hintsLoading) {
      resetHintsState();
      return;
    }

    setShowHintsOpen(true);
    setFoundHint(null);
    setHintsNotice(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setHintsNotice(t.authShowHintsNeedEmail);
      return;
    }

    setHintsLoading(true);
    try {
      const hint = await lookupPasswordHintByEmail(cleanEmail);
      if (hint) {
        setFoundHint(hint);
      } else {
        setHintsNotice(t.authShowHintsNotFound);
      }
    } catch {
      setHintsNotice(t.authShowHintsError);
    } finally {
      setHintsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isFirebaseConfigured) {
      setErrorMsg(t.authErrPlaceholderConfig);
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg(t.authErrEmailRequired);
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t.authErrPasswordMin);
      return;
    }

    const cleanHint = passwordHint.trim().slice(0, 120);

    if (activeTab === 'register') {
      const cleanName = displayName.trim();
      if (!cleanName) {
        setErrorMsg(t.authErrDisplayNameRequired);
        return;
      }
      onPendingDisplayName(cleanName);
      onPendingPasswordHint?.(cleanHint);
    }

    setLoading(true);
    try {
      if (activeTab === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 60) });
        if (cleanHint) {
          await savePasswordHint(cred.user.uid, cleanEmail, cleanHint, false);
        }
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EAE6DF] flex flex-col">
      {/* Top Emerald Accent Strip */}
      <div className="h-48 bg-[#008069] w-full shrink-0" />

      <div className="flex-1 -mt-36 px-4 pb-10 flex flex-col items-center">
        {/* Setup Guide Banner when src/firebase.js uses placeholders */}
        {!isFirebaseConfigured && (
          <div className="w-full max-w-4xl mb-4 bg-amber-50 border border-amber-300 rounded-xl p-4 text-amber-950 shadow-xs">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold">{t.authFirebaseBannerTitle}</p>
                <p className="mt-1 text-amber-900">
                  {t.authFirebaseBannerBodyPrefix}{' '}
                  <code className="font-mono-pin bg-amber-100 px-1.5 py-0.5 rounded text-xs">
                    src/firebase.js
                  </code>{' '}
                  {t.authFirebaseBannerBodyMid}{' '}
                  <strong>{t.authFirebaseBannerBodySuffix}</strong>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main Card */}
        <div className="w-full max-w-4xl bg-white rounded-2xl shadow-lg border border-black/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Branding & Value Panel */}
          <div className="lg:col-span-5 bg-[#F6F8F7] p-7 sm:p-9 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#E6ECE9]">
            <div>
              <div className="flex items-center gap-3.5">
                <SsmLogo size={48} className="shrink-0 shadow-xs rounded-[14px]" />
                <div>
                  <h1 className="font-display text-xl font-bold text-[#111B21] tracking-tight">
                    {t.appName}
                  </h1>
                  <p className="text-xs font-medium text-[#008069]">
                    {t.appSubtitle}
                  </p>
                </div>
              </div>

              <h2 className="mt-7 font-display text-2xl font-bold text-[#111B21] leading-snug text-balance">
                {t.appTagline}
              </h2>
              <p className="mt-3 text-sm text-[#54656F] leading-relaxed">
                {t.authHeroDesc}
              </p>

              <div className="mt-7 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111B21]">{t.authFeaturePinTitle}</p>
                    <p className="text-xs text-[#54656F] mt-0.5">
                      {t.authFeaturePinDesc}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111B21]">{t.authFeatureQrTitle}</p>
                    <p className="text-xs text-[#54656F] mt-0.5">
                      {t.authFeatureQrDesc}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111B21]">{t.authFeaturePrivacyTitle}</p>
                    <p className="text-xs text-[#54656F] mt-0.5">
                      {t.authFeaturePrivacyDesc}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-[#E6ECE9] text-xs text-[#667781] flex items-center gap-2">
              <span>SSM Web</span>
              <span aria-hidden="true">·</span>
              <span>{t.authFooterTag}</span>
            </div>
          </div>

          {/* Right Auth Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
            {/* Segmented Tab Switch */}
            <div
              className="grid grid-cols-2 p-1 bg-[#F0F2F5] rounded-xl mb-6"
              role="tablist"
              aria-label={t.authModeAria}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'login'}
                onClick={() => {
                  setActiveTab('login');
                  setErrorMsg(null);
                  resetHintsState();
                }}
                className={`py-2.5 px-3 text-sm font-semibold rounded-lg transition-all cursor-pointer min-h-[44px] whitespace-nowrap ${
                  activeTab === 'login'
                    ? 'bg-white text-[#008069] shadow-xs'
                    : 'text-[#54656F] hover:text-[#111B21]'
                }`}
              >
                {t.authTabLogin}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'register'}
                onClick={() => {
                  setActiveTab('register');
                  setErrorMsg(null);
                  resetHintsState();
                }}
                className={`py-2.5 px-3 text-sm font-semibold rounded-lg transition-all cursor-pointer min-h-[44px] whitespace-nowrap ${
                  activeTab === 'register'
                    ? 'bg-white text-[#008069] shadow-xs'
                    : 'text-[#54656F] hover:text-[#111B21]'
                }`}
              >
                {t.authTabRegister}
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {activeTab === 'register' && (
                <div>
                  <label
                    htmlFor="ssm-display-name"
                    className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
                  >
                    {t.authDisplayNameLabel}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="ssm-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t.authDisplayNamePlaceholder}
                      maxLength={60}
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D1D7DB] bg-white text-sm text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="ssm-email"
                  className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
                >
                  {t.authEmailLabel}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="ssm-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (showHintsOpen) {
                        resetHintsState();
                      }
                    }}
                    placeholder={t.authEmailPlaceholder}
                    autoComplete="email"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D1D7DB] bg-white text-sm text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="ssm-password"
                    className="block text-xs font-semibold text-[#3B4A54]"
                  >
                    {t.authPasswordLabel}{' '}
                    {activeTab === 'register' && (
                      <span className="text-[#667781] font-normal">{t.authPasswordHint}</span>
                    )}
                  </label>
                  {activeTab === 'login' && (
                    <button
                      type="button"
                      onClick={() => void handleShowHints()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#008069] hover:text-[#006B57] cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{showHintsOpen ? t.authHideHintsBtn : t.authShowHintsBtn}</span>
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="ssm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.authPasswordPlaceholder}
                    autoComplete={activeTab === 'register' ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#D1D7DB] bg-white text-sm text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#667781] hover:text-[#111B21] rounded-lg cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {activeTab === 'login' && showHintsOpen && (
                <div className="rounded-xl border border-[#D1E7DF] bg-[#F2FAF7] p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      {hintsLoading ? (
                        <Loader2 className="w-4 h-4 text-[#008069] shrink-0 animate-spin mt-0.5" />
                      ) : (
                        <Lightbulb className="w-4 h-4 text-[#008069] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-[#006B57]">
                          {t.authShowHintsResultTitle}
                        </p>
                        {hintsLoading ? (
                          <p className="text-[#54656F] mt-0.5">{t.authShowHintsLoading}</p>
                        ) : foundHint ? (
                          <p className="text-[#111B21] font-medium mt-1 break-words">
                            {foundHint}
                          </p>
                        ) : (
                          <p className="text-[#54656F] mt-0.5">{hintsNotice}</p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={resetHintsState}
                      aria-label={t.authHideHintsBtn}
                      className="text-[#667781] hover:text-[#111B21] p-0.5 rounded cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'register' && (
                <div>
                  <label
                    htmlFor="ssm-password-hint"
                    className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
                  >
                    {t.authPasswordRecoveryHintLabel}
                  </label>
                  <div className="relative">
                    <Lightbulb className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="ssm-password-hint"
                      type="text"
                      value={passwordHint}
                      onChange={(e) => setPasswordHint(e.target.value)}
                      placeholder={t.authPasswordRecoveryHintPlaceholder}
                      maxLength={120}
                      autoComplete="off"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D1D7DB] bg-white text-sm text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#667781]">
                    {t.authPasswordRecoveryHintHelper}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[46px]"
              >
                {loading ? (
                  <span>{t.processing}</span>
                ) : (
                  <>
                    <span>{activeTab === 'login' ? t.authSubmitLogin : t.authSubmitRegister}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
