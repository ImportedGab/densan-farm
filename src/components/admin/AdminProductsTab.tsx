import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  History,
  LayoutGrid,
  LayoutList,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  deleteProduct,
  listStockLogs,
  stepMeatStock,
  togglePublishProduct,
  updateLivestockStatus,
} from "@/services/productService";
import {
  calculateEstimatedTotal,
  formatPricePHP,
  getReservationExpiryInfo,
  shouldShowPrice,
  type ListingType,
  type Product,
  type StockLog,
} from "@/types/database";

interface AdminProductsTabProps {
  products: Product[];
  loading: boolean;
  reservationExpiryHours?: number;
  onProductUpdated: (updated: Product) => void;
  onProductCreated: (created: Product) => void;
  onProductDeleted: (productId: string) => void;
}

const PAGE_SIZE = 10;

export function AdminProductsTab({
  products,
  loading,
  reservationExpiryHours = 48,
  onProductUpdated,
  onProductCreated,
  onProductDeleted,
}: AdminProductsTabProps) {
  const [filterType, setFilterType] = useState<"all" | ListingType>("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [logsOpen, setLogsOpen] = useState(false);
  const [logs, setLogs] = useState<StockLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterType !== "all" && p.listing_type !== filterType) return false;
      if (q) {
        const hay = `${p.sku} ${p.name} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, filterType, search]);

  useEffect(() => {
    setPage(1);
  }, [filterType, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const inventorySummary = useMemo(() => {
    let total = 0;
    let livestock = 0;
    let meat = 0;
    let unpricedActive = 0;

    for (const p of products) {
      if (p.status === "sold" || p.status === "sold_out" || p.stock_qty <= 0) {
        continue;
      }
      const val = calculateEstimatedTotal(p, p.stock_qty, {
        ignoreVisibility: true,
      });
      if (val !== null) {
        total += val;
        if (p.listing_type === "livestock") livestock += val;
        else meat += val;
      } else {
        unpricedActive += 1;
      }
    }

    return { total, livestock, meat, unpricedActive };
  }, [products]);

  async function handleToggleLogs() {
    const next = !logsOpen;
    setLogsOpen(next);
    if (next) {
      setLogsLoading(true);
      try {
        const data = await listStockLogs();
        setLogs(data);
      } finally {
        setLogsLoading(false);
      }
    }
  }

  async function handleLivestockStatus(
    product: Product,
    nextStatus: "available" | "reserved" | "sold"
  ) {
    if (product.status === nextStatus) return;
    setBusyId(product.id);
    setErrorMsg(null);
    try {
      const updated = await updateLivestockStatus(product.id, nextStatus);
      onProductUpdated(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMeatStep(product: Product, delta: number) {
    setBusyId(product.id);
    setErrorMsg(null);
    try {
      const updated = await stepMeatStock(product.id, delta);
      onProductUpdated(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Stock update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleTogglePublish(product: Product) {
    setBusyId(product.id);
    setErrorMsg(null);
    try {
      const updated = await togglePublishProduct(
        product.id,
        !product.is_published
      );
      onProductUpdated(updated);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Visibility update failed."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingProduct) return;
    setDeletingBusy(true);
    setErrorMsg(null);
    try {
      await deleteProduct(deletingProduct.id);
      onProductDeleted(deletingProduct.id);
      setDeletingProduct(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not delete product."
      );
      setDeletingProduct(null);
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Active Inventory Valuation Summary */}
      {!loading && products.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-hairline bg-sand/45 px-4 py-3">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
              Active Inventory Est.
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-lg font-semibold text-forest">
                {formatPricePHP(inventorySummary.total)}
              </span>
              {inventorySummary.unpricedActive > 0 && (
                <span className="font-mono text-[10px] text-terracotta">
                  +{inventorySummary.unpricedActive} unpriced
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-stone-hairline bg-card px-4 py-3">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
              Livestock Est. Value
            </span>
            <span className="mt-1 block font-mono text-lg font-semibold text-ink">
              {formatPricePHP(inventorySummary.livestock)}
            </span>
          </div>

          <div className="rounded-lg border border-stone-hairline bg-card px-4 py-3">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
              Farm Meats Est. Value
            </span>
            <span className="mt-1 block font-mono text-lg font-semibold text-ink">
              {formatPricePHP(inventorySummary.meat)}
            </span>
          </div>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { label: `All (${products.length})`, value: "all" },
              {
                label: `Livestock (${products.filter((p) => p.listing_type === "livestock").length})`,
                value: "livestock",
              },
              {
                label: `Meats (${products.filter((p) => p.listing_type === "meat").length})`,
                value: "meat",
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilterType(tab.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                filterType === tab.value
                  ? "bg-forest text-cream"
                  : "border border-stone-border bg-card text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Card / Grid View Toggle */}
          <div
            className="inline-flex rounded-md border border-stone-border bg-card p-0.5"
            role="group"
            aria-label="Products view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="Card list view"
              aria-label="Card list view"
              aria-pressed={viewMode === "list"}
              className={`inline-flex h-7 w-8 items-center justify-center rounded transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-forest text-cream"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Grid view"
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`inline-flex h-7 w-8 items-center justify-center rounded transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-forest text-cream"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleToggleLogs()}
          >
            <History className="h-4 w-4" />
            Stock Logs
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Search Box */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by SKU, name, or category..."
          aria-label="Search inventory"
          className="pl-9"
        />
      </div>

      {!loading && filtered.length > 0 && (
        <PaginationBar
          position="top"
          currentPage={safePage}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      )}

      {errorMsg && (
        <p className="rounded-md border border-[#EDCCA9] bg-[#FDF0E6] px-3 py-2 text-xs font-medium text-[#A8531B]">
          {errorMsg}
        </p>
      )}

      {/* Collapsible Stock Audit Logs */}
      {logsOpen && (
        <Card className="p-4 space-y-3 bg-sand/35">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
              Recent Stock Audit Logs
            </h3>
            <button
              type="button"
              onClick={() => setLogsOpen(false)}
              className="text-xs text-ink-muted hover:text-ink cursor-pointer"
            >
              Hide
            </button>
          </div>
          {logsLoading ? (
            <p className="text-xs text-ink-muted">Loading logs...</p>
          ) : logs.length === 0 ? (
            <p className="text-xs text-ink-muted">
              No stock changes recorded yet. Adjust a meat quantity or animal status to see logs here.
            </p>
          ) : (
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {logs.slice(0, 15).map((log) => {
                const prod = productMap.get(log.product_id);
                return (
                  <div
                    key={log.id}
                    className="flex flex-col gap-0.5 rounded border border-stone-hairline bg-card px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <span className="font-mono font-semibold text-ink">
                        {prod ? `${prod.sku} · ${prod.name}` : log.product_id.slice(0, 8)}
                      </span>
                      <span className="ml-2 text-ink-muted">{log.note}</span>
                    </div>
                    <div className="font-mono text-[11px] text-ink-subtle">
                      {log.previous_qty} → {log.new_qty} ({log.previous_status} →{" "}
                      {log.new_status})
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Product List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="h-28 animate-pulse bg-sand/40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed bg-sand/35 p-10 text-center">
          <p className="font-serif text-lg text-ink">No products found</p>
          <p className="mt-1 text-xs text-ink-muted">
            Tap &ldquo;Add Product&rdquo; above to create a new listing.
          </p>
        </Card>
      ) : viewMode === "grid" ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedProducts.map((product) => {
              const isBusy = busyId === product.id;
              const isHidden = !product.is_published;
              const showPrice = shouldShowPrice(product);
              const expiryInfo = getReservationExpiryInfo(
                product,
                reservationExpiryHours
              );

              return (
                <Card
                  key={product.id}
                  className={`flex flex-col overflow-hidden transition-colors ${
                    isHidden
                      ? "border-dashed border-[#CFC9BE] bg-[#ECE9E2]/85"
                      : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(product);
                      setFormOpen(true);
                    }}
                    aria-label={`Edit ${product.name}`}
                    className="group relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/50"
                  >
                    {product.images[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className={`h-full w-full object-cover transition-all duration-200 group-hover:scale-[1.03] ${
                          isHidden ? "grayscale opacity-40" : ""
                        }`}
                      />
                    ) : (
                      <span
                        className={`font-mono text-xs uppercase text-ink-subtle ${
                          isHidden ? "opacity-50" : ""
                        }`}
                      >
                        {product.sku}
                      </span>
                    )}

                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      <StatusBadge
                        status={product.status}
                        listingType={product.listing_type}
                        className={isHidden ? "grayscale opacity-50" : ""}
                      />
                      {expiryInfo.remainingLabel && (
                        <Badge
                          variant="outline"
                          className="bg-card/90 font-mono text-[10px] text-terracotta"
                        >
                          {expiryInfo.remainingLabel}
                        </Badge>
                      )}
                      {isHidden && (
                        <Badge
                          variant="sold"
                          className="bg-[#DDD9D0] text-[#4E4B45] gap-1"
                        >
                          <EyeOff className="h-3 w-3" />
                          Hidden
                        </Badge>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col justify-between gap-3.5 p-4">
                    <div>
                      <p className="font-mono text-xs text-ink-subtle">
                        {product.sku} · {product.category}
                      </p>
                      <h3
                        className={`mt-0.5 truncate font-serif text-lg font-medium ${
                          isHidden
                            ? "text-ink-subtle line-through decoration-ink-subtle/45"
                            : "text-ink"
                        }`}
                      >
                        {product.name}
                      </h3>
                      <div
                        className={`mt-1 space-y-0.5 text-xs ${
                          isHidden ? "opacity-50 grayscale" : ""
                        }`}
                      >
                        <div>
                          {showPrice && product.price !== null ? (
                            <span className="font-mono font-semibold text-ink">
                              {formatPricePHP(product.price)}{" "}
                              <span className="font-normal text-ink-subtle">
                                / {product.unit}
                              </span>
                            </span>
                          ) : (
                            <span className="font-serif italic text-terracotta">
                              Ask for Price
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-baseline gap-x-2 font-mono text-[11px] text-ink-muted">
                          <span>
                            Stock:{" "}
                            <strong className="font-semibold text-ink">
                              {product.stock_qty} {product.unit}
                            </strong>
                          </span>
                          {product.price !== null &&
                            product.stock_qty > 1 &&
                            product.status !== "sold" &&
                            product.status !== "sold_out" && (
                              <span className="text-ink-subtle">
                                · Est. {formatPricePHP(product.price * product.stock_qty)}
                              </span>
                            )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 border-t border-stone-hairline pt-3">
                      <div
                        className={
                          isHidden
                            ? "opacity-40 grayscale pointer-events-none select-none"
                            : ""
                        }
                      >
                        {product.listing_type === "livestock" ? (
                          <div
                            className="grid grid-cols-3 rounded-md border border-stone-border bg-cream p-0.5"
                            role="group"
                            aria-label={`Status for ${product.name}`}
                          >
                            {(["available", "reserved", "sold"] as const).map(
                              (st) => {
                                const active = product.status === st;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={isBusy || isHidden}
                                    onClick={() =>
                                      void handleLivestockStatus(product, st)
                                    }
                                    className={`rounded py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                                      active
                                        ? "bg-forest text-cream"
                                        : "text-ink-muted hover:text-ink"
                                    }`}
                                  >
                                    {st}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center justify-between rounded-md border border-stone-border bg-cream p-1">
                            <button
                              type="button"
                              disabled={isBusy || isHidden || product.stock_qty <= 0}
                              onClick={() => void handleMeatStep(product, -1)}
                              aria-label={`Decrease stock for ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded bg-card border border-stone-border text-ink hover:bg-sand disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="font-mono text-xs font-semibold text-ink">
                              {product.stock_qty} {product.unit}
                            </span>
                            <button
                              type="button"
                              disabled={isBusy || isHidden}
                              onClick={() => void handleMeatStep(product, 1)}
                              aria-label={`Increase stock for ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded bg-card border border-stone-border text-ink hover:bg-sand disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          <Button
                            type="button"
                            variant={isHidden ? "default" : "outline"}
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleTogglePublish(product)}
                          >
                            {product.is_published ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                Hide
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                Publish
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingProduct(product);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                        </div>

                        {isHidden && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setDeletingProduct(product)}
                            className="w-full border-[#D9A7A7] bg-card text-[#9E3232] hover:bg-[#FBEAEA] hover:text-[#7E2424]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete Permanently
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <PaginationBar
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      ) : (
        <>
          <div className="space-y-3">
            {paginatedProducts.map((product) => {
            const isBusy = busyId === product.id;
            const isHidden = !product.is_published;
            const showPrice = shouldShowPrice(product);
            const expiryInfo = getReservationExpiryInfo(
              product,
              reservationExpiryHours
            );

            return (
              <Card
                key={product.id}
                className={`p-4 transition-colors ${
                  isHidden
                    ? "border-dashed border-[#CFC9BE] bg-[#ECE9E2]/85"
                    : ""
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  {/* Left: Thumb + Title + Meta */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(product);
                        setFormOpen(true);
                      }}
                      aria-label={`Edit ${product.name}`}
                      className={`h-16 w-20 shrink-0 overflow-hidden rounded-md border border-stone-border bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center transition-all hover:border-forest/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/50 ${
                        isHidden ? "grayscale opacity-40" : ""
                      }`}
                    >
                      {product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="h-full w-full object-cover transition-transform duration-200 hover:scale-105"
                        />
                      ) : (
                        <span className="font-mono text-[10px] uppercase text-ink-subtle">
                          {product.sku}
                        </span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-mono text-xs ${
                            isHidden ? "text-ink-subtle/75" : "text-ink-subtle"
                          }`}
                        >
                          {product.sku} · {product.category}
                        </span>
                        <StatusBadge
                          status={product.status}
                          listingType={product.listing_type}
                          className={isHidden ? "grayscale opacity-45" : ""}
                        />
                        {expiryInfo.remainingLabel && (
                          <Badge
                            variant="outline"
                            className="font-mono text-[10px] text-terracotta"
                          >
                            {expiryInfo.remainingLabel}
                          </Badge>
                        )}
                        {isHidden && (
                          <Badge
                            variant="sold"
                            className="bg-[#DDD9D0] text-[#4E4B45] gap-1"
                          >
                            <EyeOff className="h-3 w-3" />
                            Hidden
                          </Badge>
                        )}
                      </div>

                      <h3
                        className={`mt-0.5 truncate font-serif text-lg font-medium ${
                          isHidden
                            ? "text-ink-subtle line-through decoration-ink-subtle/45"
                            : "text-ink"
                        }`}
                      >
                        {product.name}
                      </h3>

                      <div
                        className={`mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs ${
                          isHidden ? "opacity-50 grayscale" : ""
                        }`}
                      >
                        {showPrice && product.price !== null ? (
                          <span className="font-mono font-semibold text-ink">
                            {formatPricePHP(product.price)}{" "}
                            <span className="font-normal text-ink-subtle">
                              / {product.unit}
                            </span>
                          </span>
                        ) : (
                          <span className="font-serif italic text-terracotta">
                            Ask for Price
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-ink-muted">
                          · Stock:{" "}
                          <strong className="font-semibold text-ink">
                            {product.stock_qty} {product.unit}
                          </strong>
                        </span>
                        {product.price !== null &&
                          product.stock_qty > 1 &&
                          product.status !== "sold" &&
                          product.status !== "sold_out" && (
                            <span className="font-mono text-[11px] text-ink-subtle">
                              · Est. {formatPricePHP(product.price * product.stock_qty)}
                            </span>
                          )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Mobile-Friendly Inline Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-hairline pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                    <div
                      className={
                        isHidden
                          ? "opacity-40 grayscale pointer-events-none select-none"
                          : ""
                      }
                    >
                      {product.listing_type === "livestock" ? (
                        <div
                          className="inline-flex rounded-md border border-stone-border bg-cream p-0.5"
                          role="group"
                          aria-label={`Status for ${product.name}`}
                        >
                          {(["available", "reserved", "sold"] as const).map(
                            (st) => {
                              const active = product.status === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={isBusy || isHidden}
                                  onClick={() =>
                                    void handleLivestockStatus(product, st)
                                  }
                                  className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                                    active
                                      ? "bg-forest text-cream"
                                      : "text-ink-muted hover:text-ink"
                                  }`}
                                >
                                  {st}
                                </button>
                              );
                            }
                          )}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-md border border-stone-border bg-cream p-1">
                          <button
                            type="button"
                            disabled={isBusy || isHidden || product.stock_qty <= 0}
                            onClick={() => void handleMeatStep(product, -1)}
                            aria-label={`Decrease stock for ${product.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded bg-card border border-stone-border text-ink hover:bg-sand disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="min-w-[4.5rem] text-center font-mono text-xs font-semibold text-ink">
                            {product.stock_qty} {product.unit}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy || isHidden}
                            onClick={() => void handleMeatStep(product, 1)}
                            aria-label={`Increase stock for ${product.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded bg-card border border-stone-border text-ink hover:bg-sand disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant={isHidden ? "default" : "outline"}
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleTogglePublish(product)}
                        title={
                          product.is_published
                            ? "Hide from website"
                            : "Publish on website"
                        }
                      >
                        {product.is_published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Publish</span>
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingProduct(product);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>

                      {isHidden && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setDeletingProduct(product)}
                          title={`Delete ${product.sku} permanently`}
                          className="border-[#D9A7A7] bg-card text-[#9E3232] hover:bg-[#FBEAEA] hover:text-[#7E2424]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Delete</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
          </div>

          <PaginationBar
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      <ProductFormModal
        open={formOpen}
        existingProduct={editingProduct}
        allProducts={products}
        onClose={() => setFormOpen(false)}
        onSaved={(saved) => {
          if (editingProduct) {
            onProductUpdated(saved);
          } else {
            onProductCreated(saved);
          }
          setFormOpen(false);
        }}
      />

      {/* Centered Blurred Permanent Delete Confirmation Popup */}
      {deletingProduct && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-product-title"
          onClick={() => {
            if (!deletingBusy) setDeletingProduct(null);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-stone-border bg-card p-6 shadow-2xl space-y-4"
          >
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                {deletingProduct.sku} · {deletingProduct.category}
              </p>
              <h2
                id="delete-product-title"
                className="mt-1 font-serif text-xl font-medium text-ink"
              >
                Delete &ldquo;{deletingProduct.name}&rdquo;?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                This permanently removes the listing and its stock logs. Past buyer inquiries will keep their text snapshot.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={deletingBusy}
                onClick={() => setDeletingProduct(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={deletingBusy}
                onClick={() => void handleConfirmDelete()}
                className="bg-[#B33A3A] text-cream hover:bg-[#992F2F] focus-visible:ring-[#B33A3A]"
              >
                {deletingBusy ? "Deleting..." : "Delete Permanently"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
