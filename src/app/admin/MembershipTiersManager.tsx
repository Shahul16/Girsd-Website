"use client";

import type { FormEvent } from "react";
import type { MembershipTier } from "@/lib/data/memberships";
import AdminStringListEditor from "./AdminStringListEditor";

type MembershipTiersManagerProps = {
  tiers: MembershipTier[];
  saving: boolean;
  onChange: (tiers: MembershipTier[]) => void;
  onSave: () => Promise<boolean>;
};

function uniqueId(prefix: string, existingIds: string[]) {
  let id = prefix;
  let suffix = 2;
  while (existingIds.includes(id)) {
    id = `${prefix}-${suffix}`;
    suffix += 1;
  }
  return id;
}

export default function MembershipTiersManager({
  tiers,
  saving,
  onChange,
  onSave,
}: MembershipTiersManagerProps) {
  function updateTier(index: number, updates: Partial<MembershipTier>) {
    onChange(tiers.map((tier, itemIndex) =>
      itemIndex === index ? { ...tier, ...updates } : tier
    ));
  }

  function addTier() {
    onChange([
      ...tiers,
      {
        id: uniqueId("new-membership-tier", tiers.map((tier) => tier.id)),
        name: "New Membership Tier",
        price: 0,
        audience: "",
        benefits: [],
      },
    ]);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave();
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-xl font-bold text-white">Membership Tiers</h2>
            <span className="rounded-full bg-gold/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-gold">
              {tiers.length} {tiers.length === 1 ? "tier" : "tiers"}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Manage tier pricing and benefits. Tier IDs stay fixed so existing applications remain linked.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={addTier}
            disabled={saving}
            className="rounded-md border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-gold/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Add Tier
          </button>
          <button type="submit" disabled={saving} className="btn-gold px-5 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? "Saving…" : "Save Membership Tiers"}
          </button>
        </div>
      </div>

      {tiers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center">
          <h3 className="font-semibold text-white">No membership tiers yet</h3>
          <p className="mt-1 text-sm text-slate-400">Add a tier to make a membership option available.</p>
          <button
            type="button"
            onClick={addTier}
            disabled={saving}
            className="btn-gold mt-5 px-5 py-2 text-xs disabled:opacity-50"
          >
            + Add First Tier
          </button>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {tiers.map((tier, index) => (
            <article key={tier.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                    Membership tier {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-1 break-words font-display text-lg font-bold text-white">
                    {tier.name || "Untitled tier"}
                  </h3>
                  <p className="mt-1 break-all font-mono text-xs text-slate-500">Tier ID: {tier.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Remove “${tier.name || "this tier"}” from the available membership options? Existing applications may reference it.`)) {
                      onChange(tiers.filter((_, itemIndex) => itemIndex !== index));
                    }
                  }}
                  aria-label={`Remove ${tier.name || "membership tier"}`}
                  className="rounded-md border border-rose-400/20 px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:border-rose-400/50 hover:bg-rose-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Remove Tier
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Tier name
                  <input
                    name={`membership-tier-name-${index}`}
                    type="text"
                    required
                    autoComplete="off"
                    value={tier.name}
                    onChange={(event) => updateTier(index, { name: event.target.value })}
                    className="input mt-1.5 w-full bg-slate-950 text-sm text-white focus-visible:ring-2 focus-visible:ring-gold"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-300">
                  Annual fee (GBP)
                  <input
                    type="number"
                    name={`membership-tier-price-${index}`}
                    min="0"
                    step="1"
                    inputMode="numeric"
                    required
                    autoComplete="off"
                    value={tier.price}
                    onChange={(event) => updateTier(index, { price: Number(event.target.value) })}
                    className="input mt-1.5 w-full bg-slate-950 text-sm tabular-nums text-white focus-visible:ring-2 focus-visible:ring-gold"
                  />
                </label>
              </div>

              <label className="mt-4 block text-xs font-semibold text-slate-300">
                Intended audience
                <textarea
                  name={`membership-tier-audience-${index}`}
                  required
                  autoComplete="off"
                  rows={2}
                  value={tier.audience}
                  onChange={(event) => updateTier(index, { audience: event.target.value })}
                  className="input mt-1.5 w-full resize-y bg-slate-950 text-sm leading-relaxed text-white focus-visible:ring-2 focus-visible:ring-gold"
                />
              </label>

              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-300">
                <input
                  name={`membership-tier-featured-${index}`}
                  type="checkbox"
                  checked={Boolean(tier.featured)}
                  autoComplete="off"
                  onChange={(event) => updateTier(index, { featured: event.target.checked || undefined })}
                  className="h-4 w-4 rounded border-white/20 bg-slate-950 text-gold accent-gold focus-visible:ring-2 focus-visible:ring-gold"
                />
                Feature this tier on the Membership page
              </label>

              <div className="mt-5 border-t border-white/10 pt-4">
                <AdminStringListEditor
                  label="Benefits"
                  items={tier.benefits}
                  addLabel="Add benefit"
                  onChange={(benefits) => updateTier(index, { benefits })}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </form>
  );
}
