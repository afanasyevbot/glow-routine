import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BottomSheet } from "@/components/ui/BottomSheet";

describe("BottomSheet", () => {
  it("renders when open", () => {
    render(<BottomSheet open={true} onClose={vi.fn()} title="Add Item">Content</BottomSheet>);
    expect(screen.getByText("Add Item")).toBeInTheDocument();
    expect(screen.getByText("Content")).toBeInTheDocument();
  });

  it("does not render when closed", () => {
    render(<BottomSheet open={false} onClose={vi.fn()} title="Add Item">Content</BottomSheet>);
    expect(screen.queryByText("Add Item")).not.toBeInTheDocument();
  });

  it("has dialog role with aria-modal", () => {
    render(<BottomSheet open={true} onClose={vi.fn()} title="Add Item">Content</BottomSheet>);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  it("calls onClose when Escape is pressed", () => {
    const onClose = vi.fn();
    render(<BottomSheet open={true} onClose={onClose} title="Test">Content</BottomSheet>);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
