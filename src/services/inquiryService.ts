import {
  computeMeatStatus,
  type ConfirmDeductResult,
  type Inquiry,
  type InquiryInput,
  type InquiryStatus,
} from "../types/database";
import { getCurrentStaffSession } from "./authService";
import {
  generateId,
  getMockInquiries,
  getMockProducts,
  getMockStockLogs,
  saveMockInquiries,
  saveMockProducts,
  saveMockStockLogs,
} from "./mockData";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

const RATE_LIMIT_KEY = "densan_inquiry_rate_v1";
const COOLDOWN_MS = 15_000;
const WINDOW_MS = 10 * 60_000;
const MAX_IN_WINDOW = 5;

function readSubmissionTimestamps(): number[] {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - WINDOW_MS;
    return parsed.filter(
      (ts): ts is number => typeof ts === "number" && Number.isFinite(ts) && ts > cutoff
    );
  } catch {
    return [];
  }
}

function recordSubmissionTimestamp(now: number): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const recent = readSubmissionTimestamps();
    recent.push(now);
    window.localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(recent));
  } catch {
    // Ignore storage quota errors
  }
}

export async function submitInquiry(input: InquiryInput): Promise<Inquiry> {
  const buyerName = input.buyer_name.trim();
  const contactInfo = input.contact_info.trim();
  const productSnapshot = input.product_snapshot?.trim() ?? "";
  const deliveryAddress =
    input.fulfillment_method === "delivery"
      ? input.delivery_address?.trim() ?? null
      : null;
  const message = input.message?.trim() ?? "";

  // Silent honeypot drop for bots that auto-fill hidden fields
  if (input.website_hp && input.website_hp.trim().length > 0) {
    return {
      id: generateId(),
      product_id: input.product_id ?? null,
      product_snapshot: productSnapshot.slice(0, 160),
      inquiry_type: input.inquiry_type,
      buyer_name: buyerName.slice(0, 120) || "Buyer",
      contact_info: contactInfo.slice(0, 80),
      requested_qty: input.requested_qty ?? 1,
      fulfillment_method: input.fulfillment_method,
      delivery_address: deliveryAddress?.slice(0, 300) ?? null,
      message: message.slice(0, 1000),
      status: "new",
      handled_by: null,
      created_at: new Date().toISOString(),
    };
  }

  // Client-side cooldown & burst guard
  const now = Date.now();
  const recent = readSubmissionTimestamps();
  const lastTs = recent.length > 0 ? recent[recent.length - 1] : 0;
  if (lastTs && now - lastTs < COOLDOWN_MS) {
    const waitSec = Math.max(1, Math.ceil((COOLDOWN_MS - (now - lastTs)) / 1000));
    throw new Error(
      `Please wait ${waitSec} second${waitSec === 1 ? "" : "s"} before sending another request.`
    );
  }
  if (recent.length >= MAX_IN_WINDOW) {
    throw new Error(
      "Too many requests sent recently. Please message us on Facebook or try again in a few minutes."
    );
  }

  // Payload validation matching PostgreSQL CHECK constraints
  if (buyerName.length < 2 || buyerName.length > 120) {
    throw new Error("Please enter your name (2–120 characters).");
  }
  if (contactInfo.length < 4 || contactInfo.length > 80) {
    throw new Error("Please enter valid contact details (4–80 characters).");
  }
  if (productSnapshot.length > 160) {
    throw new Error("Item reference is too long (max 160 characters).");
  }
  if (input.fulfillment_method === "delivery" && !deliveryAddress) {
    throw new Error("Delivery address / barangay is required for delivery orders.");
  }
  if (deliveryAddress && deliveryAddress.length > 300) {
    throw new Error("Delivery address is too long (max 300 characters).");
  }
  if (message.length > 1000) {
    throw new Error("Note is too long (max 1,000 characters).");
  }
  if (
    input.requested_qty !== undefined &&
    input.requested_qty !== null &&
    (!Number.isFinite(input.requested_qty) ||
      input.requested_qty <= 0 ||
      input.requested_qty > 10000)
  ) {
    throw new Error("Please enter a valid quantity.");
  }

  const payload = {
    product_id: input.product_id ?? null,
    product_snapshot: productSnapshot,
    inquiry_type: input.inquiry_type,
    buyer_name: buyerName,
    contact_info: contactInfo,
    requested_qty: input.requested_qty ?? null,
    fulfillment_method: input.fulfillment_method,
    delivery_address: deliveryAddress,
    message,
    status: "new" as const,
    handled_by: null,
  };

  if (!isSupabaseConfigured || !supabase) {
    const created: Inquiry = {
      ...payload,
      id: generateId(),
      created_at: new Date().toISOString(),
    };
    const inquiries = getMockInquiries();
    inquiries.unshift(created);
    saveMockInquiries(inquiries);
    recordSubmissionTimestamp(now);
    return created;
  }

  // Do NOT chain .select("*") here: RLS intentionally blocks `anon` from
  // SELECTing inquiries to keep buyer PII private.
  const { error } = await supabase.from("inquiries").insert(payload);

  if (error) {
    if (error.message.toLowerCase().includes("rate limit")) {
      throw new Error(
        "Too many inquiries sent recently. Please message us on Facebook or try again in a few minutes."
      );
    }
    throw new Error(error.message || "Failed to submit inquiry.");
  }

  recordSubmissionTimestamp(now);
  return {
    ...payload,
    id: generateId(),
    created_at: new Date().toISOString(),
  };
}

