import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";

const CATEGORIES = ["All", "Cattle", "Hogs", "Goats", "Poultry"] as const;
const STATUSES = ["All Statuses", "Available", "Reserved", "Sold"] as const;

export function LivestockCatalogPage() {
  const [category, setCategory] = useState<string>("All");
  const [status, setStatus] = useState<string>("All Statuses");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="mt-4">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
          Full Catalog
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-ink sm:text-4xl">
          Live Animals &amp; Farm Stock
        </h1>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">
          Filter current cattle, hogs, goats, and poultry by category and availability.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-col gap-3 border-y border-stone-hairline py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                category === item
                  ? "bg-forest text-cream"
                  : "border border-stone-border bg-card text-ink-muted hover:text-ink"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUSES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setStatus(item)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                status === item
                  ? "bg-sand text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <Card className="mt-8 border-dashed bg-sand/40 p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
          Catalog Shell · {category} · {status}
        </p>
        <p className="mt-2 text-sm text-ink-muted">
          Live filterable product cards and detail links connect in Sprint 2–3.
        </p>
      </Card>
    </div>
  );
}
