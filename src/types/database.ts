export type StaffRole = "admin" | "inventory" | "sales" | "marketing";
export type ListingType = "livestock" | "meat";
export type ProductUnit = "head" | "batch" | "kg" | "pack" | (string & {});
export type ProductStatus =
  | "available"
  | "reserved"
  | "low_stock"
  | "sold"
  | "sold_out";

export type InquiryType = "livestock" | "meat" | "general";
export type FulfillmentMethod = "pickup" | "delivery";
export type InquiryStatus = "new" | "contacted" | "confirmed" | "closed";

export interface LivestockDetails {
  breed?: string;
  age?: string;
  weight_kg?: number;
  vaccines?: string;
  [key: string]: unknown;
}

export interface MeatDetails {
  cut_type?: string;
  packaging?: string;
  cold_chain?: string;
  [key: string]: unknown;
}

export type ProductDetails = LivestockDetails & MeatDetails;

export interface Profile {
  id: string;
  full_name: string;
  roles: StaffRole[];
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  sku: string;
  listing_type: ListingType;
  category: string;
  name: string;
  description: string;
  price: number | null;
  show_price: boolean;
  unit: ProductUnit;
  stock_qty: number;
  low_stock_threshold: number;
  status: ProductStatus;
  is_published: boolean;
  details: ProductDetails;
  images: string[];
  updated_by: string | null;
  updated_at: string;
  created_at: string;
}

export interface Inquiry {
  id: string;
  product_id: string | null;
  product_snapshot: string;
  inquiry_type: InquiryType;
  buyer_name: string;
  contact_info: string;
  requested_qty: number | null;
  fulfillment_method: FulfillmentMethod;
  delivery_address: string | null;
  message: string;
  status: InquiryStatus;
  handled_by: string | null;
  created_at: string;
}

export interface StockLog {
  id: string;
  product_id: string;
  changed_by: string | null;
  previous_qty: number;
  new_qty: number;
  previous_status: string;
  new_status: string;
  note: string;
  created_at: string;
}

export interface FarmSettings {
  id: number;
  phone: string;
  viber: string;
  messenger_url: string;
  email: string;
  pickup_hours: string;
  delivery_areas: string;
  google_maps_url: string;
  updated_by: string | null;
  updated_at: string;
}

export interface ProductFilters {
  listing_type?: ListingType;
  category?: string;
  status?: ProductStatus;
}

export interface ProductInput {
  sku: string;
  listing_type: ListingType;
  category: string;
  name: string;
  description: string;
  price: number | null;
  show_price: boolean;
  unit: ProductUnit;
  stock_qty: number;
  low_stock_threshold: number;
  status: ProductStatus;
  is_published: boolean;
  details: ProductDetails;
  images: string[];
}

export interface InquiryInput {
  product_id?: string | null;
  product_snapshot?: string;
  inquiry_type: InquiryType;
  buyer_name: string;
  contact_info: string;
  requested_qty?: number | null;
  fulfillment_method: FulfillmentMethod;
  delivery_address?: string | null;
  message?: string;
  /** Invisible anti-spam honeypot field — must remain empty for human submissions. */
  website_hp?: string;
}

export type FarmSettingsInput = Omit<FarmSettings, "id" | "updated_by" | "updated_at">;

export interface StaffUser {
  id: string;
  email: string;
}

export interface StaffSession {
  user: StaffUser;
  profile: Profile;
}

export interface ConfirmDeductResult {
  inquiry_id: string;
  inquiry_status: InquiryStatus;
  product_id?: string;
  previous_qty?: number;
  new_qty?: number;
  new_status?: ProductStatus;
  stock_deducted: boolean;
}

/**
 * Computes meat stock status from quantity and low-stock threshold.
 * 0 -> 'sold_out', <= threshold -> 'low_stock', otherwise 'available'.
 */
export function computeMeatStatus(
  stockQty: number,
  lowStockThreshold: number
): ProductStatus {
  if (stockQty <= 0) return "sold_out";
  if (stockQty <= lowStockThreshold) return "low_stock";
  return "available";
}

/**
 * Pricing Display Rule: hide price and show "Ask for Price" when
 * show_price is false OR price is null.
 */
export function shouldShowPrice(
  product: Pick<Product, "price" | "show_price">
): boolean {
  return product.show_price && product.price !== null;
}

/**
 * Formats Philippine Peso amounts using tabular numerals.
 */
export function formatPricePHP(price: number): string {
  const hasDecimals = Math.abs(price % 1) > 0.001;
  return `₱${new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(price)}`;
}

/**
 * Computes an estimated total (unit price × qty).
 * - Public side (default): returns null when show_price is false or price is null.
 * - Admin side (ignoreVisibility: true): computes whenever numeric price is set.
 */
export function calculateEstimatedTotal(
  product: Pick<Product, "price" | "show_price"> | undefined,
  qty: number | null | undefined,
  options?: { ignoreVisibility?: boolean }
): number | null {
  if (!product || product.price === null) return null;
  if (!options?.ignoreVisibility && !shouldShowPrice(product)) return null;
  const safeQty = qty ?? 0;
  if (!Number.isFinite(safeQty) || safeQty <= 0) return null;
  return product.price * safeQty;
}
