import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ChecklistItem } from "@/components/ChecklistItem";

describe("ChecklistItem", () => {
  const defaults = {
    stepNum: 1,
    name: "Barrier Balance Cleanser",
    category: "cleanser",
    dose: "Small amount",
    note: "Avoid eye area",
    completed: false,
    onToggle: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
  };

  it("renders name, dose, and note", () => {
    render(<ChecklistItem {...defaults} />);
    expect(screen.getByText("Barrier Balance Cleanser")).toBeInTheDocument();
    expect(screen.getByText("Small amount")).toBeInTheDocument();
    expect(screen.getByText("Avoid eye area")).toBeInTheDocument();
  });

  it("shows checkbox as unchecked", () => {
    render(<ChecklistItem {...defaults} />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("aria-checked", "false");
  });

  it("shows checkbox as checked when completed", () => {
    render(<ChecklistItem {...defaults} completed={true} />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("aria-checked", "true");
  });

  it("calls onToggle when checkbox clicked", () => {
    const onToggle = vi.fn();
    render(<ChecklistItem {...defaults} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("checkbox"));
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("applies line-through when completed", () => {
    render(<ChecklistItem {...defaults} completed={true} />);
    expect(screen.getByText("Barrier Balance Cleanser")).toHaveClass("line-through");
  });
});
