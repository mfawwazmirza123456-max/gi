import React from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import type { BoogleResult } from '../types';
import { downloadCollectionAsMarkdown } from '../utils/download';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
  favourites: BoogleResult[];
  searches: BoogleResult[];
}

export const InstallModal: React.FC<InstallModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
  favourites,
  searches,
}) => {
  if (!isOpen) return null;

  const handleInstallClick = async () => {
    const accepted = await onInstall();
    if (accepted) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="install-modal-title"
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              Download Boogle It
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Install Boogle It as an offline-capable app or export your saved answers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {isInstalled ? (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-sm text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Boogle It is installed and running in app mode with offline cache enabled.</span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Install Boogle It App</span>
            </button>
          ) : isIOS ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Smartphone className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>Install on iPhone or iPad</span>
              </div>
              <ol className="mt-2.5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <span>1. Tap</span>
                  <Share className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span><strong>Share</strong> in Safari&apos;s toolbar.</span>
                </li>
                <li>2. Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>3. Tap <strong>Add</strong> to launch Boogle It like a native app.</li>
              </ol>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 text-sm text-slate-600 dark:text-slate-300">
              <div className="font-semibold text-slate-900 dark:text-white">
                Install to Desktop or Android
              </div>
              <p className="mt-1.5 leading-relaxed">
                Open your browser&apos;s address bar install icon or browser menu (<strong className="text-slate-900 dark:text-white">Install Boogle It</strong> / <strong className="text-slate-900 dark:text-white">Add to Home screen</strong>) to download the standalone app with offline caching.
              </p>
            </div>
          )}

          {/* Offline Knowledge Archive Exports */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              Download Offline Archives
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={favourites.length === 0}
                onClick={() => downloadCollectionAsMarkdown(favourites, 'Favourites')}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors tabular-nums"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Favourites ({favourites.length})</span>
              </button>
              <button
                type="button"
                disabled={searches.length === 0}
                onClick={() => downloadCollectionAsMarkdown(searches, 'Search History')}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors tabular-nums"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Searches ({searches.length})</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
