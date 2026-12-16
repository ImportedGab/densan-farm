import { useEffect, useMemo, useState } from "react";
import {
  LayoutGrid,
  LayoutList,
  MapPin,
  PackageCheck,
  Phone,
} from "lucide-react";
import { InquiryDetailModal } from "@/components/admin/InquiryDetailModal";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  confirmInquiryAndDeductStock,
  updateInquiryStatus,
} from "@/services/inquiryService";
import { updateLivestockStatus } from "@/services/productService";
import {
  calculateEstimatedTotal,
  formatPricePHP,
  type Inquiry,
  type InquiryStatus,
  type Product,
  type ProductStatus,
} from "@/types/database";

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
  reservationExpiryHours?: number;
  onInquiryUpdated: (updated: Inquiry) => void;
  onProductUpdated: (updated: Product) => void;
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
  reservationExpiryHours = 48,
  onInquiryUpdated,
  onProductUpdated,
  onEditProduct,
  onRefreshAll,
}: AdminInquiriesTabProps) {
  const [filter, setFilter] = useState<"all" | InquiryStatus>("all");
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");
  const [page, setPage] = useState(1);
  const [viewingInquiryId, setViewingInquiryId] = useState<string | null>(null);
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

  const viewingInquiry = useMemo(
    () => inquiries.find((i) => i.id === viewingInquiryId) ?? null,
    [inquiries, viewingInquiryId]
  );
  const viewingProduct = viewingInquiry?.product_id
    ? productMap.get(viewingInquiry.product_id)
    : undefined;

  const pipelineSummary = useMemo(() => {
    const sumList = (list: Inquiry[]) => {
      let total = 0;
      let unpriced = 0;
      for (const inq of list) {
        const prod = inq.product_id ? productMap.get(inq.product_id) : undefined;
        const est = calculateEstimatedTotal(prod, inq.requested_qty ?? 1, {
          ignoreVisibility: true,
        });
        if (est !== null) {
          total += est;
        } else {
          unpriced += 1;
        }
      }
      return { total, unpriced, count: list.length };
    };

    const pending = sumList(
      inquiries.filter((i) => i.status === "new" || i.status === "contacted")
    );
    const confirmed = sumList(
      inquiries.filter((i) => i.status === "confirmed")
    );
    const current = sumList(filtered);

    return { pending, confirmed, current };
  }, [inquiries, filtered, productMap]);

  async function handleStatusChange(inquiry: Inquiry, nextStatus: InquiryStatus) {
    if (inquiry.status === nextStatus) return;
    setBusyId(inquiry.id);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const updated = await updateInquiryStatus(inquiry.id, nextStatus);
      onInquiryUpdated(updated);
      setFeedbackMsg(`Inquiry status updated to "${nextStatus}".`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update inquiry status."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleLivestockStatusChange(
    inquiry: Inquiry,
    product: Product,
    nextStatus: Extract<ProductStatus, "available" | "reserved" | "sold">
  ) {
    if (product.status === nextStatus) return;
    setBusyId(inquiry.id);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const note =
        nextStatus === "reserved"
          ? `Reserved for ${inquiry.buyer_name}`
          : nextStatus === "sold"
            ? `Marked sold (${inquiry.buyer_name})`
            : `Released back to available (${inquiry.buyer_name})`;
      const updatedProduct = await updateLivestockStatus(
        product.id,
        nextStatus,
        note
      );
      onProductUpdated(updatedProduct);
      setFeedbackMsg(`${product.sku} marked as "${nextStatus}".`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to update animal status."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmAndReserve(inquiry: Inquiry, product: Product) {
    setBusyId(inquiry.id);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const [updatedInquiry, updatedProduct] = await Promise.all([
        inquiry.status === "confirmed"
          ? Promise.resolve(inquiry)
          : updateInquiryStatus(inquiry.id, "confirmed"),
        product.status === "reserved"
          ? Promise.resolve(product)
          : updateLivestockStatus(
              product.id,
              "reserved",
              `Reserved for ${inquiry.buyer_name}`
            ),
      ]);
      onInquiryUpdated(updatedInquiry);
      onProductUpdated(updatedProduct);
      setFeedbackMsg(
        `Reservation confirmed & ${product.sku} marked as Reserved.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to confirm reservation and update animal status."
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
      {/* Pipeline Estimated Value Summary */}
      {!loading && inquiries.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-hairline bg-card px-4 py-3">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
              Pending Pipeline ({pipelineSummary.pending.count})
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-lg font-semibold text-ink">
                {formatPricePHP(pipelineSummary.pending.total)}
              </span>
              {pipelineSummary.pending.unpriced > 0 && (
                <span className="font-mono text-[10px] text-terracotta">
                  +{pipelineSummary.pending.unpriced} unpriced
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-stone-hairline bg-card px-4 py-3">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
              Confirmed Orders ({pipelineSummary.confirmed.count})
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-lg font-semibold text-forest">
                {formatPricePHP(pipelineSummary.confirmed.total)}
              </span>
              {pipelineSummary.confirmed.unpriced > 0 && (
                <span className="font-mono text-[10px] text-terracotta">
                  +{pipelineSummary.confirmed.unpriced} unpriced
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-stone-hairline bg-sand/45 px-4 py-3">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
              {filter === "all" ? "All Inquiries" : `${filter} Filter`} Est. ({pipelineSummary.current.count})
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-lg font-semibold text-ink">
                {formatPricePHP(pipelineSummary.current.total)}
              </span>
              {pipelineSummary.current.unpriced > 0 && (
                <span className="font-mono text-[10px] text-terracotta">
                  +{pipelineSummary.current.unpriced} unpriced
                </span>
              )}
            </div>
          </div>
        </div>
      )}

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
                ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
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
            const estimatedTotal = calculateEstimatedTotal(
              linkedProduct,
              inquiry.requested_qty ?? 1,
              { ignoreVisibility: true }
            );

            if (viewMode === "grid") {
              return (
                <Card
                  key={inquiry.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setViewingInquiryId(inquiry.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setViewingInquiryId(inquiry.id);
                    }
                  }}
                  aria-label={`View inquiry from ${inquiry.buyer_name}`}
                  className="group flex cursor-pointer flex-col overflow-hidden transition-all hover:border-forest/45 hover:shadow-sm"
                >
                  {/* Top Photo Banner */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
                    {linkedProduct?.images[0] ? (
                      <img
                        src={linkedProduct.images[0]}
                        alt={linkedProduct.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <span className="font-mono text-xs uppercase text-ink-subtle">
                        {linkedProduct?.sku ?? "Inquiry"}
                      </span>
                    )}

                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      <Badge
                        variant={statusBadgeVariant(inquiry.status)}
                        className="capitalize shadow-2xs"
                      >
                        {inquiry.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-2.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate font-serif text-lg font-medium text-ink transition-colors group-hover:text-forest">
                            {inquiry.buyer_name}
                          </h3>
                          <Badge variant="outline" className="shrink-0 capitalize">
                            {inquiry.fulfillment_method === "delivery"
                              ? "Delivery"
                              : "Pickup"}
                          </Badge>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          {phoneDigits.length >= 7 ? (
                            <a
                              href={`tel:${phoneDigits}`}
                              onClick={(e) => e.stopPropagation()}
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

                      {(inquiry.product_snapshot || linkedProduct) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-stone-hairline bg-cream px-2.5 py-1.5">
                          <span className="min-w-0 truncate font-mono text-xs text-ink">
                            {inquiry.product_snapshot || linkedProduct?.name}
                            {inquiry.requested_qty
                              ? ` × ${inquiry.requested_qty}${linkedProduct ? ` ${linkedProduct.unit}` : ""}`
                              : ""}
                          </span>
                          {estimatedTotal !== null ? (
                            <span className="shrink-0 font-mono text-xs font-semibold text-forest">
                              Est. {formatPricePHP(estimatedTotal)}
                            </span>
                          ) : (
                            <span className="shrink-0 font-serif text-xs italic text-terracotta">
                              Quote needed
                            </span>
                          )}
                        </div>
                      )}

                      {inquiry.fulfillment_method === "delivery" &&
                        inquiry.delivery_address && (
                          <div className="flex items-start gap-1.5 rounded-md border border-stone-hairline bg-sand/45 px-2.5 py-1.5 text-xs text-ink">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                            <span className="line-clamp-1 font-medium">
                              {inquiry.delivery_address}
                            </span>
                          </div>
                        )}

                      {inquiry.message && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
                          &ldquo;{inquiry.message}&rdquo;
                        </p>
                      )}
                    </div>

                    {canDeductMeatStock && (
                      <div className="border-t border-stone-hairline pt-2.5">
                        <Button
                          type="button"
                          variant="terracotta"
                          size="sm"
                          className="w-full"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleConfirmAndDeduct(inquiry);
                          }}
                        >
                          <PackageCheck className="h-4 w-4" />
                          Confirm &amp; Deduct Stock
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              );
            }

            return (
              <Card
                key={inquiry.id}
                role="button"
                tabIndex={0}
                onClick={() => setViewingInquiryId(inquiry.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setViewingInquiryId(inquiry.id);
                  }
                }}
                aria-label={`View inquiry from ${inquiry.buyer_name}`}
                className="group cursor-pointer overflow-hidden p-4 transition-all hover:border-forest/45 hover:shadow-sm sm:p-5"
              >
                <div className="flex items-stretch justify-between gap-4">
                  {/* Left Content */}
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-medium text-ink transition-colors group-hover:text-forest">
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

                      <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-ink-muted">
                        {phoneDigits.length >= 7 ? (
                          <a
                            href={`tel:${phoneDigits}`}
                            onClick={(e) => e.stopPropagation()}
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

                    {(inquiry.product_snapshot || linkedProduct) && (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex max-w-full items-center rounded-md border border-stone-hairline bg-cream px-2.5 py-1 font-mono text-xs text-ink">
                          <span className="truncate">
                            {inquiry.product_snapshot || linkedProduct?.name}
                            {inquiry.requested_qty
                              ? ` × ${inquiry.requested_qty}${linkedProduct ? ` ${linkedProduct.unit}` : ""}`
                              : ""}
                          </span>
                        </div>
                        {estimatedTotal !== null ? (
                          <span className="inline-flex items-center rounded-md border border-[#C5DBC7] bg-[#E6F0E7] px-2.5 py-1 font-mono text-xs font-semibold text-forest">
                            Est. {formatPricePHP(estimatedTotal)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-md border border-stone-hairline bg-sand/50 px-2 py-1 font-serif text-xs italic text-terracotta">
                            Quote needed
                          </span>
                        )}
                      </div>
                    )}

                    {inquiry.fulfillment_method === "delivery" &&
                      inquiry.delivery_address && (
                        <div className="flex items-start gap-2 rounded-md border border-stone-hairline bg-sand/45 px-3 py-1.5 text-xs text-ink">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                          <div className="min-w-0">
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
                      <p className="line-clamp-2 text-sm text-ink-muted">
                        &ldquo;{inquiry.message}&rdquo;
                      </p>
                    )}

                    {canDeductMeatStock && (
                      <div className="pt-1">
                        <Button
                          type="button"
                          variant="terracotta"
                          size="sm"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleConfirmAndDeduct(inquiry);
                          }}
                        >
                          <PackageCheck className="h-4 w-4" />
                          Confirm &amp; Deduct Stock
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Right Enlarged Product Image */}
                  {linkedProduct && (
                    <div className="relative h-28 w-28 shrink-0 self-center overflow-hidden rounded-lg border border-stone-border bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center sm:h-36 sm:w-44">
                      {linkedProduct.images[0] ? (
                        <img
                          src={linkedProduct.images[0]}
                          alt={linkedProduct.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <span className="px-2 text-center font-mono text-xs uppercase text-ink-subtle">
                          {linkedProduct.sku}
                        </span>
                      )}
                    </div>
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

      <InquiryDetailModal
        inquiry={viewingInquiry}
        product={viewingProduct}
        busy={viewingInquiry ? busyId === viewingInquiry.id : false}
        reservationExpiryHours={reservationExpiryHours}
        feedbackMsg={feedbackMsg}
        errorMsg={errorMsg}
        onClose={() => {
          setViewingInquiryId(null);
          setErrorMsg(null);
        }}
        onStatusChange={handleStatusChange}
        onConfirmAndDeduct={handleConfirmAndDeduct}
        onLivestockStatusChange={handleLivestockStatusChange}
        onConfirmAndReserve={handleConfirmAndReserve}
        onEditProduct={onEditProduct}
      />
    </div>
  );
}
