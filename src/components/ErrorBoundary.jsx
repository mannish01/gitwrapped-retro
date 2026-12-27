import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error, info) {
    console.error('GitWrapped ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-dvh flex items-center justify-center p-6 font-mono text-center"
          style={{ backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}
        >
          <div
            className="retro-panel rounded-xl p-6 max-w-md w-full space-y-4"
            style={{ borderColor: 'var(--error-color)' }}
          >
            <div className="font-pixel text-lg" style={{ color: 'var(--error-color)' }}>
              KERNEL PANIC
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--sub-color)' }}>
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="retro-btn-primary px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
            >
              reboot terminal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
