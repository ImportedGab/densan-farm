import { Link } from "react-router-dom";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  formatPricePHP,
  getLiveLivestockAge,
  shouldShowPrice,
  type Product,
} from "@/types/database";

interface ProductCardProps {
  product: Product;
  onOpenOrderModal?: (product: Product) => void;
}

function getConciseSpecLine(product: Product): string {
  const parts: string[] = [];

  if (product.listing_type === "livestock") {
    const liveAge = getLiveLivestockAge(product);
    if (liveAge) parts.push(liveAge);
    if (product.details.weight_kg) parts.push(`~${product.details.weight_kg} kg`);
    if (parts.length === 0 && product.details.breed) {
      parts.push(String(product.details.breed));
    }
  } else {
    if (product.details.packaging) {
      parts.push(String(product.details.packaging));
    } else {
      parts.push(`1 ${product.unit}`);
    }
    if (product.details.cold_chain) {
      parts.push(String(product.details.cold_chain));
    }
  }

  return parts.join(" · ");
}

export function ProductCard({
  product,
  onOpenOrderModal,
}: ProductCardProps) {
  const showPrice = shouldShowPrice(product);
  const isUnavailable = product.status === "sold" || product.status === "sold_out";
  const specLine = getConciseSpecLine(product);

  const isReserved = product.status === "reserved";
  const ctaLabel = isUnavailable
    ? product.status === "sold"
      ? "Sold"
      : "Sold Out"
    : isReserved
    ? "Inquire"
    : !showPrice
    ? "Inquire for Price"
    : product.listing_type === "meat"
    ? "Order Cut"
    : "Reserve";

  const mediaContent = (
    <div className="relative aspect-[4/3] sm:aspect-[16/10] overflow-hidden bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
      {product.images[0] ? (
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      ) : (
        <span className="font-mono text-[10px] sm:text-xs uppercase tracking-wider text-ink-subtle">
          Photo · {product.category}
        </span>
      )}
      <StatusBadge
        status={product.status}
        listingType={product.listing_type}
        className="absolute top-2 right-2 px-2 py-0.5 text-[10px] sm:top-2.5 sm:right-2.5 sm:px-2.5 sm:text-xs"
      />
    </div>
  );

  return (
    <Card
      className={`group flex flex-col overflow-hidden transition-colors hover:border-forest/40 ${
        isUnavailable ? "opacity-80" : ""
      }`}
    >
      {onOpenOrderModal ? (
        <button
          type="button"
          onClick={() => onOpenOrderModal(product)}
          className="block w-full text-left cursor-pointer focus-visible:outline-none"
        >
          {mediaContent}
        </button>
      ) : (
        <Link to={`/livestock/${product.sku}`} className="block">
          {mediaContent}
        </Link>
      )}

      <div className="flex flex-1 flex-col justify-between gap-2.5 p-2.5 sm:gap-4 sm:p-4">
        <div className="min-w-0">
          <p className="truncate font-mono text-[10px] sm:text-xs text-ink-subtle">
            {product.sku} · {product.category}
          </p>
          {onOpenOrderModal ? (
            <button
              type="button"
              onClick={() => onOpenOrderModal(product)}
              className="mt-0.5 block w-full text-left font-serif text-[15px] leading-snug font-medium text-ink line-clamp-2 hover:text-forest cursor-pointer sm:text-lg"
            >
              {product.name}
            </button>
          ) : (
            <Link
              to={`/livestock/${product.sku}`}
              className="mt-0.5 block font-serif text-[15px] leading-snug font-medium text-ink line-clamp-2 hover:text-forest sm:text-lg"
            >
              {product.name}
            </Link>
          )}
          {specLine && (
            <p className="mt-1 truncate font-mono text-[10px] sm:text-xs text-ink-muted">
              {specLine}
            </p>
          )}
          <p className="mt-1 font-mono text-[10px] sm:text-[11px] text-ink-subtle">
            {isUnavailable || product.stock_qty <= 0 ? (
              <span>Out of stock</span>
            ) : (
              <span>
                Stock:{" "}
                <strong className="font-medium text-ink">
                  {product.stock_qty} {product.unit}
                </strong>
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-col gap-2 border-t border-stone-hairline pt-2.5 sm:flex-row sm:items-center sm:justify-between sm:pt-3">
          {showPrice && product.price !== null ? (
            <span className="truncate font-mono text-sm font-semibold text-ink sm:text-base">
              {formatPricePHP(product.price)}{" "}
              <span className="text-[10px] font-normal text-ink-subtle sm:text-xs">
                / {product.unit}
              </span>
            </span>
          ) : (
            <span className="font-serif text-sm italic text-terracotta sm:text-base">
              Ask for Price
            </span>
          )}

          {onOpenOrderModal ? (
            <Button
              size="sm"
              className="w-full sm:w-auto"
              variant={
                isUnavailable || isReserved
                  ? "secondary"
                  : product.listing_type === "meat"
                  ? "terracotta"
                  : "default"
              }
              onClick={() => onOpenOrderModal(product)}
            >
              {ctaLabel}
            </Button>
          ) : (
            <Link to={`/livestock/${product.sku}`} className="w-full sm:w-auto">
              <Button
                size="sm"
                className="w-full sm:w-auto"
                variant={
                  isUnavailable
                    ? "secondary"
                    : product.listing_type === "meat"
                    ? "terracotta"
                    : "default"
                }
              >
                {ctaLabel}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
