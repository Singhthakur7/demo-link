import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] px-6 py-16">
          <div className="max-w-md w-full bg-white border border-[#E7E2DA] rounded-xl p-8 text-center">
            <h1 className="font-display text-3xl font-semibold text-[#18211C] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5A645E] mb-6 leading-relaxed">
              We encountered an unexpected error while loading this view. You can reload the page or return to the homepage.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] transition-colors"
              >
                Reload page
              </button>
              <a
                href="/"
                className="px-5 py-2.5 text-sm font-medium border border-[#E7E2DA] text-[#18211C] rounded-lg hover:bg-[#FAF9F7] transition-colors"
              >
                Go Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
