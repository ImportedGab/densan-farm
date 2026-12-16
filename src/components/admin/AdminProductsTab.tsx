import { useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  History,
  Minus,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  listStockLogs,
  stepMeatStock,
  togglePublishProduct,
  updateLivestockStatus,
} from "@/services/productService";
import {
  formatPricePHP,
  shouldShowPrice,
  type ListingType,
  type Product,
  type StockLog,
} from "@/types/database";

interface AdminProductsTabProps {
  products: Product[];
  loading: boolean;
  onProductUpdated: (updated: Product) => void;
  onProductCreated: (created: Product) => void;
}

export function AdminProductsTab({
  products,
  loading,
  onProductUpdated,
  onProductCreated,
}: AdminProductsTabProps) {
  const [filterType, setFilterType] = useState<"all" | ListingType>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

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

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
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

  return (
    <div className="space-y-4">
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

        <div className="flex items-center gap-2">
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
      ) : (
        <div className="space-y-3">
          {filtered.map((product) => {
            const isBusy = busyId === product.id;
            const isHidden = !product.is_published;
            const showPrice = shouldShowPrice(product);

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
                    <div
                      className={`h-16 w-20 shrink-0 overflow-hidden rounded-md border border-stone-border bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center transition-all ${
                        isHidden ? "grayscale opacity-40" : ""
                      }`}
                    >
                      {product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-mono text-[10px] uppercase text-ink-subtle">
                          {product.sku}
                        </span>
                      )}
                    </div>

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
                        className={`mt-0.5 text-xs ${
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
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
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
    </div>
  );
}
