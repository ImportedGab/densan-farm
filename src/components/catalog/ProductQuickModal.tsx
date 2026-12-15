import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Copy, X } from "lucide-react";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  formatPricePHP,
  shouldShowPrice,
  type Product,
} from "@/types/database";

interface ProductQuickModalProps {
  product: Product | null;
  onClose: () => void;
  onReserveOrOrder: (product: Product) => void;
}

export function ProductQuickModal({
  product,
  onClose,
  onReserveOrOrder,
}: ProductQuickModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!product) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const showPrice = shouldShowPrice(product);
  const isUnavailable = product.status === "sold" || product.status === "sold_out";
  const ctaLabel = isUnavailable
    ? product.status === "sold"
      ? "Sold"
      : "Sold Out"
    : !showPrice
    ? "Inquire for Price"
    : product.listing_type === "meat"
    ? "Order Cut"
    : "Reserve Animal";

  async function handleCopyLink() {
    if (!product) return;
    const url = `${window.location.origin}/livestock/${product.sku}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-stone-border bg-card shadow-xl sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
              Photo · {product.category}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-cream/95 text-ink shadow-xs hover:bg-cream cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-ink-subtle">
              {product.sku} · {product.category}
            </span>
            <StatusBadge
              status={product.status}
              listingType={product.listing_type}
            />
          </div>

          <div>
            <h3
              id="quick-modal-title"
              className="font-serif text-2xl font-medium text-ink"
            >
              {product.name}
            </h3>
            {product.description && (
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {product.description}
              </p>
            )}
          </div>

          {/* Structured Spec Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-stone-hairline bg-cream/70 p-3.5 text-xs">
            {product.listing_type === "livestock" ? (
              <>
                <div>
                  <span className="font-mono uppercase text-[10px] text-ink-subtle">
                    Breed
                  </span>
                  <p className="mt-0.5 font-medium text-ink">
                    {product.details.breed ?? "—"}
                  </p>
                </div>
                <div>
                  <span className="font-mono uppercase text-[10px] text-ink-subtle">
                    Age / Weight
                  </span>
                  <p className="mt-0.5 font-mono font-medium text-ink">
                    {[
                      product.details.age,
                      product.details.weight_kg
                        ? `~${product.details.weight_kg} kg`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </p>
                </div>
                <div className="col-span-2 border-t border-stone-hairline pt-2">
                  <span className="font-mono uppercase text-[10px] text-ink-subtle">
                    Vaccination / Health
                  </span>
                  <p className="mt-0.5 font-medium text-forest">
                    {product.details.vaccines ?? "Recorded at farm"}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="font-mono uppercase text-[10px] text-ink-subtle">
                    Packaging
                  </span>
                  <p className="mt-0.5 font-medium text-ink">
                    {product.details.packaging ?? `1 ${product.unit}`}
                  </p>
                </div>
                <div>
                  <span className="font-mono uppercase text-[10px] text-ink-subtle">
                    Available Stock
                  </span>
                  <p className="mt-0.5 font-mono font-medium text-ink">
                    {product.stock_qty} {product.unit}
                  </p>
                </div>
                <div className="col-span-2 border-t border-stone-hairline pt-2">
                  <span className="font-mono uppercase text-[10px] text-ink-subtle">
                    Handling
                  </span>
                  <p className="mt-0.5 font-medium text-ink">
                    {product.details.cold_chain ?? "Chilled 0–4°C"}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Price + Primary CTA */}
          <div className="flex items-center justify-between gap-3 border-t border-stone-hairline pt-4">
            {showPrice && product.price !== null ? (
              <div>
                <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                  Price
                </span>
                <span className="font-mono text-xl font-semibold text-ink">
                  {formatPricePHP(product.price)}{" "}
                  <span className="text-xs font-normal text-ink-subtle">
                    / {product.unit}
                  </span>
                </span>
              </div>
            ) : (
              <span className="font-serif text-lg italic text-terracotta">
                Ask for Price
              </span>
            )}

            <Button
              disabled={isUnavailable}
              variant={product.listing_type === "meat" ? "terracotta" : "default"}
              onClick={() => onReserveOrOrder(product)}
            >
              {ctaLabel}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopyLink}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Link Copied" : "Copy Share Link"}
            </button>

            <Link
              to={`/livestock/${product.sku}`}
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline"
            >
              Open Full Page
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
