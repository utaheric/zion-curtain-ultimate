import { X, Share, MoreVertical, Smartphone } from 'lucide-react';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  appName: string;
}

export function InstallModal({ isOpen, onClose, appName }: InstallModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-[var(--accent)] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 id="install-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                Install {appName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Works offline at tournaments &amp; updates automatically.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
              <span>iPhone (Safari)</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              1. Tap the <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900 dark:text-white"><Share className="w-3.5 h-3.5 inline" /> Share</span> button at the bottom of Safari.
              <br />
              2. Scroll down and tap <strong className="text-slate-900 dark:text-white">Add to Home Screen</strong>.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
              <span>Android (Chrome)</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              1. Tap the <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900 dark:text-white"><MoreVertical className="w-3.5 h-3.5 inline" /> Menu</span> icon in the top-right corner.
              <br />
              2. Tap <strong className="text-slate-900 dark:text-white">Add to Home Screen</strong> (or <strong className="text-slate-900 dark:text-white">Install App</strong>).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm transition-colors cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
