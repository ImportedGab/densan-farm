import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Trash2, X } from "lucide-react";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { compressProductImage } from "@/lib/imageCompression";
import { saveProduct, uploadProductPhoto } from "@/services/productService";
import {
  computeMeatStatus,
  type ListingType,
  type Product,
  type ProductStatus,
  type ProductUnit,
} from "@/types/database";

const LIVESTOCK_CATEGORIES = ["Cattle", "Hogs", "Goats", "Poultry"] as const;
const MEAT_CATEGORIES = ["Beef", "Pork", "Goat", "Poultry"] as const;

interface ProductFormModalProps {
  open: boolean;
  existingProduct: Product | null;
  allProducts: Product[];
  onClose: () => void;
  onSaved: (product: Product) => void;
}

function suggestNextSku(
  listingType: ListingType,
  category: string,
  allProducts: Product[]
): string {
  const prefix =
    listingType === "meat"
      ? "DF-M"
      : `DF-${(category[0] || "L").toUpperCase()}`;

  const existingNums = allProducts
    .filter((p) => p.sku.toUpperCase().startsWith(prefix))
    .map((p) => {
      const numPart = p.sku.slice(prefix.length);
      const parsed = Number.parseInt(numPart, 10);
      return Number.isFinite(parsed) ? parsed : 0;
    });

  const nextNum = (existingNums.length > 0 ? Math.max(...existingNums) : 0) + 1;
  return `${prefix}${String(nextNum).padStart(2, "0")}`;
}

