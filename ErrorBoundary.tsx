import React from "react";

interface Props {
  onReset: () => void;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(error: Error) {
    // Keep failure details in state without noisy production logs.
    if (error && !this.state.hasError) {
      this.setState({
        hasError: true,
        message: error.message || "Unexpected rendering error.",
      });
    }
  }

  handleReturnHome = () => {
    this.setState({ hasError: false, message: "" });
    this.props.onReset();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="error-boundary" role="alert">
        <div className="error-boundary-card">
          <h1>Something went wrong</h1>
          <p>{this.state.message}</p>
          <div className="error-boundary-actions">
            <button
              type="button"
              className="pill-pri"
              onClick={this.handleReturnHome}
            >
              Return Home
            </button>
            <button
              type="button"
              className="pill-sec"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        </div>
      </main>
    );
  }
}
