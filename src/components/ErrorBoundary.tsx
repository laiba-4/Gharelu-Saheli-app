import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] p-6">
          <div className="max-w-md w-full bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
            <h1 className="font-serif text-xl font-semibold text-neutral-900">
              کچھ تکنیکی مسئلہ پیش آگیا · Something went wrong
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              براہِ کرم صفحہ دوبارہ لوڈ کریں۔ اگر یہ مسئلہ برقرار رہے تو دوبارہ سائن ان کریں۔
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg transition-colors"
            >
              دوبارہ لوڈ کریں · Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
