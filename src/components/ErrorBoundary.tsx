import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  failed: boolean;
}

/**
 * Last line of defence for rendering errors. Without a boundary React
 * unmounts the whole tree and leaves an empty page; this shows a short
 * message and a reload button instead. Settings, sculpted curves and the
 * shot log live in localStorage and are not touched.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div role="alert" className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-[360px] rounded-[28px] p-6 text-center bg-[#F4F4F1] border border-white/85 shadow-[0_24px_60px_rgba(25,35,30,0.18)]">
          <div className="text-[10px] tracking-[0.2em] uppercase text-[#5F6461]">
            エラー · Something went wrong
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#353A37]">
            Brew-master ran into a problem and stopped. Your saved settings, curves and shot log
            are still on this device.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="tactile-btn mt-5 px-5 h-10 rounded-full bg-[#1B1D1C] hover:bg-[#2A2D2B] text-white text-xs font-medium"
          >
            再読み込み · Reload
          </button>
        </div>
      </div>
    );
  }
}
