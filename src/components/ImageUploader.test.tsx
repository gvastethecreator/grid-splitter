// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ImageUploader } from "@/components/ImageUploader";

describe("ImageUploader", () => {
  it("accepts a valid image file", async () => {
    const onImageSelected = vi.fn();
    const onInvalidFile = vi.fn();

    render(<ImageUploader onImageSelected={onImageSelected} onInvalidFile={onInvalidFile} />);

    const input = screen.getByLabelText(/drop an image here or choose a file/i);
    const file = new File(["pixel"], "sprite.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [file] } });

    expect(onImageSelected).toHaveBeenCalledWith(file);
    expect(onInvalidFile).not.toHaveBeenCalled();
  });

  it("rejects unsupported file types", async () => {
    const onImageSelected = vi.fn();
    const onInvalidFile = vi.fn();

    render(<ImageUploader onImageSelected={onImageSelected} onInvalidFile={onInvalidFile} />);

    const input = screen.getByLabelText(/drop an image here or choose a file/i);
    const file = new File(["notes"], "notes.txt", { type: "text/plain" });

    fireEvent.change(input, { target: { files: [file] } });

    expect(onImageSelected).not.toHaveBeenCalled();
    expect(onInvalidFile).toHaveBeenCalledOnce();
  });

  it("allows selecting the same file again", () => {
    const onImageSelected = vi.fn();
    render(<ImageUploader onImageSelected={onImageSelected} onInvalidFile={vi.fn()} />);

    const input = screen.getByLabelText(/drop an image here or choose a file/i) as HTMLInputElement;
    const file = new File(["pixel"], "sprite.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [file] } });
    expect(input.value).toBe("");
    fireEvent.change(input, { target: { files: [file] } });

    expect(onImageSelected).toHaveBeenCalledTimes(2);
  });
});
