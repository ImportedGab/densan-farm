import { useState } from "react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Card } from "@/components/ui/card";
import type { Product } from "@/types/database";

const MEAT_CATEGORIES = ["All", "Beef", "Pork", "Goat", "Poultry"] as const;

interface MeatsSectionProps {
  products: Product[];
  loading: boolean;
  onSelectForInquiry: (product: Product) => void;
  onQuickView: (product: Product) => void;
}

export function MeatsSection({
  products,
  loading,
  onSelectForInquiry,
  onQuickView,
}: MeatsSectionProps) {
  const [activeCut, setActiveCut] = useState<string>("All");

  const filtered = products.filter((item) => {
    if (item.listing_type !== "meat") return false;
    if (
      activeCut !== "All" &&
      item.category.toLowerCase() !== activeCut.toLowerCase()
    ) {
      return false;
    }
    return true;
  });

  return (
    <section
      id="meats"
      className="scroll-mt-20 border-b border-stone-hairline bg-sand/60 py-12 md:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            Butcher Cuts
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink sm:text-3xl">
            Farm Meats &amp; Cuts
          </h2>
        </div>

        {/* Cut Filter Strip */}
        <div
          className="mt-6 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter farm meats by cut"
        >
          {MEAT_CATEGORIES.map((cut) => {
            const active = activeCut === cut;
            return (
              <button
                key={cut}
                type="button"
                onClick={() => setActiveCut(cut)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-terracotta text-cream"
                    : "border border-stone-border bg-card text-ink-muted hover:text-ink"
                }`}
              >
                {cut}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="h-72 animate-pulse bg-cream/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Card className="mt-6 border-dashed bg-cream/60 p-8 text-center">
            <p className="text-sm text-ink-muted">
              No meat cuts match this filter right now.
            </p>
          </Card>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onSelectForInquiry={onSelectForInquiry}
                onQuickView={onQuickView}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
