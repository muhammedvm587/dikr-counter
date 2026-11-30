import React from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  title: string;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, title: 'Something went wrong', message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let title = 'Something went wrong';
    let friendly = 'An unexpected error interrupted this screen. Reload to continue safely.';
    if (error?.message) {
      if (error.message.includes('Quota exceeded')) {
        title = 'Sync Interrupted';
        friendly =
          'Daily Firebase free-tier quota was reached. Your local data remains safe and cloud sync will resume tomorrow.';
      } else if (error.message.includes('Missing or insufficient permissions')) {
        title = 'Sync Interrupted';
        friendly =
          'Cloud sync permission check failed. Please sign in again or continue offline with local storage.';
      }
    }
    return { hasError: true, title, message: friendly };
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
              {this.state.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, title: 'Something went wrong', message: '' });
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
