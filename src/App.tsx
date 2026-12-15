import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { buttonVariants } from "@/components/ui/button";
import { AboutPage } from "@/pages/AboutPage";
import { AdminPage } from "@/pages/AdminPage";
import { HomePage } from "@/pages/HomePage";
import { LivestockCatalogPage } from "@/pages/LivestockCatalogPage";
import { LoginPage } from "@/pages/LoginPage";
import { ProductDetailPage } from "@/pages/ProductDetailPage";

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
          <Route path="/livestock" element={<LivestockCatalogPage />} />
          <Route path="/livestock/:id" element={<ProductDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
