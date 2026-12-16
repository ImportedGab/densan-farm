import {
  computeMeatStatus,
  type Product,
  type ProductFilters,
  type ProductInput,
  type ProductStatus,
  type StockLog,
} from "../types/database";
import { getCurrentStaffSession } from "./authService";
import {
  generateId,
  getMockProducts,
  getMockStockLogs,
  saveMockProducts,
  saveMockStockLogs,
} from "./mockData";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function applyProductFilters(
  items: Product[],
  filters?: ProductFilters
): Product[] {
  if (!filters) return items;
  return items.filter((item) => {
    if (filters.listing_type && item.listing_type !== filters.listing_type) {
      return false;
    }
    if (
      filters.category &&
      filters.category !== "All" &&
      item.category.toLowerCase() !== filters.category.toLowerCase()
    ) {
      return false;
    }
    if (filters.status && item.status !== filters.status) {
      return false;
    }
    return true;
  });
}

function appendMockStockLog(params: {
  productId: string;
  changedBy: string | null;
  previousQty: number;
  newQty: number;
  previousStatus: string;
  newStatus: string;
  note: string;
}): void {
  const logs = getMockStockLogs();
  logs.unshift({
    id: generateId(),
    product_id: params.productId,
    changed_by: params.changedBy,
    previous_qty: params.previousQty,
    new_qty: params.newQty,
    previous_status: params.previousStatus,
    new_status: params.newStatus,
    note: params.note,
    created_at: new Date().toISOString(),
  });
  saveMockStockLogs(logs);
}

async function insertSupabaseStockLog(params: {
  productId: string;
  changedBy: string | null;
  previousQty: number;
  newQty: number;
  previousStatus: string;
  newStatus: string;
  note: string;
}): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from("stock_logs").insert({
    product_id: params.productId,
    changed_by: params.changedBy,
    previous_qty: params.previousQty,
    new_qty: params.newQty,
    previous_status: params.previousStatus,
    new_status: params.newStatus,
    note: params.note,
  });
  if (error) {
    throw new Error(`Failed to record stock log: ${error.message}`);
  }
}

export async function listPublishedProducts(
  filters?: ProductFilters
): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) {
    const published = getMockProducts().filter((p) => p.is_published);
    return applyProductFilters(published, filters);
  }

  let query = supabase
    .from("products")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: true });

  if (filters?.listing_type) {
    query = query.eq("listing_type", filters.listing_type);
  }
  if (filters?.category && filters.category !== "All") {
    query = query.eq("category", filters.category);
  }
  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load products: ${error.message}`);
  }
  return (data ?? []) as Product[];
}

export async function getPublishedProductById(
  idOrSku: string
): Promise<Product | null> {
  const key = idOrSku.trim();
  if (!key) return null;

  if (!isSupabaseConfigured || !supabase) {
    return (
      getMockProducts().find(
        (p) =>
          p.is_published &&
          (p.id === key || p.sku.toLowerCase() === key.toLowerCase())
      ) ?? null
    );
  }

  const column = UUID_REGEX.test(key) ? "id" : "sku";
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_published", true)
    .eq(column, column === "sku" ? key.toUpperCase() : key)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load product: ${error.message}`);
  }
  return (data as Product | null) ?? null;
}

