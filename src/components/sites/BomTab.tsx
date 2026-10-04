"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Plus, Pencil, Check, X } from "lucide-react";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import type { SiteWithRelations } from "./types";

type BomItem = SiteWithRelations["bomItems"][number];

interface BomFields {
  section: string;
  category: string;
  item: string;
  quantity: string;
}

const EMPTY: BomFields = { section: "", category: "", item: "", quantity: "" };

// Insertion order is kept so sections/categories read the way they were entered.
function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(item);
  }
  return [...groups.entries()];
}

function validate(f: BomFields): string | null {
  if (!f.category.trim() || !f.item.trim() || !f.quantity.trim()) {
    return "Category, item and quantity are all required.";
  }
  return null;
}

export function BomTab({ site }: { site: SiteWithRelations }) {
  const router = useRouter();
  const [form, setForm] = useState<BomFields>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BomFields>(EMPTY);

  const sections = groupBy(site.bomItems, (b) => b.section ?? "");
  const hasSections = sections.some(([s]) => s);
  const sectionOptions = sections.map(([s]) => s).filter(Boolean);
  const categoryOptions = [...new Set(site.bomItems.map((b) => b.category))];

  async function addItem(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const invalid = validate(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/sites/${site.id}/bom`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (!res.ok) {
      setError("Could not add item.");
      return;
    }
    // Keep section/category so several items can be entered in a row
    setForm({ ...form, item: "", quantity: "" });
    router.refresh();
  }

  function startEdit(b: BomItem) {
    setError(null);
    setEditingId(b.id);
    setDraft({ section: b.section ?? "", category: b.category, item: b.item, quantity: b.quantity });
  }

  async function saveEdit(id: string) {
    const invalid = validate(draft);
    if (invalid) {
      setError(invalid);
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/bom/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    setLoading(false);
    if (!res.ok) {
      setError("Could not save item.");
      return;
    }
    setEditingId(null);
    setError(null);
    router.refresh();
  }

  async function deleteItem(id: string) {
    await fetch(`/api/bom/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div>
      <form onSubmit={addItem} className="mb-5 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <Input
          placeholder="Section (optional, e.g. PEO TV)"
          list="bom-section-options"
          value={form.section}
          onChange={(e) => setForm({ ...form, section: e.target.value })}
        />
        <Input
          placeholder="Category (e.g. Network)"
          list="bom-category-options"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        />
        <Input
          placeholder="Item"
          value={form.item}
          onChange={(e) => setForm({ ...form, item: e.target.value })}
        />
        <Input
          placeholder="Quantity (e.g. 500m)"
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
        />
        <Button type="submit" disabled={loading}>
          <Plus size={16} />
          Add
        </Button>
      </form>
      <datalist id="bom-section-options">
        {sectionOptions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="bom-category-options">
        {categoryOptions.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      {error && <p className="mb-3 text-sm text-danger">{error}</p>}

      {site.bomItems.length === 0 && (
        <p className="text-sm text-muted">No BOM items recorded yet.</p>
      )}

      <div className="space-y-8">
        {sections.map(([section, sectionItems]) => (
          <section key={section || "__none"}>
            {hasSections && (
              <h2 className="mb-3 border-b border-border pb-2 text-sm font-semibold text-foreground">
                {section || "Other items"}
                <span className="ml-2 font-normal text-muted">({sectionItems.length})</span>
              </h2>
            )}
            <div className="space-y-5">
              {groupBy(sectionItems, (b) => b.category).map(([cat, items]) => (
                <div key={cat}>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                    {cat}
                  </h3>
                  <div className="overflow-hidden rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-border">
                        {items.map((b) =>
                          editingId === b.id ? (
                            <tr key={b.id} className="bg-black/[.02]">
                              <td colSpan={3} className="px-3 py-2">
                                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_2fr_1fr_auto]">
                                  <Input
                                    aria-label="Section"
                                    placeholder="Section"
                                    list="bom-section-options"
                                    value={draft.section}
                                    onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                                  />
                                  <Input
                                    aria-label="Category"
                                    placeholder="Category"
                                    list="bom-category-options"
                                    value={draft.category}
                                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                                  />
                                  <Input
                                    aria-label="Item"
                                    placeholder="Item"
                                    value={draft.item}
                                    onChange={(e) => setDraft({ ...draft, item: e.target.value })}
                                  />
                                  <Input
                                    aria-label="Quantity"
                                    placeholder="Quantity"
                                    value={draft.quantity}
                                    onChange={(e) => setDraft({ ...draft, quantity: e.target.value })}
                                  />
                                  <div className="flex items-center justify-end gap-3">
                                    <button
                                      onClick={() => saveEdit(b.id)}
                                      disabled={loading}
                                      className="cursor-pointer text-brand-600 hover:text-brand-700"
                                      aria-label="Save item"
                                    >
                                      <Check size={17} />
                                    </button>
                                    <button
                                      onClick={() => {
                                        setEditingId(null);
                                        setError(null);
                                      }}
                                      className="cursor-pointer text-muted hover:text-foreground"
                                      aria-label="Cancel editing"
                                    >
                                      <X size={17} />
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            <tr key={b.id}>
                              <td className="px-3 py-2 whitespace-pre-wrap">{b.item}</td>
                              <td className="px-3 py-2 text-muted">{b.quantity}</td>
                              <td className="w-20 px-3 py-2 text-right whitespace-nowrap">
                                <button
                                  onClick={() => startEdit(b)}
                                  className="mr-3 cursor-pointer text-muted hover:text-foreground"
                                  aria-label="Edit item"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  onClick={() => deleteItem(b.id)}
                                  className="cursor-pointer text-muted hover:text-danger"
                                  aria-label="Delete item"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
