import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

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
