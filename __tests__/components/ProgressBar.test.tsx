import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProgressBar } from "@/components/ui/ProgressBar";

describe("ProgressBar", () => {
  it("renders with correct percentage", () => {
    render(<ProgressBar value={75} label="AM Skin" count="3 of 4 done" />);
    expect(screen.getByText("AM Skin")).toBeInTheDocument();
    expect(screen.getByText("3 of 4 done")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
  });

  it("renders 0% without crashing", () => {
    render(<ProgressBar value={0} label="PM Skin" count="0 of 5 done" />);
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("clamps to 100%", () => {
    render(<ProgressBar value={150} label="Test" count="5 of 5" />);
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("has correct ARIA attributes", () => {
    render(<ProgressBar value={50} label="AM Skin" count="2 of 4 done" />);
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "50");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
  });
});
