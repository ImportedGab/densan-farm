import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, LogOut } from "lucide-react";
import { AdminInquiriesTab } from "@/components/admin/AdminInquiriesTab";
import { AdminProductsTab } from "@/components/admin/AdminProductsTab";
import { AdminSettingsTab } from "@/components/admin/AdminSettingsTab";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { Button } from "@/components/ui/button";
import { FarmLoader } from "@/components/ui/farm-loader";
import { isSlowConnection } from "@/lib/network";
import {
  getCurrentStaffSession,
  isDemoAuthMode,
  onAuthStateChange,
  signOut,
} from "@/services/authService";
import { listInquiries } from "@/services/inquiryService";
import { listAdminProducts } from "@/services/productService";
import { getFarmSettings } from "@/services/settingsService";
import type { Inquiry, Product, StaffSession } from "@/types/database";

const TABS = [
  { id: "products", label: "Products" },
  { id: "inquiries", label: "Inquiries" },
  { id: "settings", label: "Settings" },
] as const;

type AdminTab = (typeof TABS)[number]["id"];

export function AdminPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<StaffSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("products");

  const [products, setProducts] = useState<Product[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [reservationExpiryHours, setReservationExpiryHours] = useState(48);
  const [loadingData, setLoadingData] = useState(true);
  const [editingInquiryProduct, setEditingInquiryProduct] =
    useState<Product | null>(null);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [prodList, inqList, farmSettings] = await Promise.all([
        listAdminProducts(),
        listInquiries(),
        getFarmSettings(),
      ]);
      setProducts(prodList);
      setInquiries(inqList);
      setReservationExpiryHours(farmSettings.reservation_expiry_hours ?? 48);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const splashDurationMs = isSlowConnection() ? 0 : 4500;
    const minSplash =
      splashDurationMs > 0
        ? new Promise<void>((resolve) => {
            window.setTimeout(resolve, splashDurationMs);
          })
        : Promise.resolve();

    void getCurrentStaffSession().then(async (current) => {
      if (!active) return;
      if (!current) {
        setCheckingAuth(false);
        navigate("/login", { replace: true });
        return;
      }
      setSession(current);
      // Preload dashboard data while the 1.8s farmer loader plays
      await Promise.all([loadDashboardData(), minSplash]);
      if (!active) return;
      setCheckingAuth(false);
    });

    const unsubscribe = onAuthStateChange((nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) {
        navigate("/login", { replace: true });
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [navigate, loadDashboardData]);

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  if (checkingAuth) {
    return <FarmLoader label="Loading admin portal" />;
  }

  if (!session) {
    return null;
  }

  const newInquiriesCount = inquiries.filter((i) => i.status === "new").length;

  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* Sticky Mobile-First Admin Header */}
      <header className="sticky top-0 z-30 border-b border-stone-hairline bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0 sm:gap-3">
            <span className="font-serif text-lg font-semibold text-forest truncate">
              Densan Admin
            </span>
            <span
              aria-hidden="true"
              className="h-5 w-px bg-stone-border shrink-0 sm:h-6"
            />
            <picture className="shrink-0">
              <source srcSet="/densan-emblem.webp" type="image/webp" />
              <img
                src="/densan-emblem.png"
                alt="Densan Farm emblem"
                decoding="async"
                className="h-8 w-auto object-contain sm:h-9"
              />
            </picture>
            {isDemoAuthMode && (
              <span className="rounded bg-sand px-2 py-0.5 font-mono text-[10px] uppercase text-terracotta shrink-0">
                Demo Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-md border border-stone-border px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-sand/60 hover:text-forest"
            >
              View Site
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmSignOutOpen(true)}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
        {/* Mobile-First 3-Tab Switcher */}
        <div
          className="grid grid-cols-3 gap-1 rounded-lg border border-stone-border bg-sand/60 p-1"
          role="tablist"
          aria-label="Admin sections"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm ${
                  active
                    ? "bg-card text-forest shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === "inquiries" && newInquiriesCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta px-1.5 font-mono text-[10px] font-semibold text-cream">
                    {newInquiriesCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "products" && (
          <AdminProductsTab
            products={products}
            loading={loadingData}
            reservationExpiryHours={reservationExpiryHours}
            onProductCreated={(created) =>
              setProducts((prev) => [created, ...prev])
            }
            onProductUpdated={(updated) =>
              setProducts((prev) =>
                prev.map((p) => (p.id === updated.id ? updated : p))
              )
            }
            onProductDeleted={(deletedId) =>
              setProducts((prev) => prev.filter((p) => p.id !== deletedId))
            }
          />
        )}

        {activeTab === "inquiries" && (
          <AdminInquiriesTab
            inquiries={inquiries}
            products={products}
            loading={loadingData}
            reservationExpiryHours={reservationExpiryHours}
            onInquiryUpdated={(updated) =>
              setInquiries((prev) =>
                prev.map((i) => (i.id === updated.id ? updated : i))
              )
            }
            onProductUpdated={(updated) =>
              setProducts((prev) =>
                prev.map((p) => (p.id === updated.id ? updated : p))
              )
            }
            onEditProduct={setEditingInquiryProduct}
            onRefreshAll={loadDashboardData}
          />
        )}

        {activeTab === "settings" && (
          <AdminSettingsTab
            onSettingsUpdated={(updated) =>
              setReservationExpiryHours(updated.reservation_expiry_hours ?? 48)
            }
          />
        )}

        <ProductFormModal
          open={editingInquiryProduct !== null}
          existingProduct={editingInquiryProduct}
          allProducts={products}
          onClose={() => setEditingInquiryProduct(null)}
          onSaved={(updated) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            );
            setEditingInquiryProduct(null);
          }}
        />
      </main>

      {/* Sign Out Confirmation Modal */}
      {confirmSignOutOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="signout-confirm-title"
          onClick={() => setConfirmSignOutOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-stone-border bg-card p-6 shadow-2xl space-y-4"
          >
            <div>
              <h2
                id="signout-confirm-title"
                className="font-serif text-xl font-medium text-ink"
              >
                Sign out of Densan Admin?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                You will be returned to the sign-in screen. Any saved products and settings remain intact.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmSignOutOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleSignOut()}
                className="bg-[#B33A3A] text-cream hover:bg-[#993030]"
              >
                Continue Sign Out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
