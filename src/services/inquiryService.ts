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

export async function submitInquiry(input: InquiryInput): Promise<Inquiry> {
  const buyerName = input.buyer_name.trim();
  const contactInfo = input.contact_info.trim();
  if (!buyerName || !contactInfo) {
    throw new Error("Name and contact details are required.");
  }
  if (input.fulfillment_method === "delivery" && !input.delivery_address?.trim()) {
    throw new Error("Delivery address / barangay is required for delivery orders.");
  }

  const payload = {
    product_id: input.product_id ?? null,
    product_snapshot: input.product_snapshot?.trim() ?? "",
    inquiry_type: input.inquiry_type,
    buyer_name: buyerName,
    contact_info: contactInfo,
    requested_qty: input.requested_qty ?? null,
    fulfillment_method: input.fulfillment_method,
    delivery_address:
      input.fulfillment_method === "delivery"
        ? input.delivery_address?.trim() ?? null
        : null,
    message: input.message?.trim() ?? "",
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
    return created;
  }

  const { data, error } = await supabase
    .from("inquiries")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to submit inquiry.");
  }
  return data as Inquiry;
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
