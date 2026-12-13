import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  TRANSLATIONS,
  getSavedLanguagePreference,
  resolveEffectiveLanguage,
} from '../i18n/translations';
import { SsmLogo } from './SsmLogo';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const lang = resolveEffectiveLanguage(getSavedLanguagePreference());
    const t = TRANSLATIONS[lang];
    let readableMessage = error.message || t.errGenericApp;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readableMessage = parsed.error.includes('Missing or insufficient permissions')
          ? t.errFirestorePermission
          : parsed.error;
      }
    } catch {
      // Non-JSON error message
    }
    return { hasError: true, message: readableMessage };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('SSM ErrorBoundary caught error:', error, info);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const lang = resolveEffectiveLanguage(getSavedLanguagePreference());
      const t = TRANSLATIONS[lang];

      return (
        <div className="min-h-screen bg-[#EAE6DF] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-[#D9D5CE] p-6 text-center">
            <div className="flex justify-center mb-4">
              <SsmLogo size={48} />
            </div>
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-50 text-amber-700 mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h1 className="font-display text-lg font-bold text-[#111B21] mb-2">
              {t.errConnectionTitle}
            </h1>
            <p className="text-sm text-[#54656F] leading-relaxed mb-5">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-sm font-medium transition-colors cursor-pointer min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              {t.errReloadApp}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
