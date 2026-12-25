import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Terjadi kesalahan aplikasi.',
    };
  }

  componentDidCatch(error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-lg p-6">
          <div className="space-y-3 border border-gray-400 p-4">
            <h1 className="text-lg font-bold">Terjadi Kesalahan</h1>
            <p className="break-words text-sm text-gray-700">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="border border-black px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
