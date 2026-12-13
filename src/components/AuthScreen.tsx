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
  HardDrive,
  KeyRound,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  User,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase.js';
import { SsmLogo } from './SsmLogo';

interface AuthScreenProps {
  onPendingDisplayName: (name: string) => void;
  onEnterDemoMode: () => void;
}

type AuthTab = 'login' | 'register';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onPendingDisplayName,
  onEnterDemoMode,
}) => {
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    switch (code) {
      case 'auth/operation-not-allowed':
        return 'Metode masuk Email/Kata Sandi belum diaktifkan di Firebase Console (Authentication -> Sign-in method).';
      case 'auth/email-already-in-use':
        return 'Email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk.';
      case 'auth/invalid-email':
        return 'Format alamat email tidak valid.';
      case 'auth/weak-password':
        return 'Kata sandi minimal harus 6 karakter.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Email atau kata sandi tidak sesuai. Periksa kembali data Anda.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan masuk. Tunggu beberapa saat sebelum mencoba lagi.';
      default:
        return err instanceof Error ? err.message : 'Terjadi kesalahan saat autentikasi.';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isFirebaseConfigured) {
      setErrorMsg(
        'Konfigurasi Firebase masih menggunakan placeholder di src/firebase.js. Lengkapi kredensial Anda atau gunakan tombol Demo Mode (LocalStorage) di bawah.'
      );
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Masukkan alamat email Anda.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    if (activeTab === 'register') {
      const cleanName = displayName.trim();
      if (!cleanName) {
        setErrorMsg('Nama tampilan wajib diisi.');
        return;
      }
      onPendingDisplayName(cleanName);
    }

    setLoading(true);
    try {
      if (activeTab === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 60) });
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
                <p className="font-semibold">Panduan Konfigurasi Firebase (src/firebase.js)</p>
                <p className="mt-1 text-amber-900">
                  Konfigurasi Firebase saat ini masih berupa placeholder manual. Buka berkas{' '}
                  <code className="font-mono-pin bg-amber-100 px-1.5 py-0.5 rounded text-xs">
                    src/firebase.js
                  </code>{' '}
                  lalu ganti <code className="font-mono-pin text-xs">apiKey</code>,{' '}
                  <code className="font-mono-pin text-xs">authDomain</code>,{' '}
                  <code className="font-mono-pin text-xs">projectId</code>,{' '}
                  <code className="font-mono-pin text-xs">storageBucket</code>,{' '}
                  <code className="font-mono-pin text-xs">messagingSenderId</code>, dan{' '}
                  <code className="font-mono-pin text-xs">appId</code> dengan proyek Firebase Anda. Atau langsung uji aplikasi memakai{' '}
                  <strong>Demo Mode (LocalStorage)</strong> di bawah tanpa perlu akun Firebase.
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
                    SSM
                  </h1>
                  <p className="text-xs font-medium text-[#008069]">
                    Sapa Sapa Messenger
                  </p>
                </div>
              </div>

              <h2 className="mt-7 font-display text-2xl font-bold text-[#111B21] leading-snug text-balance">
                Sapa Aman Pakai PIN &amp; QR
              </h2>
              <p className="mt-3 text-sm text-[#54656F] leading-relaxed">
                Hubungkan obrolan real-time tanpa membagikan nomor telepon pribadi. Setiap akun otomatis mendapatkan PIN 10 karakter unik dan kode QR pribadi.
              </p>

              <div className="mt-7 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111B21]">PIN 10 Karakter Unik</p>
                    <p className="text-xs text-[#54656F] mt-0.5">
                      Terbentuk otomatis dan dijamin bebas duplikasi untuk identifikasi cepat.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111B21]">Pindai QR Instan</p>
                    <p className="text-xs text-[#54656F] mt-0.5">
                      Tambah kontak cukup dengan mengarahkan kamera ke kartu QR teman Anda.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111B21]">Privasi Email Terlindungi</p>
                    <p className="text-xs text-[#54656F] mt-0.5">
                      Kontak lain hanya melihat nama tampilan, info status, dan PIN SSM Anda.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-[#E6ECE9] text-xs text-[#667781] flex items-center gap-2">
              <span>SSM Web</span>
              <span aria-hidden="true">·</span>
              <span>PIN &amp; QR Messenger</span>
            </div>
          </div>

          {/* Right Auth Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
            {/* Segmented Tab Switch */}
            <div
              className="grid grid-cols-2 p-1 bg-[#F0F2F5] rounded-xl mb-6"
              role="tablist"
              aria-label="Mode Autentikasi"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'login'}
                onClick={() => {
                  setActiveTab('login');
                  setErrorMsg(null);
                }}
                className={`py-2.5 px-3 text-sm font-semibold rounded-lg transition-all cursor-pointer min-h-[44px] whitespace-nowrap ${
                  activeTab === 'login'
                    ? 'bg-white text-[#008069] shadow-xs'
                    : 'text-[#54656F] hover:text-[#111B21]'
                }`}
              >
                Masuk (Login)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'register'}
                onClick={() => {
                  setActiveTab('register');
                  setErrorMsg(null);
                }}
                className={`py-2.5 px-3 text-sm font-semibold rounded-lg transition-all cursor-pointer min-h-[44px] whitespace-nowrap ${
                  activeTab === 'register'
                    ? 'bg-white text-[#008069] shadow-xs'
                    : 'text-[#54656F] hover:text-[#111B21]'
                }`}
              >
                Daftar Akun Baru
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
                    Nama Tampilan
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="ssm-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Contoh: Raka Pratama"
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
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="ssm-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    autoComplete="email"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D1D7DB] bg-white text-sm text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ssm-password"
                  className="block text-xs font-semibold text-[#3B4A54] mb-1.5"
                >
                  Kata Sandi{' '}
                  {activeTab === 'register' && (
                    <span className="text-[#667781] font-normal">(min. 6 karakter)</span>
                  )}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#667781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="ssm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    autoComplete={activeTab === 'register' ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#D1D7DB] bg-white text-sm text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:border-[#008069] focus:ring-2 focus:ring-[#008069]/15 min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#667781] hover:text-[#111B21] rounded-lg cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[46px]"
              >
                {loading ? (
                  <span>Memproses...</span>
                ) : (
                  <>
                    <span>{activeTab === 'login' ? 'Masuk ke SSM' : 'Daftar & Buat PIN Unik'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="relative my-5 flex items-center">
              <div className="flex-1 border-t border-[#E6ECE9]" />
              <span className="px-3 text-xs text-[#667781]">atau uji langsung</span>
              <div className="flex-1 border-t border-[#E6ECE9]" />
            </div>

            <button
              type="button"
              onClick={onEnterDemoMode}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-[#008069]/35 bg-[#F4FBF7] hover:bg-[#E7F7EE] text-[#006B57] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer min-h-[46px]"
            >
              <HardDrive className="w-4 h-4 text-[#008069]" />
              <span>Demo Mode (LocalStorage)</span>
            </button>
            <p className="mt-2 text-center text-xs text-[#667781]">
              Uji seluruh fitur PIN, QR, obrolan, foto, dan lokasi secara lokal tanpa akun Google Cloud.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
