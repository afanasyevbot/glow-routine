"use client";
import { useState, useEffect } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CATEGORIES, TABS, type Category, type Tab } from "@/lib/constants";
import { sanitizeText } from "@/lib/validators";

interface AddItemModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (item: { name: string; category: string; tab: string; dose: string; note: string; frequency: string; started_at: string | null; estimated_days: number | null }) => Promise<void>;
  defaultTab?: Tab;
  editItem?: { name: string; category: string; tab: string; dose: string; note: string; frequency?: string; started_at?: string | null; estimated_days?: number | null } | null;
}

export function AddItemModal({ open, onClose, onSave, defaultTab = "am", editItem }: AddItemModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("cleanser");
  const [tab, setTab] = useState<Tab>(defaultTab);
  const [dose, setDose] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [trackSupply, setTrackSupply] = useState(false);
  const [startedAt, setStartedAt] = useState(new Date().toISOString().split("T")[0]);
  const [estimatedDays, setEstimatedDays] = useState("");
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    if (editItem) {
      setName(editItem.name);
      setCategory(editItem.category as Category);
      setTab(editItem.tab as Tab);
      setDose(editItem.dose);
      setNote(editItem.note);
      setFrequency(editItem.frequency || "daily");
      setTrackSupply(!!editItem.started_at);
      setStartedAt(editItem.started_at ?? new Date().toISOString().split("T")[0]);
      setEstimatedDays(editItem.estimated_days?.toString() ?? "");
    } else {
      setName(""); setCategory("cleanser"); setTab(defaultTab);
      setDose(""); setNote(""); setFrequency("daily");
      setTrackSupply(false);
      setStartedAt(new Date().toISOString().split("T")[0]);
      setEstimatedDays("");
    }
    setNameError("");
  }, [editItem, defaultTab, open]);

  const handleSave = async () => {
    const cleanName = sanitizeText(name, 60);
    if (!cleanName) { setNameError("Please enter a product name"); return; }
    setSaving(true);
    try {
      const days = estimatedDays ? parseInt(estimatedDays, 10) : null;
      await onSave({
        name: cleanName, category, tab, dose, note, frequency,
        started_at: trackSupply ? startedAt : null,
        estimated_days: trackSupply && days && days > 0 ? days : null,
      });
      onClose();
    } catch {
      setNameError("Failed to save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={editItem ? "Edit item" : "Add item"}>
      <input
        type="text"
        placeholder="Product name"
        aria-label="Product name"
        value={name}
        onChange={(e) => { setName(e.target.value); setNameError(""); }}
        maxLength={60}
        className={`w-full rounded-xl border-[1.5px] ${nameError ? "border-red-500" : "border-[#e0d6e8]"} bg-white px-3.5 py-3 text-base text-glow-text outline-none focus:border-glow-primary mb-1`}
        autoFocus
      />
      <div className="flex justify-between mb-2.5">
        {nameError && <span className="text-xs text-red-500">{nameError}</span>}
        <span className="text-xs text-glow-muted ml-auto">{name.length} / 60</span>
      </div>

      <div className="flex gap-2 mb-2.5">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
          className="flex-1 rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3 py-2.5 text-sm text-glow-text outline-none focus:border-glow-primary"
        >
          {Object.entries(CATEGORIES).map(([key, val]) => (
            <option key={key} value={key}>{val.label}</option>
          ))}
        </select>
        <select
          value={tab}
          onChange={(e) => setTab(e.target.value as Tab)}
          className="flex-1 rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3 py-2.5 text-sm text-glow-text outline-none focus:border-glow-primary"
        >
          {Object.entries(TABS).map(([key, val]) => (
            <option key={key} value={key}>{val.label}</option>
          ))}
        </select>
      </div>

      <div className="flex gap-2 mb-2.5">
        <button
          type="button"
          onClick={() => setFrequency("daily")}
          className={`flex-1 rounded-xl border-[1.5px] px-3 py-2.5 text-sm font-medium transition ${
            frequency === "daily"
              ? "border-glow-primary bg-glow-primary-bg text-glow-primary"
              : "border-[#e0d6e8] bg-white text-glow-muted"
          }`}
        >
          Daily
        </button>
        <button
          type="button"
          onClick={() => setFrequency("every_other_day")}
          className={`flex-1 rounded-xl border-[1.5px] px-3 py-2.5 text-sm font-medium transition ${
            frequency === "every_other_day"
              ? "border-glow-primary bg-glow-primary-bg text-glow-primary"
              : "border-[#e0d6e8] bg-white text-glow-muted"
          }`}
        >
          Every other day
        </button>
        <button
          type="button"
          onClick={() => setFrequency("weekly")}
          className={`flex-1 rounded-xl border-[1.5px] px-3 py-2.5 text-sm font-medium transition ${
            frequency === "weekly"
              ? "border-glow-primary bg-glow-primary-bg text-glow-primary"
              : "border-[#e0d6e8] bg-white text-glow-muted"
          }`}
        >
          Weekly
        </button>
      </div>

      <input
        type="text"
        placeholder="Dose (e.g. 1 capsule, 2 drops)"
        aria-label="Dose"
        value={dose}
        onChange={(e) => setDose(e.target.value)}
        maxLength={60}
        className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3.5 py-3 text-base text-glow-text outline-none focus:border-glow-primary mb-2.5"
      />
      <input
        type="text"
        placeholder="Note (optional)"
        aria-label="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={80}
        className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3.5 py-3 text-base text-glow-text outline-none focus:border-glow-primary mb-4"
      />

      {/* Track supply toggle */}
      <div className="mb-4 rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3.5 py-3">
        <button
          type="button"
          className="flex w-full items-center justify-between"
          onClick={() => setTrackSupply((v) => !v)}
        >
          <div>
            <div className="text-sm font-medium text-glow-text">Track supply</div>
            <div className="text-xs text-glow-muted mt-0.5">Get a badge when running low</div>
          </div>
          <div className={`relative h-6 w-10 rounded-full transition-colors duration-200 ${trackSupply ? "bg-glow-primary" : "bg-[#d4c4d4]"}`}>
            <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${trackSupply ? "translate-x-4" : "translate-x-0.5"}`} />
          </div>
        </button>

        {trackSupply && (
          <div className="mt-3 flex gap-2">
            <div className="flex-1">
              <div className="text-xs text-glow-muted mb-1">Started on</div>
              <input
                type="date"
                value={startedAt}
                onChange={(e) => setStartedAt(e.target.value)}
                className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3 py-2 text-sm text-glow-text outline-none focus:border-glow-primary"
              />
            </div>
            <div className="w-28">
              <div className="text-xs text-glow-muted mb-1">Days supply</div>
              <input
                type="number"
                placeholder="Auto"
                value={estimatedDays}
                onChange={(e) => setEstimatedDays(e.target.value)}
                min={1}
                max={365}
                className="w-full rounded-xl border-[1.5px] border-[#e0d6e8] bg-white px-3 py-2 text-sm text-glow-text outline-none focus:border-glow-primary"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
        <Button className="flex-1" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : editItem ? "Save" : "Add"}
        </Button>
      </div>
    </BottomSheet>
  );
}
