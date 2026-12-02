"use client";

type AdminStringListEditorProps = {
  label: string;
  items: string[];
  addLabel: string;
  onChange: (items: string[]) => void;
};

export default function AdminStringListEditor({
  label,
  items,
  addLabel,
  onChange,
}: AdminStringListEditorProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold text-white">{label}</h4>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="rounded-md border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:border-gold/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          + {addLabel}
        </button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-white/10 px-4 py-5 text-center text-sm text-slate-500">
          No {label.toLowerCase()} added yet.
        </p>
      ) : (
        <ol className="space-y-2">
          {items.map((item, index) => (
            <li key={index} className="flex items-center gap-2">
              <label className="sr-only" htmlFor={`${label}-${index}`}>
                {label} item {index + 1}
              </label>
              <input
                id={`${label}-${index}`}
                name={`${label.toLowerCase().replaceAll(" ", "-")}-${index}`}
                type="text"
                required
                autoComplete="off"
                value={item}
                onChange={(event) => {
                  const updated = [...items];
                  updated[index] = event.target.value;
                  onChange(updated);
                }}
                placeholder={`Enter ${label.toLowerCase()}…`}
                className="input min-w-0 flex-1 bg-slate-950 text-sm text-white focus-visible:ring-2 focus-visible:ring-gold"
              />
              <button
                type="button"
                onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
                aria-label={`Remove ${label.toLowerCase()} item ${index + 1}`}
                className="rounded-md border border-white/10 px-3 py-2 text-sm text-slate-400 transition-colors hover:border-rose-400/40 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                Remove
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
