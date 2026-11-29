import React, { useEffect } from 'react';
import { Bell, CheckCheck, Trash2, X } from 'lucide-react';
import { AppNotification, NotificationCategory } from '../types';
import { formatRelativeTime } from '../utils/notifications';

interface NotificationsSheetProps {
  isOpen: boolean;
  notifications: AppNotification[];
  browserPermission: NotificationPermission | 'unsupported';
  browserEnabled: boolean;
  onEnableBrowserPush: () => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  goal: 'Cycle Completed',
  dhikr: 'Dhikr Data',
  streak: 'Daily Streak',
  sync: 'Cloud Sync',
  reminder: 'Reminder',
};

export const NotificationsSheet: React.FC<NotificationsSheetProps> = ({
  isOpen,
  notifications,
  browserPermission,
  browserEnabled,
  onEnableBrowserPush,
  onMarkAllRead,
  onClearAll,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[86dvh] w-full max-w-md flex-col rounded-t-3xl sm:rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl pb-safe">
        <div
          className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[var(--border-strong)] sm:hidden"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--accent-gold)]" />
            <h2
              id="notifications-sheet-title"
              className="text-base font-semibold text-[var(--text-primary)]"
            >
              Notifications
            </h2>
          </div>

          <div className="flex items-center gap-1">
            {notifications.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  aria-label="Mark all notifications as read"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <CheckCheck className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClearAll}
                  aria-label="Clear all notifications"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Browser Push Opt-in Strip */}
        {browserPermission !== 'unsupported' && (!browserEnabled || browserPermission !== 'granted') && (
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] px-5 py-3">
            <p className="text-xs text-[var(--text-secondary)]">
              Enable device alerts for daily Dhikr reminders, streaks, and data sync updates.
            </p>
            <button
              type="button"
              onClick={onEnableBrowserPush}
              className="min-h-[38px] rounded-xl px-3 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
            >
              Enable Alerts
            </button>
          </div>
        )}

        {/* Notification Feed */}
        <div className="flex-1 overflow-y-auto scroll-quiet px-5 py-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">No notifications yet</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Target completions, new Dhikrs, streaks, reminders, and Firebase sync updates will appear here.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-3.5 ${
                  n.read
                    ? 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                    : 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                  <span className="font-medium text-[var(--accent-emerald-text)]">
                    {CATEGORY_LABELS[n.category]}
                  </span>
                  <span className="font-mono-num">{formatRelativeTime(n.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{n.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {n.body}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
