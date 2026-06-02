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
      <div
        className="flex min-h-screen items-center justify-center bg-[var(--color-app-bg)] px-6"
        role="alert"
      >
        <div className="surface-panel w-full max-w-lg rounded-[28px] px-8 py-10 text-center">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)]">
            <AlertCircle className="h-7 w-7 text-[var(--color-error)]" />
          </div>

          <h1 className="mb-2 text-xl font-semibold text-[var(--color-text-primary)]">
            Algo salió mal
          </h1>
          <p className="mb-6 text-sm text-[var(--color-text-secondary)]">
            La aplicación encontró un error inesperado. Puedes intentar recargar o reiniciar la
            sesión.
          </p>

          <pre className="mb-6 max-h-32 overflow-auto rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] p-4 text-left font-mono text-xs text-[var(--color-text-muted)]">
            {this.state.error.message}
          </pre>

          <div className="flex justify-center gap-3">
            <button
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface-elevated)] px-5 py-3 text-sm font-medium text-[var(--color-text-primary)] transition hover:border-[var(--color-border-strong)]"
              onClick={this.handleReset}
              type="button"
            >
              <RotateCcw className="h-4 w-4" />
              Reintentar
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--color-border-soft)] bg-[linear-gradient(180deg,#f4f4f5,#d9dae0)] px-5 py-3 text-sm font-semibold text-black transition hover:translate-y-[-1px]"
              onClick={() => window.location.reload()}
              type="button"
            >
              Recargar página
            </button>
          </div>
        </div>
      </div>
    );
  }
}