export async function listAdminProducts(
  filters?: ProductFilters
): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) {
    return applyProductFilters(getMockProducts(), filters);
  }

  let query = supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (filters?.listing_type) {
    query = query.eq("listing_type", filters.listing_type);
  }
  if (filters?.category && filters.category !== "All") {
    query = query.eq("category", filters.category);
  }
  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load admin inventory: ${error.message}`);
  }
  return (data ?? []) as Product[];
}

export async function saveProduct(
  input: ProductInput,
  existingId?: string
): Promise<Product> {
  const session = await getCurrentStaffSession();
  const staffId = session?.user.id ?? null;

  const normalizedQty = Math.max(0, Number(input.stock_qty));
  const normalizedThreshold = Math.max(0, Number(input.low_stock_threshold));
  const nextStatus: ProductStatus =
    input.listing_type === "meat"
      ? computeMeatStatus(normalizedQty, normalizedThreshold)
      : input.status;

  const payload = {
    ...input,
    sku: input.sku.trim().toUpperCase(),
    stock_qty: normalizedQty,
    low_stock_threshold: normalizedThreshold,
    status: nextStatus,
    updated_by: staffId,
  };

  if (!isSupabaseConfigured || !supabase) {
    const products = getMockProducts();
    const now = new Date().toISOString();

    if (existingId) {
      const idx = products.findIndex((p) => p.id === existingId);
      if (idx === -1) throw new Error("Product not found.");
      const prev = products[idx];
      const updated: Product = { ...prev, ...payload, updated_at: now };
      products[idx] = updated;
      saveMockProducts(products);

      if (prev.stock_qty !== updated.stock_qty || prev.status !== updated.status) {
        appendMockStockLog({
          productId: updated.id,
          changedBy: staffId,
          previousQty: prev.stock_qty,
          newQty: updated.stock_qty,
          previousStatus: prev.status,
          newStatus: updated.status,
          note: "Updated product details",
        });
      }
      return updated;
    }

    const created: Product = {
      ...payload,
      id: generateId(),
      created_at: now,
      updated_at: now,
    };
    products.unshift(created);
    saveMockProducts(products);

    appendMockStockLog({
      productId: created.id,
      changedBy: staffId,
      previousQty: 0,
      newQty: created.stock_qty,
      previousStatus: "new",
      newStatus: created.status,
      note: "Initial product creation",
    });
    return created;
  }

  if (existingId) {
    const { data: prev, error: fetchError } = await supabase
      .from("products")
      .select("stock_qty, status")
      .eq("id", existingId)
      .single();
    if (fetchError || !prev) {
      throw new Error(fetchError?.message ?? "Product not found.");
    }

    const { data, error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", existingId)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to update product.");
    }

    const updated = data as Product;
    if (
      Number(prev.stock_qty) !== Number(updated.stock_qty) ||
      prev.status !== updated.status
    ) {
      await insertSupabaseStockLog({
        productId: updated.id,
        changedBy: staffId,
        previousQty: Number(prev.stock_qty),
        newQty: Number(updated.stock_qty),
        previousStatus: prev.status,
        newStatus: updated.status,
        note: "Updated product details",
      });
    }
    return updated;
  }

  const { data, error } = await supabase
    .from("products")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create product.");
  }

  const created = data as Product;
  await insertSupabaseStockLog({
    productId: created.id,
    changedBy: staffId,
    previousQty: 0,
    newQty: Number(created.stock_qty),
    previousStatus: "new",
    newStatus: created.status,
    note: "Initial product creation",
  });
  return created;
}

export async function updateLivestockStatus(
  productId: string,
  status: Extract<ProductStatus, "available" | "reserved" | "sold">,
  note = "Quick status update"
): Promise<Product> {
  const session = await getCurrentStaffSession();
  const staffId = session?.user.id ?? null;

  if (!isSupabaseConfigured || !supabase) {
    const products = getMockProducts();
    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error("Product not found.");
    const prev = products[idx];
    const updated: Product = {
      ...prev,
      status,
      updated_by: staffId,
      updated_at: new Date().toISOString(),
    };
    products[idx] = updated;
    saveMockProducts(products);

    appendMockStockLog({
      productId: updated.id,
      changedBy: staffId,
      previousQty: prev.stock_qty,
      newQty: updated.stock_qty,
      previousStatus: prev.status,
      newStatus: updated.status,
      note,
    });
    return updated;
  }

  const { data: prev, error: fetchError } = await supabase
    .from("products")
    .select("stock_qty, status")
    .eq("id", productId)
    .single();
  if (fetchError || !prev) {
    throw new Error(fetchError?.message ?? "Product not found.");
  }

  const { data, error } = await supabase
    .from("products")
    .update({ status, updated_by: staffId })
    .eq("id", productId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update livestock status.");
  }

  const updated = data as Product;
  await insertSupabaseStockLog({
    productId: updated.id,
    changedBy: staffId,
    previousQty: Number(prev.stock_qty),
    newQty: Number(updated.stock_qty),
    previousStatus: prev.status,
    newStatus: updated.status,
    note,
  });
  return updated;
}

export async function stepMeatStock(
  productId: string,
  delta: number,
  note?: string
): Promise<Product> {
  const session = await getCurrentStaffSession();
  const staffId = session?.user.id ?? null;
  const logNote =
    note ?? `Manual stock step (${delta >= 0 ? `+${delta}` : delta})`;

  if (!isSupabaseConfigured || !supabase) {
    const products = getMockProducts();
    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error("Product not found.");

    const prev = products[idx];
    const newQty = Math.max(0, Number(prev.stock_qty) + delta);
    const newStatus = computeMeatStatus(newQty, prev.low_stock_threshold);

    const updated: Product = {
      ...prev,
      stock_qty: newQty,
      status: newStatus,
      updated_by: staffId,
      updated_at: new Date().toISOString(),
    };
    products[idx] = updated;
    saveMockProducts(products);

    appendMockStockLog({
      productId: updated.id,
      changedBy: staffId,
      previousQty: prev.stock_qty,
      newQty,
      previousStatus: prev.status,
      newStatus,
      note: logNote,
    });
    return updated;
  }

  const { data: prev, error: fetchError } = await supabase
    .from("products")
    .select("stock_qty, low_stock_threshold, status")
    .eq("id", productId)
    .single();
  if (fetchError || !prev) {
    throw new Error(fetchError?.message ?? "Product not found.");
  }

  const prevQty = Number(prev.stock_qty);
  const newQty = Math.max(0, prevQty + delta);
  const newStatus = computeMeatStatus(newQty, Number(prev.low_stock_threshold));

  const { data, error } = await supabase
    .from("products")
    .update({
      stock_qty: newQty,
      status: newStatus,
      updated_by: staffId,
    })
    .eq("id", productId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update meat stock.");
  }

  await insertSupabaseStockLog({
    productId,
    changedBy: staffId,
    previousQty: prevQty,
    newQty,
    previousStatus: prev.status,
    newStatus,
    note: logNote,
  });

  return data as Product;
}

export async function togglePublishProduct(
  productId: string,
  isPublished: boolean
): Promise<Product> {
  const session = await getCurrentStaffSession();
  const staffId = session?.user.id ?? null;

  if (!isSupabaseConfigured || !supabase) {
    const products = getMockProducts();
    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error("Product not found.");
    const updated: Product = {
      ...products[idx],
      is_published: isPublished,
      updated_by: staffId,
      updated_at: new Date().toISOString(),
    };
    products[idx] = updated;
    saveMockProducts(products);
    return updated;
  }

  const { data, error } = await supabase
    .from("products")
    .update({ is_published: isPublished, updated_by: staffId })
    .eq("id", productId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to toggle product visibility.");
  }
  return data as Product;
}

export async function uploadProductPhoto(
  file: File,
  sku: string
): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    if (typeof FileReader !== "undefined") {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Failed to read photo file."));
        reader.readAsDataURL(file);
      });
    }
    return `mock://product-photos/${sku.toLowerCase()}-${Date.now()}.jpg`;
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeSku = sku.toLowerCase().replace(/[^a-z0-9-_]/g, "");
  const filePath = `${safeSku}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("product-photos")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Photo upload failed: ${uploadError.message}`);
  }

  const { data } = supabase.storage
    .from("product-photos")
    .getPublicUrl(filePath);

  return data.publicUrl;
}

