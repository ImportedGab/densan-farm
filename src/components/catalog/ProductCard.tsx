import { Link } from "react-router-dom";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  formatPricePHP,
  shouldShowPrice,
  type Product,
} from "@/types/database";

interface ProductCardProps {
  product: Product;
  onSelectForInquiry?: (product: Product) => void;
  onQuickView?: (product: Product) => void;
}

function getConciseSpecLine(product: Product): string {
  const parts: string[] = [];

  if (product.listing_type === "livestock") {
    if (product.details.age) parts.push(String(product.details.age));
    if (product.details.weight_kg) parts.push(`~${product.details.weight_kg} kg`);
    if (product.details.vaccines) parts.push("Vaccinated");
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
    parts.push(`${product.stock_qty} ${product.unit} left`);
  }

  return parts.join(" · ");
}

export function ProductCard({
  product,
  onSelectForInquiry,
  onQuickView,
}: ProductCardProps) {
  const showPrice = shouldShowPrice(product);
  const isUnavailable = product.status === "sold" || product.status === "sold_out";
  const specLine = getConciseSpecLine(product);

  const ctaLabel = isUnavailable
    ? product.status === "sold"
      ? "Sold"
      : "Sold Out"
    : !showPrice
    ? "Inquire for Price"
    : product.listing_type === "meat"
    ? "Order Cut"
    : "Reserve";

  const mediaContent = (
    <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
      {product.images[0] ? (
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      ) : (
        <span className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
          Photo · {product.category}
        </span>
      )}
      <StatusBadge
        status={product.status}
        listingType={product.listing_type}
        className="absolute top-2.5 right-2.5"
      />
    </div>
  );

  return (
    <Card
      className={`group flex flex-col overflow-hidden transition-colors hover:border-forest/40 ${
        isUnavailable ? "opacity-80" : ""
      }`}
    >
      {onQuickView ? (
        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="block w-full text-left cursor-pointer focus-visible:outline-none"
        >
          {mediaContent}
        </button>
      ) : (
        <Link to={`/livestock/${product.sku}`} className="block">
          {mediaContent}
        </Link>
      )}

      <div className="flex flex-1 flex-col justify-between gap-4 p-4">
        <div>
          <p className="font-mono text-xs text-ink-subtle">
            {product.sku} · {product.category}
          </p>
          {onQuickView ? (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="mt-0.5 block text-left font-serif text-lg font-medium text-ink hover:text-forest cursor-pointer"
            >
              {product.name}
            </button>
          ) : (
            <Link
              to={`/livestock/${product.sku}`}
              className="mt-0.5 block font-serif text-lg font-medium text-ink hover:text-forest"
            >
              {product.name}
            </Link>
          )}
          {specLine && (
            <p className="mt-1 font-mono text-xs text-ink-muted">{specLine}</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-stone-hairline pt-3">
          {showPrice && product.price !== null ? (
            <span className="font-mono text-base font-semibold text-ink">
              {formatPricePHP(product.price)}{" "}
              <span className="text-xs font-normal text-ink-subtle">
                / {product.unit}
              </span>
            </span>
          ) : (
            <span className="font-serif text-base italic text-terracotta">
              Ask for Price
            </span>
          )}

          {onSelectForInquiry ? (
            <Button
              size="sm"
              disabled={isUnavailable}
              variant={product.listing_type === "meat" ? "terracotta" : "default"}
              onClick={() => onSelectForInquiry(product)}
            >
              {ctaLabel}
            </Button>
          ) : (
            <Link to={`/livestock/${product.sku}`}>
              <Button
                size="sm"
                disabled={isUnavailable}
                variant={product.listing_type === "meat" ? "terracotta" : "default"}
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
