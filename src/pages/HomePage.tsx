import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ProductQuickModal } from "@/components/catalog/ProductQuickModal";
import { FarmStorySection } from "@/components/home/FarmStorySection";
import { FulfillmentSection } from "@/components/home/FulfillmentSection";
import { HeroSection } from "@/components/home/HeroSection";
import { InquirySection } from "@/components/home/InquirySection";
import { LivestockSection } from "@/components/home/LivestockSection";
import { MeatsSection } from "@/components/home/MeatsSection";
import { listPublishedProducts } from "@/services/productService";
import { getFarmSettings } from "@/services/settingsService";
import type { FarmSettings, Product } from "@/types/database";

export function HomePage() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<FarmSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [selectedForInquiry, setSelectedForInquiry] = useState<Product | null>(
    null
  );

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [prodList, farmSettings] = await Promise.all([
          listPublishedProducts(),
          getFarmSettings(),
        ]);
        if (!active) return;
        setProducts(prodList);
        setSettings(farmSettings);

        const inquireParam = searchParams.get("inquire");
        if (inquireParam) {
          const matched = prodList.find(
            (p) =>
              p.id === inquireParam ||
              p.sku.toLowerCase() === inquireParam.toLowerCase()
          );
          if (matched) setSelectedForInquiry(matched);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [searchParams]);

  function handleSelectForInquiry(product: Product) {
    setQuickViewProduct(null);
    setSelectedForInquiry(product);
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <HeroSection />
      <LivestockSection
        products={products}
        loading={loading}
        onSelectForInquiry={handleSelectForInquiry}
        onQuickView={setQuickViewProduct}
      />
      <MeatsSection
        products={products}
        loading={loading}
        onSelectForInquiry={handleSelectForInquiry}
        onQuickView={setQuickViewProduct}
      />
      <FarmStorySection />
      <FulfillmentSection settings={settings} />
      <InquirySection
        settings={settings}
        selectedProduct={selectedForInquiry}
        onClearProduct={() => setSelectedForInquiry(null)}
      />

      <ProductQuickModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onReserveOrOrder={handleSelectForInquiry}
      />
    </>
  );
}
