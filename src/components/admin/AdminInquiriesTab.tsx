import { useEffect, useMemo, useState } from "react";
import {
  Check,
  LayoutGrid,
  LayoutList,
  MapPin,
  PackageCheck,
  Phone,
} from "lucide-react";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  confirmInquiryAndDeductStock,
  updateInquiryStatus,
} from "@/services/inquiryService";
import type { Inquiry, InquiryStatus, Product } from "@/types/database";

const STATUS_STEPS: InquiryStatus[] = [
  "new",
  "contacted",
  "confirmed",
  "closed",
];

interface AdminInquiriesTabProps {
  inquiries: Inquiry[];
  products: Product[];
  loading: boolean;
  onInquiryUpdated: (updated: Inquiry) => void;
  onEditProduct?: (product: Product) => void;
  onRefreshAll: () => Promise<void>;
}

function statusBadgeVariant(
  status: InquiryStatus
): "available" | "limited" | "sold" {
  if (status === "confirmed") return "available";
  if (status === "new" || status === "contacted") return "limited";
  return "sold";
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const PAGE_SIZE = 10;

export function AdminInquiriesTab({
  inquiries,
  products,
  loading,
  onInquiryUpdated,
  onEditProduct,
  onRefreshAll,
}: AdminInquiriesTabProps) {
  const [filter, setFilter] = useState<"all" | InquiryStatus>("all");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    if (filter === "all") return inquiries;
    return inquiries.filter((i) => i.status === filter);
  }, [inquiries, filter]);

  useEffect(() => {
    setPage(1);
  }, [filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedInquiries = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  async function handleStatusChange(inquiry: Inquiry, nextStatus: InquiryStatus) {
    if (inquiry.status === nextStatus) return;
    setBusyId(inquiry.id);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const updated = await updateInquiryStatus(inquiry.id, nextStatus);
      onInquiryUpdated(updated);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update inquiry status."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmAndDeduct(inquiry: Inquiry) {
    setBusyId(inquiry.id);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await confirmInquiryAndDeductStock(
        inquiry.id,
        inquiry.requested_qty ?? 1
      );
      await onRefreshAll();
      setFeedbackMsg(
        res.stock_deducted
          ? `Order confirmed & stock updated (${res.previous_qty} → ${res.new_qty}, status: ${res.new_status}).`
          : "Order confirmed."
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to confirm order and deduct stock."
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Status Filters + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["all", ...STATUS_STEPS] as const).map((st) => {
            const count =
              st === "all"
                ? inquiries.length
                : inquiries.filter((i) => i.status === st).length;
            const active = filter === st;

            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  active
                    ? "bg-forest text-cream"
                    : "border border-stone-border bg-card text-ink-muted hover:text-ink"
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>

        <div
          className="inline-flex rounded-md border border-stone-border bg-card p-0.5"
          role="group"
          aria-label="Inquiries view mode"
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

      {feedbackMsg && (
        <p className="rounded-md border border-[#C5DBC7] bg-[#E6F0E7] px-3 py-2 text-xs font-medium text-forest">
          {feedbackMsg}
        </p>
      )}

      {errorMsg && (
        <p className="rounded-md border border-[#EDCCA9] bg-[#FDF0E6] px-3 py-2 text-xs font-medium text-[#A8531B]">
          {errorMsg}
        </p>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <Card key={n} className="h-36 animate-pulse bg-sand/40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed bg-sand/35 p-10 text-center">
          <p className="font-serif text-lg text-ink">No inquiries here yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Reservations and meat orders submitted on the website will appear here immediately.
          </p>
        </Card>
      ) : (
        <>
          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 gap-4 md:grid-cols-2"
                : "space-y-3"
            }
          >
            {paginatedInquiries.map((inquiry) => {
            const isBusy = busyId === inquiry.id;
            const linkedProduct = inquiry.product_id
              ? productMap.get(inquiry.product_id)
              : undefined;
            const canDeductMeatStock =
              inquiry.status !== "confirmed" &&
              inquiry.status !== "closed" &&
              Boolean(inquiry.product_id) &&
              (inquiry.inquiry_type === "meat" ||
                linkedProduct?.listing_type === "meat");

            const phoneDigits = inquiry.contact_info.replace(/[^\d+]/g, "");

            return (
              <Card key={inquiry.id} className="p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-lg font-medium text-ink">
                        {inquiry.buyer_name}
                      </h3>
                      <Badge
                        variant={statusBadgeVariant(inquiry.status)}
                        className="capitalize"
                      >
                        {inquiry.status}
                      </Badge>
                      <Badge variant="outline" className="capitalize">
                        {inquiry.fulfillment_method === "delivery"
                          ? "Local Delivery"
                          : "Farm Pickup"}
                      </Badge>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                      {phoneDigits.length >= 7 ? (
                        <a
                          href={`tel:${phoneDigits}`}
                          className="inline-flex items-center gap-1 font-mono font-medium text-forest hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {inquiry.contact_info}
                        </a>
                      ) : (
                        <span className="font-mono text-ink">
                          {inquiry.contact_info}
                        </span>
                      )}
                      <span>·</span>
                      <span className="font-mono text-[11px] text-ink-subtle">
                        {formatDateTime(inquiry.created_at)}
                      </span>
                    </div>
                  </div>

                  {(inquiry.product_snapshot || linkedProduct) &&
                    (linkedProduct && onEditProduct ? (
                      <button
                        type="button"
                        onClick={() => onEditProduct(linkedProduct)}
                        title={`Edit ${linkedProduct.sku}`}
                        className="group flex items-center gap-2 rounded-md border border-stone-hairline bg-cream px-2.5 py-1.5 text-left font-mono text-xs text-ink transition-colors hover:border-forest/50 cursor-pointer"
                      >
                        <span className="h-7 w-8 shrink-0 overflow-hidden rounded border border-stone-border bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
                          {linkedProduct.images[0] ? (
                            <img
                              src={linkedProduct.images[0]}
                              alt={linkedProduct.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-[9px] uppercase text-ink-subtle">
                              {linkedProduct.sku}
                            </span>
                          )}
                        </span>
                        <span className="group-hover:text-forest">
                          {inquiry.product_snapshot || linkedProduct.name}
                          {inquiry.requested_qty
                            ? ` × ${inquiry.requested_qty} ${linkedProduct.unit}`
                            : ""}
                        </span>
                      </button>
                    ) : (
                      <div className="rounded-md border border-stone-hairline bg-cream px-3 py-1.5 font-mono text-xs text-ink">
                        {inquiry.product_snapshot}
                        {inquiry.requested_qty
                          ? ` × ${inquiry.requested_qty}`
                          : ""}
                      </div>
                    ))}
                </div>

                {inquiry.fulfillment_method === "delivery" &&
                  inquiry.delivery_address && (
                    <div className="flex items-start gap-2 rounded-md border border-stone-hairline bg-sand/45 px-3 py-2 text-xs text-ink">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                      <div>
                        <span className="font-mono text-[10px] uppercase text-ink-subtle">
                          Delivery Address:{" "}
                        </span>
                        <span className="font-medium">
                          {inquiry.delivery_address}
                        </span>
                      </div>
                    </div>
                  )}

                {inquiry.message && (
                  <p className="text-sm text-ink-muted">
                    &ldquo;{inquiry.message}&rdquo;
                  </p>
                )}

                {/* Status Progression & Optional Stock Deduction */}
                <div className="flex flex-col gap-2.5 border-t border-stone-hairline pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div
                    className="inline-flex flex-wrap rounded-md border border-stone-border bg-cream p-0.5"
                    role="group"
                    aria-label="Update inquiry status"
                  >
                    {STATUS_STEPS.map((st) => {
                      const active = inquiry.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(inquiry, st)}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                            active
                              ? "bg-forest text-cream"
                              : "text-ink-muted hover:text-ink"
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          {st}
                        </button>
                      );
                    })}
                  </div>

                  {canDeductMeatStock && (
                    <Button
                      type="button"
                      variant="terracotta"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleConfirmAndDeduct(inquiry)}
                    >
                      <PackageCheck className="h-4 w-4" />
                      Confirm &amp; Deduct Stock
                    </Button>
                  )}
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
    </div>
  );
}
