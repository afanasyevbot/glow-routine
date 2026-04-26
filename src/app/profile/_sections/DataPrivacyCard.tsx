"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

async function exportData() {
  const res = await fetch("/api/account/export");
  if (!res.ok) return;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `glow-routine-export-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataPrivacyCard() {
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      if (res.ok) window.location.href = "/login";
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Card className="mb-3">
        <div className="text-[13px] font-medium text-glow-text mb-3">Data & Privacy</div>
        <Button variant="secondary" className="w-full mb-2 text-sm" onClick={exportData}>
          Export my data
        </Button>
        <Button variant="secondary" className="w-full mb-2 text-sm" onClick={() => setShowConfirm(true)}>
          Delete my account
        </Button>
        <p className="text-[11px] text-glow-muted text-center">
          This permanently deletes your account, all routines, check-ins, and photos.
        </p>
      </Card>

      {showConfirm && (
        <Card className="mb-3 border-red-200">
          <div className="text-sm font-semibold text-red-600 mb-2">Are you sure?</div>
          <p className="text-xs text-glow-muted mb-3">This cannot be undone. All your data will be permanently deleted.</p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowConfirm(false)}>Cancel</Button>
            <Button variant="danger" className="flex-1" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete everything"}
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}
