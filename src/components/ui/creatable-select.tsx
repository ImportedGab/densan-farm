import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";

interface CreatableSelectProps {
  id?: string;
  value: string;
  options: readonly string[];
  onChange: (nextValue: string) => void;
  addLabel?: string;
  addPlaceholder?: string;
  formatOption?: (opt: string) => string;
  normalizeNewOption?: (raw: string) => string;
}

export function CreatableSelect({
  id,
  value,
  options,
  onChange,
  addLabel = "Add new...",
  addPlaceholder = "Type custom value...",
  formatOption = (opt) => opt,
  normalizeNewOption = (raw) => raw.trim(),
}: CreatableSelectProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [customItems, setCustomItems] = useState<string[]>([]);

  const mergedOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];

    const pushUnique = (item: string) => {
      const clean = item.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    };

    options.forEach(pushUnique);
    customItems.forEach(pushUnique);
    if (value) pushUnique(value);

    return list;
  }, [options, customItems, value]);

  useEffect(() => {
    if (!open) {
      setAdding(false);
      setDraft("");
      return;
    }

    function handlePointerDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (adding) {
      inputRef.current?.focus();
    }
  }, [adding]);

  function commitCustomOption() {
    const normalized = normalizeNewOption(draft);
    if (!normalized) return;

    const existingMatch = mergedOptions.find(
      (opt) => opt.toLowerCase() === normalized.toLowerCase()
    );
    const finalValue = existingMatch ?? normalized;

    if (!existingMatch) {
      setCustomItems((prev) => [...prev, finalValue]);
    }

    onChange(finalValue);
    setDraft("");
    setAdding(false);
    setOpen(false);
  }

  function handleDraftKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      commitCustomOption();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setAdding(false);
      setDraft("");
    }
  }

  return (
    <div ref={containerRef} className="relative mt-1">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-10 w-full items-center justify-between rounded-md border border-stone-border bg-card px-3 py-2 text-left text-base text-ink transition-colors hover:border-forest/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 cursor-pointer md:text-sm"
      >
        <span className="truncate">{value ? formatOption(value) : "Select..."}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-subtle transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 z-30 mt-1.5 w-full overflow-hidden rounded-lg border border-stone-border bg-card shadow-lg"
        >
          <div className="max-h-48 overflow-y-auto p-1">
            {mergedOptions.map((opt) => {
              const selected = opt.toLowerCase() === value.toLowerCase();
              return (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                    selected
                      ? "bg-sand/80 font-medium text-forest"
                      : "text-ink hover:bg-sand/45"
                  }`}
                >
                  <span className="truncate">{formatOption(opt)}</span>
                  {selected && <Check className="h-4 w-4 shrink-0 text-forest" />}
                </button>
              );
            })}
          </div>

          <div className="border-t border-stone-hairline bg-cream/75 p-1.5">
            {!adding ? (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="flex w-full items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-forest transition-colors hover:bg-sand/75 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                {addLabel}
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleDraftKeyDown}
                  placeholder={addPlaceholder}
                  className="h-8 min-w-0 flex-1 rounded border border-stone-border bg-card px-2.5 text-base text-ink placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 sm:text-xs"
                />
                <button
                  type="button"
                  onClick={commitCustomOption}
                  disabled={!draft.trim()}
                  className="h-8 shrink-0 rounded bg-forest px-2.5 text-xs font-medium text-cream transition-colors hover:bg-forest/90 disabled:opacity-45 cursor-pointer"
                >
                  Add
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
