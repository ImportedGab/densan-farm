import { lazy, Suspense } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { buttonVariants } from "@/components/ui/button";
import { FarmLoader } from "@/components/ui/farm-loader";
import { HomePage } from "@/pages/HomePage";

const LivestockCatalogPage = lazy(() =>
  import("@/pages/LivestockCatalogPage").then((m) => ({
    default: m.LivestockCatalogPage,
  }))
);
const ProductDetailPage = lazy(() =>
  import("@/pages/ProductDetailPage").then((m) => ({
    default: m.ProductDetailPage,
  }))
);
const LoginPage = lazy(() =>
  import("@/pages/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const AdminPage = lazy(() =>
  import("@/pages/AdminPage").then((m) => ({ default: m.AdminPage }))
);

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-cream px-4 text-sm text-ink-muted">
      Loading...
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-terracotta">404</p>
      <h1 className="mt-2 font-serif text-3xl font-medium text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-ink-muted">
        The link you opened may have moved or is no longer available.
      </p>
      <Link to="/" className={buttonVariants({ className: "mt-6" })}>
        Back to Catalog
      </Link>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/livestock"
            element={
              <Suspense fallback={<PageFallback />}>
                <LivestockCatalogPage />
              </Suspense>
            }
          />
          <Route
            path="/livestock/:id"
            element={
              <Suspense fallback={<PageFallback />}>
                <ProductDetailPage />
              </Suspense>
            }
          />
          <Route path="/about" element={<Navigate to="/#about" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route
          path="/login"
          element={
            <Suspense fallback={<PageFallback />}>
              <LoginPage />
            </Suspense>
          }
        />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<FarmLoader label="Loading admin portal" />}>
              <AdminPage />
            </Suspense>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
