import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  calculateEstimatedTotal,
  formatPricePHP,
  shouldShowPrice,
  type Inquiry,
  type Product,
} from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Auto-formats Philippine mobile numbers as `0992 123 4567` while typing,
 * while still allowing Messenger/Facebook display names if letters are entered.
 */
export function formatContactInput(raw: string): string {
  if (/[a-zA-Z]/.test(raw)) {
    return raw;
  }

  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("639") && digits.length >= 12) {
    digits = `0${digits.slice(2)}`;
  } else if (digits.startsWith("9") && digits.length === 10) {
    digits = `0${digits}`;
  }

  digits = digits.slice(0, 11);

  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
}

/**
 * Validates that numeric contact inputs follow the 11-digit `09XX XXX XXXX`
 * Philippine mobile format. Returns an error message or `null` if valid.
 */
export function validateContactInput(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Please enter your mobile number or Messenger name.";
  }

  if (!/[a-zA-Z]/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, "");
    if (!/^09\d{9}$/.test(digits)) {
      return "Please enter a valid 11-digit mobile number (e.g. 0992 123 4567).";
    }
  }

  return null;
}

/**
 * Formats a clean, paste-ready plain-text order/reservation summary for
 * Facebook Messenger, Viber, or SMS. Respects `shouldShowPrice` on public views.
 */
export function formatOrderSummary(
  inquiry: Inquiry,
  product?: Product | null,
  options?: { ignoreVisibility?: boolean }
): string {
  const lines: string[] = ["Densan Farm — Order / Reservation Summary"];

  const itemLabel =
    inquiry.product_snapshot ||
    (product ? `${product.sku} · ${product.name}` : "General Inquiry");
  lines.push(`Item: ${itemLabel}`);

  if (inquiry.requested_qty && inquiry.requested_qty > 0) {
    const unitSuffix = product ? ` ${product.unit}` : "";
    lines.push(`Quantity: ${inquiry.requested_qty}${unitSuffix}`);
  }

  if (product) {
    const est = calculateEstimatedTotal(product, inquiry.requested_qty ?? 1, {
      ignoreVisibility: options?.ignoreVisibility,
    });
    if (est !== null && product.price !== null) {
      const hiddenNote =
        options?.ignoreVisibility && !shouldShowPrice(product)
          ? " (hidden price)"
          : "";
      lines.push(
        `Est. Total: ${formatPricePHP(est)} (${formatPricePHP(product.price)} / ${product.unit})${hiddenNote}`
      );
    } else {
      lines.push("Pricing: Ask for Price");
    }
  }

  lines.push(
    `Fulfillment: ${
      inquiry.fulfillment_method === "delivery"
        ? "Local Delivery"
        : "Farm Pickup"
    }`
  );

  if (inquiry.fulfillment_method === "delivery" && inquiry.delivery_address) {
    lines.push(`Address: ${inquiry.delivery_address}`);
  }

  lines.push(`Buyer: ${inquiry.buyer_name}`);
  lines.push(`Contact: ${inquiry.contact_info}`);

  if (inquiry.message?.trim()) {
    lines.push(`Note: ${inquiry.message.trim()}`);
  }

  return lines.join("\n");
}

/**
 * Copies text to the clipboard with a fallback for older mobile browsers.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
