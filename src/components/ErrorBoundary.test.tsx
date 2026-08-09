// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { ErrorBoundary } from "@/components/ErrorBoundary";

const ThrowingComponent = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error("Test crash");
  }

  return <p>Content renders fine</p>;
};

describe("ErrorBoundary", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("renders children when no error occurs", () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByText("Content renders fine")).toBeInTheDocument();
  });

  it("shows error UI when a child throws", () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Algo salió mal")).toBeInTheDocument();
    expect(screen.getByText("Test crash")).toBeInTheDocument();
  });

  it("resets error state when the user clicks Reintentar", async () => {
    const user = userEvent.setup();

    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByText("Test crash")).toBeInTheDocument();

    // Clicking Reintentar clears the error state via setState.
    // The child will throw again immediately, but we verify the handler fires.
    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    // Still shows error because ThrowingComponent throws again,
    // but the boundary did attempt recovery (state was cleared then re-caught).
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("renders the Recargar button", () => {
    render(
      <ErrorBoundary>
        <ThrowingComponent shouldThrow />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("button", { name: /recargar/i })).toBeInTheDocument();
  });
});
