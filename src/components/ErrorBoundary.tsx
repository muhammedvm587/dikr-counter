import React from 'react';
import { RefreshCw } from 'lucide-react';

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
    let friendly = 'Something unexpected occurred while syncing your Tasbih data.';
    if (error?.message) {
      if (error.message.includes('Quota exceeded')) {
        friendly =
          'Daily Firebase free-tier quota was reached. Your local data remains safe and cloud sync will resume tomorrow.';
      } else if (error.message.includes('Missing or insufficient permissions')) {
        friendly =
          'Cloud sync permission check failed. Please sign in again or continue offline with local storage.';
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[100dvh] w-full items-center justify-center bg-[var(--bg-canvas)] p-6 text-center">
          <div className="w-full max-w-sm rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-lg">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Sync Interrupted
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-emerald)' }}
            >
              <RefreshCw className="h-4 w-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
