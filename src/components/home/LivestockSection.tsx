import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const LIVESTOCK_CATEGORIES = ["All", "Cattle", "Hogs", "Goats", "Poultry"] as const;

const PREVIEW_PLACEHOLDERS = [
  {
    sku: "DF-C01",
    category: "Cattle",
    name: "Brahman Cross Heifer",
    specs: "14 mos · ~280 kg · Vaccinated",
    price: "₱62,000",
    askForPrice: false,
    statusLabel: "Available",
    badgeVariant: "available" as const,
  },
  {
    sku: "DF-H02",
    category: "Hogs",
    name: "Large White Grower Batch",
    specs: "4 mos · ~65 kg avg · Dewormed",
    price: null,
    askForPrice: true,
    statusLabel: "Available",
    badgeVariant: "available" as const,
  },
];

export function LivestockSection() {
  const [activeCategory, setActiveCategory] = useState<string>("All");

  return (
    <section id="livestock" className="scroll-mt-20 border-b border-stone-hairline bg-cream py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
              Live Animals
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-ink sm:text-3xl">
              Available Livestock
            </h2>
          </div>

          <Link
            to="/livestock"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
          >
            View full catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Category Filter Strip */}
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter livestock by category">
          {LIVESTOCK_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-forest text-cream"
                    : "border border-stone-border bg-card text-ink-muted hover:text-ink"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Sprint 1 Preview Shell Grid (wired to Supabase in Sprints 2–3) */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PREVIEW_PLACEHOLDERS.filter(
            (item) => activeCategory === "All" || item.category === activeCategory
          ).map((item) => (
            <Card key={item.sku} className="flex flex-col overflow-hidden">
              <div className="relative aspect-[16/10] bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
                <span className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                  Photo · {item.category}
                </span>
                <Badge variant={item.badgeVariant} className="absolute top-2.5 right-2.5">
                  {item.statusLabel}
                </Badge>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                <div>
                  <p className="font-mono text-xs text-ink-subtle">
                    {item.sku} · {item.category}
                  </p>
                  <h3 className="mt-0.5 font-serif text-lg font-medium text-ink">{item.name}</h3>
                  <p className="mt-1 font-mono text-xs text-ink-muted">{item.specs}</p>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-stone-hairline pt-3">
                  {item.askForPrice || !item.price ? (
                    <span className="font-serif text-base italic text-terracotta">
                      Ask for Price
                    </span>
                  ) : (
                    <span className="font-mono text-base font-semibold text-ink">{item.price}</span>
                  )}
                  <a href="#contact">
                    <Button size="sm">
                      {item.askForPrice ? "Inquire for Price" : "Reserve"}
                    </Button>
                  </a>
                </div>
              </div>
            </Card>
          ))}

          <Card className="flex flex-col items-center justify-center border-dashed bg-sand/35 p-6 text-center">
            <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
              Live Catalog Slot
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Supabase livestock inventory connects in Sprint 2–3.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
