import { Badge } from "@/components/ui/badge";
import type { ListingType, ProductStatus } from "@/types/database";

interface StatusBadgeProps {
  status: ProductStatus;
  listingType: ListingType;
  className?: string;
}

export function StatusBadge({ status, listingType, className }: StatusBadgeProps) {
  let label = "Available";
  let variant: "available" | "limited" | "sold" = "available";

  switch (status) {
    case "available":
      label = listingType === "meat" ? "In Stock" : "Available";
      variant = "available";
      break;
    case "reserved":
      label = "Reserved";
      variant = "limited";
      break;
    case "low_stock":
      label = "Limited";
      variant = "limited";
      break;
    case "sold":
      label = "Sold";
      variant = "sold";
      break;
    case "sold_out":
      label = "Sold Out";
      variant = "sold";
      break;
  }

  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