export async function listInquiries(
  statusFilter?: InquiryStatus
): Promise<Inquiry[]> {
  if (!isSupabaseConfigured || !supabase) {
    const items = getMockInquiries();
    return statusFilter
      ? items.filter((item) => item.status === statusFilter)
      : items;
  }

  let query = supabase
    .from("inquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load inquiries: ${error.message}`);
  }
  return (data ?? []) as Inquiry[];
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus
): Promise<Inquiry> {
  const session = await getCurrentStaffSession();
  const staffId = session?.user.id ?? null;

  if (!isSupabaseConfigured || !supabase) {
    const inquiries = getMockInquiries();
    const idx = inquiries.findIndex((i) => i.id === inquiryId);
    if (idx === -1) throw new Error("Inquiry not found.");
    const updated: Inquiry = {
      ...inquiries[idx],
      status,
      handled_by: staffId,
    };
    inquiries[idx] = updated;
    saveMockInquiries(inquiries);
    return updated;
  }

  const { data, error } = await supabase
    .from("inquiries")
    .update({ status, handled_by: staffId })
    .eq("id", inquiryId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update inquiry status.");
  }
  return data as Inquiry;
}

export async function confirmInquiryAndDeductStock(
  inquiryId: string,
  deductQty?: number
): Promise<ConfirmDeductResult> {
  if (!isSupabaseConfigured || !supabase) {
    const session = await getCurrentStaffSession();
    const staffId = session?.user.id ?? null;
    const inquiries = getMockInquiries();
    const inqIdx = inquiries.findIndex((i) => i.id === inquiryId);
    if (inqIdx === -1) throw new Error("Inquiry not found.");

    const inquiry = inquiries[inqIdx];
    if (inquiry.status === "confirmed" || inquiry.status === "closed") {
      throw new Error(`Inquiry is already ${inquiry.status}.`);
    }

    if (!inquiry.product_id) {
      inquiries[inqIdx] = {
        ...inquiry,
        status: "confirmed",
        handled_by: staffId,
      };
      saveMockInquiries(inquiries);
      return {
        inquiry_id: inquiryId,
        inquiry_status: "confirmed",
        stock_deducted: false,
      };
    }

    const products = getMockProducts();
    const prodIdx = products.findIndex((p) => p.id === inquiry.product_id);
    if (prodIdx === -1) throw new Error("Linked product not found.");

    const product = products[prodIdx];
    const qtyToDeduct = Math.max(
      0,
      deductQty ?? inquiry.requested_qty ?? 1
    );
    const prevQty = Number(product.stock_qty);
    const newQty = Math.max(0, prevQty - qtyToDeduct);
    const prevStatus = product.status;
    const newStatus =
      product.listing_type === "meat"
        ? computeMeatStatus(newQty, product.low_stock_threshold)
        : newQty <= 0
        ? "sold"
        : product.status;

    products[prodIdx] = {
      ...product,
      stock_qty: newQty,
      status: newStatus,
      updated_by: staffId,
      updated_at: new Date().toISOString(),
    };
    saveMockProducts(products);

    inquiries[inqIdx] = {
      ...inquiry,
      status: "confirmed",
      handled_by: staffId,
    };
    saveMockInquiries(inquiries);

    const logs = getMockStockLogs();
    logs.unshift({
      id: generateId(),
      product_id: product.id,
      changed_by: staffId,
      previous_qty: prevQty,
      new_qty: newQty,
      previous_status: prevStatus,
      new_status: newStatus,
      note: `Confirmed inquiry ${inquiryId} (-${qtyToDeduct} ${product.unit})`,
      created_at: new Date().toISOString(),
    });
    saveMockStockLogs(logs);

    return {
      inquiry_id: inquiryId,
      inquiry_status: "confirmed",
      product_id: product.id,
      previous_qty: prevQty,
      new_qty: newQty,
      new_status: newStatus,
      stock_deducted: true,
    };
  }

  const { data, error } = await supabase.rpc(
    "confirm_meat_inquiry_and_deduct",
    {
      p_inquiry_id: inquiryId,
      p_deduct_qty: deductQty ?? null,
    }
  );

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to confirm order and deduct stock.");
  }
  return data as ConfirmDeductResult;
}