export async function listStockLogs(productId?: string): Promise<StockLog[]> {
  if (!isSupabaseConfigured || !supabase) {
    const logs = getMockStockLogs();
    return productId ? logs.filter((l) => l.product_id === productId) : logs;
  }

  let query = supabase
    .from("stock_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (productId) {
    query = query.eq("product_id", productId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load stock logs: ${error.message}`);
  }
  return (data ?? []) as StockLog[];
}

function extractStoragePathFromPublicUrl(url: string): string | null {
  const marker = "/storage/v1/object/public/product-photos/";
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = url.slice(idx + marker.length).split("?")[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function deleteProduct(productId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const products = getMockProducts();
    const next = products.filter((p) => p.id !== productId);
    saveMockProducts(next);
    return;
  }

  // Best-effort cleanup of any photos uploaded to our own `product-photos` bucket
  const { data: existing } = await supabase
    .from("products")
    .select("images")
    .eq("id", productId)
    .maybeSingle();

  const existingImages = Array.isArray(existing?.images)
    ? (existing.images as string[])
    : [];
  const storagePaths = existingImages
    .map(extractStoragePathFromPublicUrl)
    .filter((p): p is string => Boolean(p));

  if (storagePaths.length > 0) {
    await supabase.storage.from("product-photos").remove(storagePaths);
  }

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);

  if (error) {
    throw new Error(
      error.message.toLowerCase().includes("row-level security") ||
        error.message.toLowerCase().includes("permission")
        ? "Only admin accounts can permanently delete products."
        : `Could not delete product: ${error.message}`
    );
  }
}
