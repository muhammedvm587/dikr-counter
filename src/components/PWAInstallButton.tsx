import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'card' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <p className="text-sm font-medium text-[var(--text-primary)]">App Installed</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Sakinah Tasbih is running in standalone app mode and works offline.
          </p>
        </div>
      );
    }
    return null;
  }

  const handleAction = () => {
    if (isInstallable) {
      install();
    } else {
      setShowIOSGuide(true);
    }
  };

  if (variant === 'compact') {
    if (!isInstallable && !isIOS) return null;
    return (
      <>
        <button
          type="button"
          onClick={handleAction}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-[var(--accent-emerald-text)]" />
          Install App
        </button>
        {showIOSGuide && <IOSInstallDialog onClose={() => setShowIOSGuide(false)} isIOS={isIOS} />}
      </>
    );
  }

  return (
    <>
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-primary)]">Add to Home Screen</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Install Sakinah Tasbih for full-screen offline recitation and quick access.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAction}
          className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
          style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
        >
          <Download className="h-4 w-4" />
          Install
        </button>
      </div>
      {showIOSGuide && <IOSInstallDialog onClose={() => setShowIOSGuide(false)} isIOS={isIOS} />}
    </>
  );
};

const IOSInstallDialog: React.FC<{ onClose: () => void; isIOS: boolean }> = ({
  onClose,
  isIOS,
}) => (
  <div
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
    role="dialog"
    aria-modal="true"
    aria-labelledby="install-guide-title"
  >
    <div className="w-full max-w-sm rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
      <div className="flex items-center justify-between">
        <h3 id="install-guide-title" className="text-base font-semibold text-[var(--text-primary)]">
          {isIOS ? 'Install on iPhone or iPad' : 'Install Sakinah Tasbih'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close install guide"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <ol className="mt-4 space-y-3 text-sm text-[var(--text-secondary)]">
        {isIOS ? (
          <>
            <li className="flex items-start gap-2.5">
              <span className="font-mono-num font-semibold text-[var(--accent-emerald-text)]">1.</span>
              <span>
                Tap the <strong className="text-[var(--text-primary)]">Share</strong> button{' '}
                <Share className="inline h-3.5 w-3.5 -mt-0.5" /> in Safari&apos;s toolbar.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono-num font-semibold text-[var(--accent-emerald-text)]">2.</span>
              <span>
                Scroll down and select{' '}
                <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono-num font-semibold text-[var(--accent-emerald-text)]">3.</span>
              <span>Tap Add to launch Sakinah like a native app.</span>
            </li>
          </>
        ) : (
          <>
            <li className="flex items-start gap-2.5">
              <span className="font-mono-num font-semibold text-[var(--accent-emerald-text)]">1.</span>
              <span>Open your browser&apos;s menu or address bar install icon.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono-num font-semibold text-[var(--accent-emerald-text)]">2.</span>
              <span>
                Choose <strong className="text-[var(--text-primary)]">Install App</strong> or{' '}
                <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
              </span>
            </li>
          </>
        )}
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 min-h-[44px] w-full rounded-xl bg-[var(--bg-surface-muted)] py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
      >
        Done
      </button>
    </div>
  </div>
);

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-[var(--border-hairline)] bg-[var(--accent-gold-soft)] px-4 py-1.5 text-xs font-medium text-[var(--text-primary)]"
    >
      <WifiOff className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
      <span>Offline Mode · Sound Detection and Manual Tap remain available</span>
    </div>
  );
};