function formatKB(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ProductFormModal({
  open,
  existingProduct,
  allProducts,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [listingType, setListingType] = useState<ListingType>("livestock");
  const [category, setCategory] = useState("Cattle");
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [showPrice, setShowPrice] = useState(true);
  const [priceStr, setPriceStr] = useState("");
  const [unit, setUnit] = useState<ProductUnit>("head");
  const [stockQty, setStockQty] = useState("1");
  const [lowStockThreshold, setLowStockThreshold] = useState("1");
  const [livestockStatus, setLivestockStatus] =
    useState<Extract<ProductStatus, "available" | "reserved" | "sold">>("available");
  const [isPublished, setIsPublished] = useState(true);

  // Livestock details
  const [breed, setBreed] = useState("");
  const [age, setAge] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [vaccines, setVaccines] = useState("");

  // Meat details
  const [cutType, setCutType] = useState("");
  const [packaging, setPackaging] = useState("1 kg vacuum-sealed");
  const [coldChain, setColdChain] = useState("Chilled 0–4°C");

  // Images
  const [images, setImages] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    if (existingProduct) {
      setListingType(existingProduct.listing_type);
      setCategory(existingProduct.category);
      setSku(existingProduct.sku);
      setName(existingProduct.name);
      setDescription(existingProduct.description);
      setShowPrice(existingProduct.show_price && existingProduct.price !== null);
      setPriceStr(
        existingProduct.price !== null ? String(existingProduct.price) : ""
      );
      setUnit(existingProduct.unit);
      setStockQty(String(existingProduct.stock_qty));
      setLowStockThreshold(String(existingProduct.low_stock_threshold));
      setLivestockStatus(
        existingProduct.status === "reserved" || existingProduct.status === "sold"
          ? existingProduct.status
          : "available"
      );
      setIsPublished(existingProduct.is_published);

      setBreed(String(existingProduct.details.breed ?? ""));
      setAge(String(existingProduct.details.age ?? ""));
      setWeightKg(
        existingProduct.details.weight_kg
          ? String(existingProduct.details.weight_kg)
          : ""
      );
      setVaccines(String(existingProduct.details.vaccines ?? ""));

      setCutType(String(existingProduct.details.cut_type ?? ""));
      setPackaging(
        String(existingProduct.details.packaging ?? "1 kg vacuum-sealed")
      );
      setColdChain(String(existingProduct.details.cold_chain ?? "Chilled 0–4°C"));
      setImages(existingProduct.images ?? []);
    } else {
      const initialType: ListingType = "livestock";
      const initialCat = "Cattle";
      setListingType(initialType);
      setCategory(initialCat);
      setSku(suggestNextSku(initialType, initialCat, allProducts));
      setName("");
      setDescription("");
      setShowPrice(true);
      setPriceStr("");
      setUnit("head");
      setStockQty("1");
      setLowStockThreshold("1");
      setLivestockStatus("available");
      setIsPublished(true);
      setBreed("");
      setAge("");
      setWeightKg("");
      setVaccines("");
      setCutType("");
      setPackaging("1 kg vacuum-sealed");
      setColdChain("Chilled 0–4°C");
      setImages([]);
    }

    setUploadNote(null);
    setErrorMsg(null);
  }, [open, existingProduct, allProducts]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function handleTypeSwitch(nextType: ListingType) {
    setListingType(nextType);
    const nextCat = nextType === "livestock" ? "Cattle" : "Beef";
    setCategory(nextCat);
    setUnit(nextType === "livestock" ? "head" : "kg");
    setLowStockThreshold(nextType === "livestock" ? "1" : "5");
    if (!existingProduct) {
      setSku(suggestNextSku(nextType, nextCat, allProducts));
    }
  }

  function handleCategoryChange(nextCat: string) {
    setCategory(nextCat);
    if (!existingProduct) {
      setSku(suggestNextSku(listingType, nextCat, allProducts));
    }
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setUploadingPhoto(true);
    setErrorMsg(null);
    setUploadNote(null);

    try {
      const uploadedUrls: string[] = [];
      let totalOriginal = 0;
      let totalCompressed = 0;

      for (const rawFile of files) {
        totalOriginal += rawFile.size;
        const compressed = await compressProductImage(rawFile);
        totalCompressed += compressed.size;
        const url = await uploadProductPhoto(compressed, sku || "draft");
        uploadedUrls.push(url);
      }

      setImages((prev) => [...prev, ...uploadedUrls]);
      setUploadNote(
        `Optimized ${files.length} photo${files.length > 1 ? "s" : ""} (${formatKB(totalOriginal)} → ${formatKB(totalCompressed)})`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to upload photo."
      );
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanSku = sku.trim().toUpperCase();
    const cleanName = name.trim();
    if (!cleanSku || !cleanName) {
      setErrorMsg("SKU and product name are required.");
      return;
    }

    const parsedPrice =
      showPrice && priceStr.trim() !== "" ? Number(priceStr) : null;
    if (showPrice && (parsedPrice === null || !Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      setErrorMsg("Enter a valid PHP price, or turn on 'Ask for Price'.");
      return;
    }

    const parsedQty = Math.max(0, Number(stockQty) || 0);
    const parsedThreshold = Math.max(0, Number(lowStockThreshold) || 0);

    const details =
      listingType === "livestock"
        ? {
            ...(breed.trim() ? { breed: breed.trim() } : {}),
            ...(age.trim() ? { age: age.trim() } : {}),
            ...(weightKg.trim() && Number(weightKg) > 0
              ? { weight_kg: Number(weightKg) }
              : {}),
            ...(vaccines.trim() ? { vaccines: vaccines.trim() } : {}),
          }
        : {
            ...(cutType.trim() ? { cut_type: cutType.trim() } : {}),
            ...(packaging.trim() ? { packaging: packaging.trim() } : {}),
            ...(coldChain.trim() ? { cold_chain: coldChain.trim() } : {}),
          };

    const computedStatus: ProductStatus =
      listingType === "meat"
        ? computeMeatStatus(parsedQty, parsedThreshold)
        : livestockStatus;

    setSaving(true);
    try {
      const saved = await saveProduct(
        {
          sku: cleanSku,
          listing_type: listingType,
          category,
          name: cleanName,
          description: description.trim(),
          price: showPrice ? parsedPrice : null,
          show_price: showPrice,
          unit,
          stock_qty: parsedQty,
          low_stock_threshold: parsedThreshold,
          status: computedStatus,
          is_published: isPublished,
          details,
          images,
        },
        existingProduct?.id
      );
      onSaved(saved);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  const categoryOptions =
    listingType === "livestock" ? LIVESTOCK_CATEGORIES : MEAT_CATEGORIES;
  const previewMeatStatus = computeMeatStatus(
    Math.max(0, Number(stockQty) || 0),
    Math.max(0, Number(lowStockThreshold) || 0)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-stone-border bg-card shadow-xl sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-hairline bg-card px-5 py-3.5 sm:px-6">
          <h2
            id="product-form-title"
            className="font-serif text-xl font-medium text-ink"
          >
            {existingProduct ? `Edit ${existingProduct.sku}` : "Add New Product"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-sand/70 hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          {/* Listing Type */}
          <div>
            <span className="block font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
              Product Type
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTypeSwitch("livestock")}
                className={`rounded-md border py-2 text-sm font-medium transition-colors cursor-pointer ${
                  listingType === "livestock"
                    ? "border-forest bg-forest text-cream"
                    : "border-stone-border bg-card text-ink-muted hover:text-ink"
                }`}
              >
                Live Animal
              </button>
              <button
                type="button"
                onClick={() => handleTypeSwitch("meat")}
                className={`rounded-md border py-2 text-sm font-medium transition-colors cursor-pointer ${
                  listingType === "meat"
                    ? "border-terracotta bg-terracotta text-cream"
                    : "border-stone-border bg-card text-ink-muted hover:text-ink"
                }`}
              >
                Farm Meat / Cut
              </button>
            </div>
          </div>

          {/* Category + SKU */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prod-category"
                className="block text-xs font-medium text-ink-muted"
              >
                Category
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-md border border-stone-border bg-card px-3 py-2 text-base md:text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prod-sku"
                className="block text-xs font-medium text-ink-muted"
              >
                SKU / Batch ID
              </label>
              <Input
                id="prod-sku"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="DF-C01"
                className="mt-1 font-mono uppercase"
              />
            </div>
          </div>

          {/* Name & Description */}
          <div>
            <label
              htmlFor="prod-name"
              className="block text-xs font-medium text-ink-muted"
            >
              Product Name
            </label>
            <Input
              id="prod-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                listingType === "livestock"
                  ? "e.g. Brahman Cross Heifer"
                  : "e.g. Grass-Fed Beef Ribeye"
              }
              className="mt-1"
            />
          </div>

          <div>
            <label
              htmlFor="prod-desc"
              className="block text-xs font-medium text-ink-muted"
            >
              Description
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short notes on raising, cut trim, or temperament"
              className="mt-1 w-full rounded-md border border-stone-border bg-card px-3 py-2 text-base md:text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            />
          </div>

          {/* Pricing + Ask for Price Toggle */}
          <div className="rounded-lg border border-stone-hairline bg-cream/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink">Pricing Mode</p>
                <p className="text-xs text-ink-muted">
                  {showPrice
                    ? "Exact PHP price shown on card"
                    : "Shows 'Ask for Price' & 'Inquire for Price'"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrice((prev) => !prev)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  showPrice
                    ? "bg-forest text-cream"
                    : "bg-terracotta text-cream"
                }`}
              >
                {showPrice ? "Showing Price" : "Ask for Price"}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {showPrice && (
                <div>
                  <label
                    htmlFor="prod-price"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Price (PHP ₱)
                  </label>
                  <Input
                    id="prod-price"
                    type="number"
                    min="0"
                    step="any"
                    required={showPrice}
                    value={priceStr}
                    onChange={(e) => setPriceStr(e.target.value)}
                    placeholder={listingType === "livestock" ? "62000" : "540"}
                    className="mt-1 font-mono"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="prod-unit"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Selling Unit
                </label>
                <select
                  id="prod-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as ProductUnit)}
                  className="mt-1 flex h-10 w-full rounded-md border border-stone-border bg-card px-3 py-2 text-base md:text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
                >
                  {listingType === "livestock" ? (
                    <>
                      <option value="head">per head</option>
                      <option value="batch">per batch</option>
                    </>
                  ) : (
                    <>
                      <option value="kg">per kg</option>
                      <option value="pack">per pack</option>
                    </>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* Inventory / Stock Status */}
          {listingType === "livestock" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <span className="block text-xs font-medium text-ink-muted">
                  Availability Status
                </span>
                <div className="mt-1 grid grid-cols-3 gap-2">
                  {(["available", "reserved", "sold"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLivestockStatus(st)}
                      className={`h-10 rounded-md border text-xs font-medium capitalize transition-colors cursor-pointer ${
                        livestockStatus === st
                          ? "border-forest bg-sand text-forest"
                          : "border-stone-border bg-card text-ink-muted hover:text-ink"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="prod-head-qty"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Count ({unit})
                </label>
                <Input
                  id="prod-head-qty"
                  type="number"
                  min="0"
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="mt-1 font-mono"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-stone-hairline bg-cream/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-ink">
                  Meat Stock Level
                </span>
                <StatusBadge status={previewMeatStatus} listingType="meat" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="prod-meat-qty"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Current Stock ({unit})
                  </label>
                  <Input
                    id="prod-meat-qty"
                    type="number"
                    min="0"
                    step="any"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="mt-1 font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prod-low-threshold"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Low-Stock Alert ({unit})
                  </label>
                  <Input
                    id="prod-low-threshold"
                    type="number"
                    min="0"
                    step="any"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="mt-1 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Type-Specific Specifications */}
          <div className="space-y-3 border-t border-stone-hairline pt-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
              {listingType === "livestock"
                ? "Animal Specifications"
                : "Butcher & Cold-Chain Details"}
            </p>

            {listingType === "livestock" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="spec-breed"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Breed
                  </label>
                  <Input
                    id="spec-breed"
                    value={breed}
                    onChange={(e) => setBreed(e.target.value)}
                    placeholder="e.g. Brahman Cross"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="spec-age"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Age
                  </label>
                  <Input
                    id="spec-age"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 14 mos"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="spec-weight"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Est. Weight (kg)
                  </label>
                  <Input
                    id="spec-weight"
                    type="number"
                    min="0"
                    step="any"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="e.g. 280"
                    className="mt-1 font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor="spec-vaccines"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Vaccination / Health
                  </label>
                  <Input
                    id="spec-vaccines"
                    value={vaccines}
                    onChange={(e) => setVaccines(e.target.value)}
                    placeholder="e.g. Hemosep & Dewormed"
                    className="mt-1"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="spec-cut"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Cut Type
                  </label>
                  <Input
                    id="spec-cut"
                    value={cutType}
                    onChange={(e) => setCutType(e.target.value)}
                    placeholder="e.g. Ribeye Steak"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="spec-pack"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Packaging
                  </label>
                  <Input
                    id="spec-pack"
                    value={packaging}
                    onChange={(e) => setPackaging(e.target.value)}
                    placeholder="1 kg vacuum-sealed"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="spec-cold"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Cold Chain
                  </label>
                  <Input
                    id="spec-cold"
                    value={coldChain}
                    onChange={(e) => setColdChain(e.target.value)}
                    placeholder="Chilled 0–4°C"
                    className="mt-1"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Photo Upload (Client-Side Compressed) */}
          <div className="space-y-3 border-t border-stone-hairline pt-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                  Product Photos
                </p>
                <p className="text-xs text-ink-muted">
                  Auto-compressed on your phone/browser before upload.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => void handleFileSelect(e)}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus className="h-4 w-4" />
                {uploadingPhoto ? "Compressing..." : "Add Photo"}
              </Button>
            </div>

            {uploadNote && (
              <p className="font-mono text-xs text-forest">{uploadNote}</p>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {images.map((src, idx) => (
                  <div
                    key={`${src.slice(0, 32)}-${idx}`}
                    className="group relative aspect-[4/3] overflow-hidden rounded-md border border-stone-border bg-sand/40"
                  >
                    <img
                      src={src}
                      alt={`Upload ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 rounded bg-ink/75 px-1.5 py-0.5 font-mono text-[9px] uppercase text-cream">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove photo"
                      className="absolute top-1 right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-cream/95 text-ink shadow-xs hover:bg-cream cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Website Visibility */}
          <label className="flex items-center justify-between gap-3 rounded-lg border border-stone-hairline bg-sand/40 px-4 py-3 cursor-pointer">
            <div>
              <span className="block text-sm font-medium text-ink">
                Visible on Public Website
              </span>
              <span className="text-xs text-ink-muted">
                Uncheck to hide this item without deleting its history.
              </span>
            </div>
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-forest cursor-pointer"
            />
          </label>

          {errorMsg && (
            <p className="text-xs font-medium text-[#A8531B]" role="alert">
              {errorMsg}
            </p>
          )}

          {/* Submit Footer */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-stone-hairline pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || uploadingPhoto}
              variant={listingType === "meat" ? "terracotta" : "default"}
            >
              {saving
                ? "Saving..."
                : existingProduct
                ? "Save Changes"
                : "Add Product"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
