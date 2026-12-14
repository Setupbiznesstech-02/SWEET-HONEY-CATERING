import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading SWEET AND HONEY CATERING.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error) {
          friendly = parsed.error;
        }
      } catch {
        if (this.state.message) {
          friendly = this.state.message;
        }
      }

      return (
        <div className="min-h-screen bg-[#FFF8ED] text-[#171313] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#D4AF37]/50 p-8 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#650D1B] text-[#D4AF37] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#650D1B]">
              SWEET AND HONEY CATERING
            </p>
            <h1 className="font-serif text-2xl font-bold text-[#171313]">
              We Encountered a Hiccup
            </h1>
            <p className="text-sm text-[#171313]/75 break-words">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Application</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
