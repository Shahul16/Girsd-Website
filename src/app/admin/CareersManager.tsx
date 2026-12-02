"use client";

import type { FormEvent } from "react";
import type { JobOpening } from "@/lib/data/careers";
import AdminStringListEditor from "./AdminStringListEditor";

type CareersManagerProps = {
  openings: JobOpening[];
  saving: boolean;
  onChange: (openings: JobOpening[]) => void;
  onSave: () => Promise<boolean>;
};

const jobTypes: JobOpening["type"][] = [
  "Full-time",
  "Part-time",
  "Contract",
  "Freelance",
  "Internship / Part-time",
  "Internship",
];

function uniqueId(prefix: string, existingIds: string[]) {
  let id = prefix;
  let suffix = 2;
  while (existingIds.includes(id)) {
    id = `${prefix}-${suffix}`;
    suffix += 1;
  }
  return id;
}

function CareerField({
  label,
  value,
  onChange,
  required = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block text-xs font-semibold text-slate-300">
      {label}
      <input
        name={label.toLowerCase().replaceAll(" ", "-")}
        type="text"
        required={required}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="input mt-1.5 w-full bg-slate-950 text-sm text-white focus-visible:ring-2 focus-visible:ring-gold"
      />
    </label>
  );
}

export default function CareersManager({
  openings,
  saving,
  onChange,
  onSave,
}: CareersManagerProps) {
  function updateOpening(index: number, updates: Partial<JobOpening>) {
    onChange(openings.map((opening, itemIndex) =>
      itemIndex === index ? { ...opening, ...updates } : opening
    ));
  }

  function addOpening() {
    onChange([
      ...openings,
      {
        id: uniqueId("new-opening", openings.map((opening) => opening.id)),
        title: "New position",
        department: "",
        type: "Full-time",
        location: "",
        salary: "",
        package: "",
        summary: "",
        responsibilities: [],
        requirements: [],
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
            <h2 className="font-display text-xl font-bold text-white">Career Listings</h2>
            <span className="rounded-full bg-gold/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-gold">
              {openings.length} {openings.length === 1 ? "opening" : "openings"}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Update the live Careers page with structured fields. Save changes when you’re ready.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={addOpening}
            disabled={saving}
            className="rounded-md border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-gold/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Add Opening
          </button>
          <button type="submit" disabled={saving} className="btn-gold px-5 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? "Saving…" : "Save Careers"}
          </button>
        </div>
      </div>

      {openings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center">
          <h3 className="font-semibold text-white">No career listings yet</h3>
          <p className="mt-1 text-sm text-slate-400">Add an opening to start building your Careers page.</p>
          <button
            type="button"
            onClick={addOpening}
            disabled={saving}
            className="btn-gold mt-5 px-5 py-2 text-xs disabled:opacity-50"
          >
            + Add First Opening
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {openings.map((opening, index) => (
            <article key={opening.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                    Opening {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-1 break-words font-display text-lg font-bold text-white">
                    {opening.title || "Untitled opening"}
                  </h3>
                  <p className="mt-1 break-all font-mono text-xs text-slate-500">
                    Listing ID: {opening.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Remove “${opening.title || "this opening"}” from the Careers page?`)) {
                      onChange(openings.filter((_, itemIndex) => itemIndex !== index));
                    }
                  }}
                  aria-label={`Remove ${opening.title || "career opening"}`}
                  className="rounded-md border border-rose-400/20 px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:border-rose-400/50 hover:bg-rose-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Remove Opening
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <CareerField label="Job title" value={opening.title} onChange={(title) => updateOpening(index, { title })} />
                <CareerField label="Department" value={opening.department} onChange={(department) => updateOpening(index, { department })} />
                <label className="block text-xs font-semibold text-slate-300">
                  Employment type
                  <select
                    name={`opening-${index}-employment-type`}
                    value={opening.type}
                    autoComplete="off"
                    onChange={(event) => {
                      const type = jobTypes.find((option) => option === event.target.value);
                      if (type) updateOpening(index, { type });
                    }}
                    className="input mt-1.5 w-full bg-slate-950 text-sm text-white focus-visible:ring-2 focus-visible:ring-gold"
                  >
                    {jobTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </label>
                <CareerField label="Location" value={opening.location} onChange={(location) => updateOpening(index, { location })} />
                <CareerField label="Salary or compensation" value={opening.salary} onChange={(salary) => updateOpening(index, { salary })} />
                <CareerField label="Package and benefits" value={opening.package} onChange={(value) => updateOpening(index, { package: value })} />
                <CareerField
                  label="Highlight (optional)"
                  value={opening.highlight ?? ""}
                  required={false}
                  onChange={(highlight) => updateOpening(index, { highlight: highlight || undefined })}
                />
              </div>

              <label className="mt-4 block text-xs font-semibold text-slate-300">
                Role summary
                <textarea
                  name={`opening-${index}-summary`}
                  required
                  autoComplete="off"
                  rows={3}
                  value={opening.summary}
                  onChange={(event) => updateOpening(index, { summary: event.target.value })}
                  className="input mt-1.5 w-full resize-y bg-slate-950 text-sm leading-relaxed text-white focus-visible:ring-2 focus-visible:ring-gold"
                />
              </label>

              <div className="mt-5 grid gap-6 lg:grid-cols-2">
                <AdminStringListEditor
                  label="Responsibilities"
                  items={opening.responsibilities}
                  addLabel="Add responsibility"
                  onChange={(responsibilities) => updateOpening(index, { responsibilities })}
                />
                <AdminStringListEditor
                  label="Requirements"
                  items={opening.requirements}
                  addLabel="Add requirement"
                  onChange={(requirements) => updateOpening(index, { requirements })}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </form>
  );
}
