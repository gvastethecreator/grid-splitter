// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EmptyState } from "@/components/EmptyState";

describe("EmptyState", () => {
  it("hands the chosen file over and allows choosing the same file again", () => {
    const onFile = vi.fn();
    render(<EmptyState error="" onError={vi.fn()} dragging={false} onFile={onFile} />);

    const input = screen.getByLabelText(/drop an image, paste it, or choose a file/i);
    const file = new File(["pixel"], "sprite.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [file] } });
    expect((input as HTMLInputElement).value).toBe("");
    fireEvent.change(input, { target: { files: [file] } });

    expect(onFile).toHaveBeenCalledTimes(2);
    expect(onFile).toHaveBeenCalledWith(file);
  });
});
