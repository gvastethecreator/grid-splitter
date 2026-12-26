import { AlertCircle, RotateCcw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="failure" role="alert">
        <div>
          <div>
            <AlertCircle />
          </div>

          <h1>Something went wrong</h1>
          <p>The application hit an unexpected error. Try again or reload the page.</p>

          <pre>{this.state.error.message}</pre>

          <div>
            <button onClick={this.handleReset} type="button">
              <RotateCcw />
              Try again
            </button>
            <button onClick={() => window.location.reload()} type="button">
              Reload page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
