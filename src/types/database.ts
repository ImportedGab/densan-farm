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

export type AgeUnit = "days" | "weeks" | "months" | "years";

export interface LivestockDetails {
  breed?: string;
  age?: string;
  age_value?: number;
  age_unit?: AgeUnit;
  age_recorded_at?: string;
  reserved_at?: string;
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
  /** Hours before a Reserved livestock item auto-returns to Available (0 = never expire). */
  reservation_expiry_hours: number;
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

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const WEEKS_PER_MONTH = 4.345;
const WEEKS_PER_YEAR = 52.143;

export function parseAgeText(
  raw: string
): { value: number; unit: AgeUnit } | null {
  const match = raw
    .trim()
    .match(/^(\d+(?:\.\d+)?)\s*(days?|d|weeks?|wks?|w|months?|mos?|m|years?|yrs?|y)?/i);
  if (!match) return null;

  const value = Number(match[1]);
  if (!Number.isFinite(value) || value < 0) return null;

  const unitToken = (match[2] ?? "mos").toLowerCase();
  let unit: AgeUnit = "months";
  if (unitToken.startsWith("d")) unit = "days";
  else if (unitToken.startsWith("w")) unit = "weeks";
  else if (unitToken.startsWith("y")) unit = "years";

  return { value, unit };
}

export function formatAgeInput(value: number, unit: AgeUnit): string {
  const cleanVal = Math.round(value * 10) / 10;
  const singular = cleanVal === 1;
  switch (unit) {
    case "days":
      return `${cleanVal} ${singular ? "day" : "days"}`;
    case "weeks":
      return `${cleanVal} ${singular ? "wk" : "wks"}`;
    case "months":
      return `${cleanVal} ${singular ? "mo" : "mos"}`;
    case "years":
      return `${cleanVal} ${singular ? "yr" : "yrs"}`;
  }
}

/**
 * Computes livestock age automatically incremented every 7 days from
 * `details.age_recorded_at` (or `product.created_at` fallback).
 * Freezes once marked `sold` using `updated_at`.
 */
export function getLiveLivestockAge(
  product: Pick<
    Product,
    "listing_type" | "details" | "created_at" | "updated_at" | "status"
  >
): string | null {
  if (product.listing_type !== "livestock") return null;

  const rawAge = product.details.age ? String(product.details.age).trim() : "";
  const storedValue =
    typeof product.details.age_value === "number" &&
    Number.isFinite(product.details.age_value)
      ? product.details.age_value
      : null;
  const storedUnit = product.details.age_unit;

  const parsed =
    storedValue !== null && storedUnit
      ? { value: storedValue, unit: storedUnit }
      : rawAge
        ? parseAgeText(rawAge)
        : null;

  if (!parsed) {
    return rawAge || null;
  }

  const anchorStr =
    typeof product.details.age_recorded_at === "string" &&
    product.details.age_recorded_at
      ? product.details.age_recorded_at
      : product.created_at;

  const anchorMs = Date.parse(anchorStr);
  const endMs =
    product.status === "sold"
      ? Date.parse(product.updated_at || "") || Date.now()
      : Date.now();

  if (!Number.isFinite(anchorMs) || endMs <= anchorMs) {
    return formatAgeInput(parsed.value, parsed.unit);
  }

  const elapsedWeeks = Math.floor((endMs - anchorMs) / WEEK_MS);
  if (elapsedWeeks <= 0) {
    return formatAgeInput(parsed.value, parsed.unit);
  }

  if (parsed.unit === "days") {
    const totalDays = Math.round(parsed.value + elapsedWeeks * 7);
    return `${totalDays} ${totalDays === 1 ? "day" : "days"}`;
  }

  if (parsed.unit === "weeks") {
    const totalWeeks = Math.round((parsed.value + elapsedWeeks) * 10) / 10;
    return `${totalWeeks} ${totalWeeks === 1 ? "wk" : "wks"}`;
  }

  if (parsed.unit === "months") {
    const totalWeeks = parsed.value * WEEKS_PER_MONTH + elapsedWeeks;
    const wholeMonths = Math.floor(totalWeeks / WEEKS_PER_MONTH);
    const remWeeks = Math.floor(totalWeeks - wholeMonths * WEEKS_PER_MONTH);
    const monthPart = `${wholeMonths} ${wholeMonths === 1 ? "mo" : "mos"}`;
    return remWeeks > 0
      ? `${monthPart} ${remWeeks} ${remWeeks === 1 ? "wk" : "wks"}`
      : monthPart;
  }

  // years
  const totalWeeks = parsed.value * WEEKS_PER_YEAR + elapsedWeeks;
  const wholeYears = Math.floor(totalWeeks / WEEKS_PER_YEAR);
  const remAfterYears = totalWeeks - wholeYears * WEEKS_PER_YEAR;
  const remMonths = Math.floor(remAfterYears / WEEKS_PER_MONTH);
  const remWeeks = Math.floor(remAfterYears - remMonths * WEEKS_PER_MONTH);

  const parts = [`${wholeYears} ${wholeYears === 1 ? "yr" : "yrs"}`];
  if (remMonths > 0) parts.push(`${remMonths} ${remMonths === 1 ? "mo" : "mos"}`);
  else if (remWeeks > 0) parts.push(`${remWeeks} ${remWeeks === 1 ? "wk" : "wks"}`);

  return parts.join(" ");
}

export interface ReservationExpiryInfo {
  isExpired: boolean;
  expiresAtIso: string | null;
  remainingLabel: string | null;
}

/**
 * Evaluates whether a `reserved` livestock item has exceeded `expiryHours`.
 * `expiryHours <= 0` means manual-only (never auto-expires).
 */
export function getReservationExpiryInfo(
  product: Pick<Product, "listing_type" | "status" | "details" | "updated_at">,
  expiryHours: number
): ReservationExpiryInfo {
  if (product.listing_type !== "livestock" || product.status !== "reserved") {
    return { isExpired: false, expiresAtIso: null, remainingLabel: null };
  }
  if (!Number.isFinite(expiryHours) || expiryHours <= 0) {
    return { isExpired: false, expiresAtIso: null, remainingLabel: null };
  }

  const anchorStr =
    typeof product.details.reserved_at === "string" && product.details.reserved_at
      ? product.details.reserved_at
      : product.updated_at;
  const anchorMs = Date.parse(anchorStr);
  if (!Number.isFinite(anchorMs)) {
    return { isExpired: false, expiresAtIso: null, remainingLabel: null };
  }

  const expiresAtMs = anchorMs + expiryHours * 3600_000;
  const remainingMs = expiresAtMs - Date.now();
  if (remainingMs <= 0) {
    return {
      isExpired: true,
      expiresAtIso: new Date(expiresAtMs).toISOString(),
      remainingLabel: "Expired",
    };
  }

  const totalMins = Math.ceil(remainingMs / 60_000);
  let remainingLabel: string;
  if (totalMins < 60) {
    remainingLabel = `${totalMins}m left`;
  } else {
    const totalHours = Math.ceil(remainingMs / 3600_000);
    if (totalHours < 24) {
      remainingLabel = `${totalHours}h left`;
    } else {
      const days = Math.floor(totalHours / 24);
      const hrs = totalHours % 24;
      remainingLabel = hrs > 0 ? `${days}d ${hrs}h left` : `${days}d left`;
    }
  }

  return {
    isExpired: false,
    expiresAtIso: new Date(expiresAtMs).toISOString(),
    remainingLabel,
  };
}
