// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { SectionHeader } from "@/components/ui/SectionHeader";
import { SliderControl } from "@/components/ui/SliderControl";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { Toggle } from "@/components/ui/Toggle";
import type { ToastMessage } from "@/types";

describe("SectionHeader", () => {
  it("renders label text", () => {
    render(<SectionHeader label="Grid" />);
    expect(screen.getByText("Grid")).toBeInTheDocument();
  });

  it("renders optional icon", () => {
    const MockIcon = (props: Record<string, unknown>) => <svg data-testid="icon" {...props} />;
    render(<SectionHeader icon={MockIcon} label="Source" />);
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });
});

describe("SliderControl", () => {
  it("renders label and current value", () => {
    render(<SliderControl label="Rows" max={10} min={1} onChange={vi.fn()} value={4} />);
    expect(screen.getByText("Rows")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("renders suffix when provided", () => {
    render(
      <SliderControl label="Padding" max={100} min={0} onChange={vi.fn()} suffix="px" value={10} />,
    );
    expect(screen.getByText("10px")).toBeInTheDocument();
  });

  it("calls onChange when slider input fires change", () => {
    const onChange = vi.fn();
    render(<SliderControl label="Threshold" max={100} min={0} onChange={onChange} value={30} />);

    const slider = screen.getByRole("slider", { name: "Threshold" });
    fireEvent.change(slider, { target: { value: "50" } });

    expect(onChange).toHaveBeenCalledWith(50);
  });
});

describe("Toggle", () => {
  it("is accessible via aria-label and aria-pressed", () => {
    render(<Toggle checked={false} label="Enable" onChange={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Enable" });
    expect(button).toHaveAttribute("aria-pressed", "false");
  });

  it("calls onChange with the toggled value on click", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Toggle checked={false} label="Enable" onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Enable" }));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("shows pressed state when checked", () => {
    render(<Toggle checked label="Enable" onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Enable" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("ToastViewport", () => {
  it("renders an empty container when there are no toasts", () => {
    const { container } = render(<ToastViewport toasts={[]} />);
    expect(container.querySelector("[role='status']")).toBeInTheDocument();
    expect(container.querySelector("[role='status']")!.children).toHaveLength(0);
  });

  it("renders each toast with its message", () => {
    const toasts: ToastMessage[] = [
      { id: 1, type: "success", message: "Ready" },
      { id: 2, type: "error", message: "Something failed" },
    ];

    render(<ToastViewport toasts={toasts} />);
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByText("Something failed")).toBeInTheDocument();
  });

  it("uses different icons for different toast types", () => {
    const toasts: ToastMessage[] = [
      { id: 1, type: "magic", message: "Detectado" },
      { id: 2, type: "info", message: "Processing" },
    ];

    const { container } = render(<ToastViewport toasts={toasts} />);
    const infoIcon = container.querySelector(".animate-spin");
    expect(infoIcon).toBeInTheDocument();
  });
});
