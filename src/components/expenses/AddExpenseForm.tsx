"use client";

import { useRef, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input, Select, FieldGroup } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { EXPENSE_TYPE_VALUES } from "@/lib/validation";

export function AddExpenseForm({
  sites,
}: {
  sites: { id: string; customerName: string }[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const emptyForm = {
    siteId: "",
    date: today,
    type: "PickMe",
    tripId: "",
    transportMode: "Bus",
    fromLocation: "",
    toLocation: "",
    purpose: "",
    amount: "",
    distanceKm: "",
  };
  const [form, setForm] = useState(emptyForm);
  const isTrip = form.type === "PickMe" || form.type === "Public transport";
  const route =
    isTrip && (form.fromLocation || form.toLocation)
      ? `${form.fromLocation} → ${form.toLocation}`
      : "";
  // Trips describe themselves; only Food/Other need a typed purpose
  const autoPurpose = isTrip
    ? [form.type === "Public transport" ? form.transportMode : form.type, route]
        .filter(Boolean)
        .join(": ")
    : form.type === "Food"
      ? "Food"
      : "";

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData();
    if (form.siteId) formData.append("siteId", form.siteId);
    formData.append("date", form.date);
    formData.append("type", form.type);
    if (isTrip) {
      formData.append("fromLocation", form.fromLocation);
      formData.append("toLocation", form.toLocation);
    }
    if (form.type === "PickMe") formData.append("tripId", form.tripId);
    if (form.type === "Public transport") formData.append("transportMode", form.transportMode);
    formData.append("purpose", form.purpose.trim() || autoPurpose);
    formData.append("amount", form.amount);
    if (form.distanceKm) formData.append("distanceKm", form.distanceKm);
    const receipt = fileInputRef.current?.files?.[0];
    if (receipt) formData.append("receipt", receipt);

    const res = await fetch("/api/expenses", { method: "POST", body: formData });

    setLoading(false);

    if (!res.ok) {
      setError("Could not save this expense.");
      return;
    }

    setForm(emptyForm);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus size={16} />
        Add expense
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Add travel expense">
        <form onSubmit={onSubmit}>
          <FieldGroup label="Related site (optional)" htmlFor="siteId">
            <Select
              id="siteId"
              value={form.siteId}
              onChange={(e) => update("siteId", e.target.value)}
            >
              <option value="">— None —</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.customerName}
                </option>
              ))}
            </Select>
          </FieldGroup>

          <FieldGroup label="Date" htmlFor="date">
            <Input
              id="date"
              type="date"
              required
              value={form.date}
              onChange={(e) => update("date", e.target.value)}
            />
          </FieldGroup>

          <FieldGroup label="Type" htmlFor="type">
            <Select id="type" value={form.type} onChange={(e) => update("type", e.target.value)}>
              {EXPENSE_TYPE_VALUES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </FieldGroup>

          {form.type === "PickMe" && (
            <FieldGroup label="Trip ID" htmlFor="tripId">
              <Input
                id="tripId"
                value={form.tripId}
                onChange={(e) => update("tripId", e.target.value)}
              />
            </FieldGroup>
          )}

          {form.type === "Public transport" && (
            <FieldGroup label="Mode" htmlFor="transportMode">
              <Select
                id="transportMode"
                value={form.transportMode}
                onChange={(e) => update("transportMode", e.target.value)}
              >
                <option value="Bus">Bus</option>
                <option value="Train">Train</option>
              </Select>
            </FieldGroup>
          )}

          {isTrip && (
            <div className="grid grid-cols-2 gap-3">
              <FieldGroup
                label={form.type === "PickMe" ? "Pickup location" : "In location"}
                htmlFor="fromLocation"
              >
                <Input
                  id="fromLocation"
                  required
                  value={form.fromLocation}
                  onChange={(e) => update("fromLocation", e.target.value)}
                />
              </FieldGroup>
              <FieldGroup
                label={form.type === "PickMe" ? "Drop-off location" : "Out location"}
                htmlFor="toLocation"
              >
                <Input
                  id="toLocation"
                  required
                  value={form.toLocation}
                  onChange={(e) => update("toLocation", e.target.value)}
                />
              </FieldGroup>
            </div>
          )}

          <FieldGroup
            label={autoPurpose ? "Purpose (optional)" : "Purpose"}
            htmlFor="purpose"
            hint={autoPurpose ? `Leave blank to use "${autoPurpose}"` : undefined}
          >
            <Input
              id="purpose"
              required={!autoPurpose}
              placeholder="e.g. Site visit — Kelaniya"
              value={form.purpose}
              onChange={(e) => update("purpose", e.target.value)}
            />
          </FieldGroup>

          <div className="grid grid-cols-2 gap-3">
            <FieldGroup label="Amount (LKR)" htmlFor="amount">
              <Input
                id="amount"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => update("amount", e.target.value)}
              />
            </FieldGroup>
            <FieldGroup label="Distance (km)" htmlFor="distanceKm">
              <Input
                id="distanceKm"
                type="number"
                min="0"
                step="0.1"
                value={form.distanceKm}
                onChange={(e) => update("distanceKm", e.target.value)}
              />
            </FieldGroup>
          </div>

          <FieldGroup
            label="Bill / receipt image (optional)"
            htmlFor="receipt"
            hint="Photo of the receipt or bill for this expense."
          >
            <input
              ref={fileInputRef}
              id="receipt"
              type="file"
              accept="image/*"
              capture="environment"
              className="block w-full text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white"
            />
          </FieldGroup>

          {error && <p className="mb-3 text-sm text-danger">{error}</p>}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Saving..." : "Add expense"}
          </Button>
        </form>
      </Modal>
    </>
  );
}
