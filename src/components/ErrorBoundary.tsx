import { useText } from "@/Language";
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

    return <Failure error={this.state.error} retry={this.handleReset} />;
  }
}
function Failure({ error, retry }: { error: Error; retry: () => void }) {
  const t = useText();
  return (
    <div className="failure" role="alert">
      <div>
        <div>
          <AlertCircle />
        </div>

        <h1>{t("Something went wrong", "Algo salió mal")}</h1>
        <p>
          {t(
            "The application hit an unexpected error. Try again or reload the page.",
            "Hubo un error inesperado. Volvé a probar o recargá la página.",
          )}
        </p>

        <pre>{error.message}</pre>

        <div>
          <button onClick={retry} type="button">
            <RotateCcw />
            {t("Try again", "Reintentá")}
          </button>
          <button onClick={() => window.location.reload()} type="button">
            {t("Reload page", "Recargar página")}
          </button>
        </div>
      </div>
    </div>
  );
}
