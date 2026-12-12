import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

interface ZcuWindow extends Window {
  __zcuHasUnsavedCoachDraft?: boolean;
  __zcuPendingSwReload?: boolean;
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App crashed:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-lg text-center space-y-4">
            <h1 className="text-lg font-extrabold">Something went wrong</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              The app hit an unexpected error. Reloading usually clears this right up.
            </p>
            {this.state.message && (
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 break-words">
                {this.state.message}
              </p>
            )}
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
              >
                Reload App
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.hash = '#plays';
                  window.location.reload();
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Reset Route
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const hadController = Boolean(
  'serviceWorker' in navigator && navigator.serviceWorker.controller,
);
let reloading = false;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloading) {
      const win = window as ZcuWindow;
      if (win.__zcuHasUnsavedCoachDraft) {
        win.__zcuPendingSwReload = true;
        window.dispatchEvent(new CustomEvent('zcu-sw-update-pending'));
        return;
      }
      reloading = true;
      window.location.reload();
    }
  });
}

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void registration.update().catch(() => {});
      }
    });
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
