import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { Button } from "@/components/ui/button";
import { CreatableSelect } from "@/components/ui/creatable-select";
import { Input } from "@/components/ui/input";
import { compressProductImage } from "@/lib/imageCompression";
import { saveProduct, uploadProductPhoto } from "@/services/productService";
import {
  computeMeatStatus,
  formatAgeInput,
  getLiveLivestockAge,
  parseAgeText,
  type AgeUnit,
  type ListingType,
  type Product,
  type ProductStatus,
  type ProductUnit,
} from "@/types/database";

const LIVESTOCK_CATEGORIES = ["Cattle", "Hogs", "Goats", "Poultry"] as const;
const MEAT_CATEGORIES = ["Beef", "Pork", "Goat", "Poultry"] as const;
const LIVESTOCK_UNITS = ["head", "batch"] as const;
const MEAT_UNITS = ["kg", "pack"] as const;
const AGE_UNIT_PRESETS: Array<{ value: AgeUnit; label: string }> = [
  { value: "days", label: "day(s)" },
  { value: "weeks", label: "week(s)" },
  { value: "months", label: "month(s)" },
  { value: "years", label: "year(s)" },
];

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
  const [ageUnit, setAgeUnit] = useState<AgeUnit>("months");
  const [weightKg, setWeightKg] = useState("");
  const [vaccines, setVaccines] = useState("");

  // Meat details
  const [cutType, setCutType] = useState("");
  const [packaging, setPackaging] = useState("1 kg vacuum-sealed");
  const [coldChain, setColdChain] = useState("Chilled 0–4°C");

  // Images & Gallery Stage
  const [images, setImages] = useState<string[]>([]);
  const [activeImg, setActiveImg] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Accidental-close & unsaved-changes guard
  const initialSnapshotRef = useRef<string>("");
  const shakeTimerRef = useRef<number | null>(null);
  const [outsideClicks, setOutsideClicks] = useState(0);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  function triggerShake() {
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    setIsShaking(false);
    window.requestAnimationFrame(() => {
      setIsShaking(true);
      shakeTimerRef.current = window.setTimeout(() => {
        setIsShaking(false);
      }, 290);
    });
  }

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    if (existingProduct) {
      const nextShowPrice =
        existingProduct.show_price && existingProduct.price !== null;
      const nextPriceStr =
        existingProduct.price !== null ? String(existingProduct.price) : "";
      const nextLivestockStatus =
        existingProduct.status === "reserved" || existingProduct.status === "sold"
          ? existingProduct.status
          : "available";
      const nextBreed = String(existingProduct.details.breed ?? "");
      const parsedExistingAge =
        typeof existingProduct.details.age_value === "number" &&
        existingProduct.details.age_unit
          ? {
              value: existingProduct.details.age_value,
              unit: existingProduct.details.age_unit,
            }
          : existingProduct.details.age
            ? parseAgeText(String(existingProduct.details.age))
            : null;
      const nextAge = parsedExistingAge
        ? String(parsedExistingAge.value)
        : String(existingProduct.details.age ?? "");
      const nextAgeUnit: AgeUnit = parsedExistingAge?.unit ?? "months";
      const nextWeightKg = existingProduct.details.weight_kg
        ? String(existingProduct.details.weight_kg)
        : "";
      const nextVaccines = String(existingProduct.details.vaccines ?? "");
      const nextCutType = String(existingProduct.details.cut_type ?? "");
      const nextPackaging = String(
        existingProduct.details.packaging ?? "1 kg vacuum-sealed"
      );
      const nextColdChain = String(
        existingProduct.details.cold_chain ?? "Chilled 0–4°C"
      );
      const nextImages = existingProduct.images ?? [];

      setListingType(existingProduct.listing_type);
      setCategory(existingProduct.category);
      setSku(existingProduct.sku);
      setName(existingProduct.name);
      setDescription(existingProduct.description);
      setShowPrice(nextShowPrice);
      setPriceStr(nextPriceStr);
      setUnit(existingProduct.unit);
      setStockQty(String(existingProduct.stock_qty));
      setLowStockThreshold(String(existingProduct.low_stock_threshold));
      setLivestockStatus(nextLivestockStatus);
      setIsPublished(existingProduct.is_published);
      setBreed(nextBreed);
      setAge(nextAge);
      setAgeUnit(nextAgeUnit);
      setWeightKg(nextWeightKg);
      setVaccines(nextVaccines);
      setCutType(nextCutType);
      setPackaging(nextPackaging);
      setColdChain(nextColdChain);
      setImages(nextImages);
      setActiveImg(0);

      initialSnapshotRef.current = JSON.stringify({
        listingType: existingProduct.listing_type,
        category: existingProduct.category,
        sku: existingProduct.sku,
        name: existingProduct.name,
        description: existingProduct.description,
        showPrice: nextShowPrice,
        priceStr: nextPriceStr,
        unit: existingProduct.unit,
        stockQty: String(existingProduct.stock_qty),
        lowStockThreshold: String(existingProduct.low_stock_threshold),
        livestockStatus: nextLivestockStatus,
        isPublished: existingProduct.is_published,
        breed: nextBreed,
        age: nextAge,
        ageUnit: nextAgeUnit,
        weightKg: nextWeightKg,
        vaccines: nextVaccines,
        cutType: nextCutType,
        packaging: nextPackaging,
        coldChain: nextColdChain,
        images: nextImages,
      });
    } else {
      const initialType: ListingType = "livestock";
      const initialCat = "Cattle";
      const initialSku = suggestNextSku(initialType, initialCat, allProducts);
      setListingType(initialType);
      setCategory(initialCat);
      setSku(initialSku);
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
      setAgeUnit("months");
      setWeightKg("");
      setVaccines("");
      setCutType("");
      setPackaging("1 kg vacuum-sealed");
      setColdChain("Chilled 0–4°C");
      setImages([]);
      setActiveImg(0);

      initialSnapshotRef.current = JSON.stringify({
        listingType: initialType,
        category: initialCat,
        sku: initialSku,
        name: "",
        description: "",
        showPrice: true,
        priceStr: "",
        unit: "head",
        stockQty: "1",
        lowStockThreshold: "1",
        livestockStatus: "available",
        isPublished: true,
        breed: "",
        age: "",
        ageUnit: "months",
        weightKg: "",
        vaccines: "",
        cutType: "",
        packaging: "1 kg vacuum-sealed",
        coldChain: "Chilled 0–4°C",
        images: [],
      });
    }

    setOutsideClicks(0);
    setConfirmDiscardOpen(false);
    setIsShaking(false);
    setUploadNote(null);
    setErrorMsg(null);
  }, [open, existingProduct, allProducts]);

  const isDirty = useMemo(() => {
    if (!open || !initialSnapshotRef.current) return false;
    const currentSnapshot = JSON.stringify({
      listingType,
      category,
      sku,
      name,
      description,
      showPrice,
      priceStr,
      unit,
      stockQty,
      lowStockThreshold,
      livestockStatus,
      isPublished,
      breed,
      age,
      ageUnit,
      weightKg,
      vaccines,
      cutType,
      packaging,
      coldChain,
      images,
    });
    return currentSnapshot !== initialSnapshotRef.current;
  }, [
    open,
    listingType,
    category,
    sku,
    name,
    description,
    showPrice,
    priceStr,
    unit,
    stockQty,
    lowStockThreshold,
    livestockStatus,
    isPublished,
    breed,
    age,
    ageUnit,
    weightKg,
    vaccines,
    cutType,
    packaging,
    coldChain,
    images,
  ]);

  function handleRequestClose() {
    if (!isDirty) {
      onClose();
      return;
    }
    setOutsideClicks(0);
    setConfirmDiscardOpen(true);
  }

  function handleBackdropClick() {
    if (confirmDiscardOpen) return;
    if (!isDirty) {
      onClose();
      return;
    }
    const next = outsideClicks + 1;
    if (next >= 3) {
      onClose();
      return;
    }
    setConfirmDiscardOpen(false);
    setOutsideClicks(next);
    triggerShake();
  }

  function handleBackToEditing() {
    setOutsideClicks(0);
    setConfirmDiscardOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !e.defaultPrevented) {
        if (confirmDiscardOpen) {
          setConfirmDiscardOpen(false);
        } else if (!isDirty) {
          onClose();
        } else {
          setOutsideClicks(0);
          setConfirmDiscardOpen(true);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isDirty, confirmDiscardOpen, onClose]);

  const categoryOptions = useMemo(() => {
    const defaults: readonly string[] =
      listingType === "livestock" ? LIVESTOCK_CATEGORIES : MEAT_CATEGORIES;
    const fromExisting = allProducts
      .filter((p) => p.listing_type === listingType)
      .map((p) => p.category);
    return Array.from(new Set([...defaults, ...fromExisting]));
  }, [listingType, allProducts]);

  const unitOptions = useMemo(() => {
    const defaults: readonly string[] =
      listingType === "livestock" ? LIVESTOCK_UNITS : MEAT_UNITS;
    const fromExisting = allProducts
      .filter((p) => p.listing_type === listingType)
      .map((p) => String(p.unit));
    return Array.from(new Set([...defaults, ...fromExisting]));
  }, [listingType, allProducts]);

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

  async function processFiles(files: File[]) {
    const imageFiles = files.filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;

    setUploadingPhoto(true);
    setErrorMsg(null);
    setUploadNote(null);

    try {
      const uploadedUrls: string[] = [];
      let totalOriginal = 0;
      let totalCompressed = 0;

      for (const rawFile of imageFiles) {
        totalOriginal += rawFile.size;
        const compressed = await compressProductImage(rawFile);
        totalCompressed += compressed.size;
        const url = await uploadProductPhoto(compressed, sku || "draft");
        uploadedUrls.push(url);
      }

      setImages((prev) => {
        const next = [...prev, ...uploadedUrls];
        setActiveImg(next.length - uploadedUrls.length);
        return next;
      });
      setUploadNote(
        `Optimized ${imageFiles.length} photo${
          imageFiles.length > 1 ? "s" : ""
        } (${formatKB(totalOriginal)} → ${formatKB(totalCompressed)})`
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

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    void processFiles(files);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    void processFiles(files);
  }

  function handleRemoveCurrentPhoto() {
    setImages((prev) => {
      const next = prev.filter((_, idx) => idx !== activeImg);
      setActiveImg((curr) => Math.max(0, Math.min(curr, next.length - 1)));
      return next;
    });
  }

  function handleMakeCover() {
    if (activeImg <= 0 || activeImg >= images.length) return;
    setImages((prev) => {
      const chosen = prev[activeImg];
      const rest = prev.filter((_, idx) => idx !== activeImg);
      return [chosen, ...rest];
    });
    setActiveImg(0);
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
    if (
      showPrice &&
      (parsedPrice === null || !Number.isFinite(parsedPrice) || parsedPrice < 0)
    ) {
      setErrorMsg("Enter a valid PHP price, or switch to 'Ask for Price'.");
      return;
    }

    const parsedQty = Math.max(0, Number(stockQty) || 0);
    const parsedThreshold = Math.max(0, Number(lowStockThreshold) || 0);

    const parsedAgeNum = Number(age.trim());
    const hasNumericAge = age.trim() !== "" && Number.isFinite(parsedAgeNum) && parsedAgeNum >= 0;
    const prevAgeParsed =
      existingProduct?.details.age_value !== undefined && existingProduct.details.age_unit
        ? {
            value: existingProduct.details.age_value,
            unit: existingProduct.details.age_unit,
          }
        : existingProduct?.details.age
          ? parseAgeText(String(existingProduct.details.age))
          : null;
    const ageUnchanged =
      Boolean(existingProduct) &&
      hasNumericAge &&
      prevAgeParsed !== null &&
      prevAgeParsed.value === parsedAgeNum &&
      prevAgeParsed.unit === ageUnit;

    const ageRecordedAt = ageUnchanged
      ? (typeof existingProduct?.details.age_recorded_at === "string" &&
          existingProduct.details.age_recorded_at) ||
        existingProduct?.created_at ||
        new Date().toISOString()
      : new Date().toISOString();

    const details =
      listingType === "livestock"
        ? {
            ...(breed.trim() ? { breed: breed.trim() } : {}),
            ...(hasNumericAge
              ? {
                  age: formatAgeInput(parsedAgeNum, ageUnit),
                  age_value: parsedAgeNum,
                  age_unit: ageUnit,
                  age_recorded_at: ageRecordedAt,
                }
              : age.trim()
                ? { age: age.trim(), age_recorded_at: ageRecordedAt }
                : {}),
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

  const previewMeatStatus = computeMeatStatus(
    Math.max(0, Number(stockQty) || 0),
    Math.max(0, Number(lowStockThreshold) || 0)
  );
  const liveStatus: ProductStatus =
    listingType === "meat" ? previewMeatStatus : livestockStatus;

  const hasImages = images.length > 0;
  const currentImage = hasImages ? images[activeImg] ?? images[0] : null;

  const showOutsideBanner = outsideClicks > 0 && !confirmDiscardOpen;
  const clicksRemaining = Math.max(0, 3 - outsideClicks);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-0 backdrop-blur-[2px] lg:items-center lg:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
      onClick={handleBackdropClick}
    >
      <div
        className={`relative flex h-[95vh] w-full max-w-6xl flex-col overflow-y-auto rounded-t-2xl border border-stone-border bg-card shadow-2xl lg:h-[88vh] lg:max-h-[820px] lg:flex-row lg:overflow-hidden lg:rounded-xl ${
          isShaking ? "animate-modal-shake" : ""
        }`}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={() => {
          if (outsideClicks > 0) setOutsideClicks(0);
        }}
      >
        {/* 3-Click Outside Shake Banner */}
        {showOutsideBanner && (
          <div
            role="status"
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[#EDCCA9] bg-[#FDF0E6] px-3.5 py-2.5 text-xs text-[#6F3310] shadow-lg"
          >
            <span className="font-medium">
              {`${isDirty ? "Unsaved changes — c" : "C"}lick outside ${clicksRemaining} more ${
                clicksRemaining === 1 ? "time" : "times"
              } to close`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBackToEditing}
                className="rounded-md bg-forest px-2.5 py-1 text-xs font-medium text-cream transition-colors hover:bg-forest/90 cursor-pointer"
              >
                Continue Editing
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[#D8B08A] bg-card px-2.5 py-1 text-xs font-medium text-[#8C3F14] transition-colors hover:bg-cream cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        )}
        {/* Hidden File Picker */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* =================================================================
            LEFT PANE: Live Marketplace Photo Stage (Matches Buyer Modal)
           ================================================================= */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative flex aspect-[4/3] w-full shrink-0 flex-col justify-between overflow-hidden bg-[#181B18] sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:flex-1 ${
            isDragging ? "ring-2 ring-inset ring-cream/70" : ""
          }`}
        >
          {/* Ambient Blurred Photo Backdrop */}
          {currentImage && (
            <img
              src={currentImage}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
            />
          )}

          {/* Top Bar Inside Photo Stage (Close + Add Photo Controls) */}
          <div className="relative z-20 flex items-center justify-between gap-2 p-3.5 sm:p-4">
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Close form"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink/70 text-cream backdrop-blur-sm transition-colors hover:bg-ink cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              {images.length > 1 && (
                <span className="rounded-full bg-ink/65 px-2.5 py-1 font-mono text-xs text-cream backdrop-blur-sm">
                  {activeImg + 1} / {images.length}
                </span>
              )}

              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cream/95 px-3.5 text-xs font-medium text-ink shadow-sm transition-colors hover:bg-cream disabled:opacity-60 cursor-pointer"
              >
                <ImagePlus className="h-3.5 w-3.5 text-forest" />
                {uploadingPhoto ? "Compressing..." : "Add Photos"}
              </button>
            </div>
          </div>

          {/* Center Main Image Preview or Upload Dropzone */}
          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 py-2 sm:px-12">
            {currentImage ? (
              <>
                <img
                  src={currentImage}
                  alt={name || sku || "Product preview"}
                  className="max-h-full max-w-full rounded-sm object-contain shadow-lg"
                />

                {/* Quick Photo Actions Overlay (Cover / Delete) */}
                <div className="absolute bottom-3 right-4 flex items-center gap-1.5">
                  {activeImg === 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-cream backdrop-blur-sm">
                      <Star className="h-3 w-3 fill-current text-[#F2DFBA]" />
                      Cover Photo
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleMakeCover}
                      className="inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-xs font-medium text-cream backdrop-blur-sm transition-colors hover:bg-ink cursor-pointer"
                    >
                      <Star className="h-3 w-3" />
                      Set as Cover
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRemoveCurrentPhoto}
                    aria-label="Remove current photo"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink/75 text-cream backdrop-blur-sm transition-colors hover:bg-[#A8531B] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/5 px-10 py-12 text-center transition-colors hover:border-cream/45 hover:bg-white/10 cursor-pointer"
              >
                <ImagePlus className="h-7 w-7 text-cream/75" />
                <span className="mt-3 font-serif text-lg text-cream/95">
                  {uploadingPhoto
                    ? "Optimizing photo..."
                    : "Click or drop photos here"}
                </span>
              </button>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImg(
                      (prev) => (prev - 1 + images.length) % images.length
                    )
                  }
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink/65 text-cream backdrop-blur-sm transition-colors hover:bg-ink cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImg((prev) => (prev + 1) % images.length)
                  }
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink/65 text-cream backdrop-blur-sm transition-colors hover:bg-ink cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Thumbnail Strip + Compression Toast */}
          <div className="relative z-20 flex min-h-12 flex-col items-center justify-center gap-1.5 px-4 pb-3 pt-1">
            {uploadNote && (
              <span className="rounded-full bg-forest/90 px-3 py-0.5 font-mono text-[11px] text-cream shadow-xs">
                {uploadNote}
              </span>
            )}

            {images.length > 0 && (
              <div className="flex max-w-full items-center gap-2 overflow-x-auto rounded-lg bg-ink/55 p-1.5 backdrop-blur-sm">
                {images.map((src, idx) => (
                  <button
                    key={`${src.slice(0, 28)}-${idx}`}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    aria-label={`Preview photo ${idx + 1}`}
                    className={`relative h-11 w-12 shrink-0 overflow-hidden rounded transition-opacity cursor-pointer ${
                      activeImg === idx
                        ? "ring-2 ring-cream opacity-100"
                        : "opacity-55 hover:opacity-90"
                    }`}
                  >
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute inset-x-0 bottom-0 bg-ink/75 py-0.5 text-center font-mono text-[8px] uppercase text-cream">
                        Cover
                      </span>
                    )}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Add more photos"
                  title="Add more photos"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-dashed border-white/30 text-cream/80 transition-colors hover:border-cream hover:text-cream cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* =================================================================
            RIGHT PANE: Marketplace Listing Editor Sidebar
           ================================================================= */}
        <form
          onSubmit={handleSubmit}
          className="flex w-full flex-col bg-card lg:h-full lg:w-[440px] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-stone-border xl:w-[460px]"
        >
          {/* Sticky Sidebar Header */}
          <div className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-stone-hairline bg-card/95 px-5 py-3.5 backdrop-blur-xs sm:px-6">
            <div>
              <p className="font-mono text-[11px] text-ink-subtle">
                {sku || "NEW"} · {category}
              </p>
              <h2
                id="product-form-title"
                className="font-serif text-xl font-medium text-ink"
              >
                {existingProduct
                  ? `Edit ${existingProduct.sku}`
                  : "Add New Product"}
              </h2>
            </div>

            <StatusBadge status={liveStatus} listingType={listingType} />
          </div>

          {/* Scrollable Form Fields */}
          <div className="flex-1 space-y-4 p-5 sm:p-6">
            {/* 1. Product Type + Category & SKU */}
            <div className="space-y-3.5">
              <div>
                <span className="block font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                  Product Type
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleTypeSwitch("livestock")}
                    className={`rounded-md border py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm ${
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
                    className={`rounded-md border py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm ${
                      listingType === "meat"
                        ? "border-terracotta bg-terracotta text-cream"
                        : "border-stone-border bg-card text-ink-muted hover:text-ink"
                    }`}
                  >
                    Farm Meat / Cut
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="prod-category"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Category
                  </label>
                  <CreatableSelect
                    id="prod-category"
                    value={category}
                    options={categoryOptions}
                    onChange={handleCategoryChange}
                    addLabel="Add category..."
                    addPlaceholder="e.g. Sheep, Duck"
                    normalizeNewOption={(raw) => {
                      const clean = raw.trim();
                      if (!clean) return "";
                      return clean.charAt(0).toUpperCase() + clean.slice(1);
                    }}
                  />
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
            </div>

            {/* 2. Pricing & Selling Unit */}
            <div className="space-y-3 rounded-lg border border-stone-hairline bg-cream/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-ink">Pricing Mode</p>
                  <p className="text-[11px] text-ink-muted">
                    {showPrice
                      ? "Exact PHP price shown"
                      : "Displays 'Ask for Price'"}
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

              <div
                className={`grid gap-3 ${
                  showPrice ? "grid-cols-2" : "grid-cols-1"
                }`}
              >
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
                  <CreatableSelect
                    id="prod-unit"
                    value={unit}
                    options={unitOptions}
                    onChange={(nextUnit) => setUnit(nextUnit)}
                    addLabel="Add unit..."
                    addPlaceholder="e.g. tray, piece, box"
                    formatOption={(u) => `per ${u}`}
                    normalizeNewOption={(raw) =>
                      raw
                        .trim()
                        .replace(/^per\s+/i, "")
                        .replace(/^\/\s*/, "")
                        .toLowerCase()
                    }
                  />
                </div>
              </div>
            </div>

            {/* 3. Details Section (Matches Marketplace Details Hierarchy) */}
            <div className="space-y-3.5 border-t border-stone-hairline pt-4">
              <h3 className="font-serif text-base font-semibold text-ink">
                Details &amp; Stock
              </h3>

              {listingType === "livestock" ? (
                <div className="grid grid-cols-12 gap-2.5">
                  <div className="col-span-8">
                    <span className="block text-xs font-medium text-ink-muted">
                      Availability
                    </span>
                    <div className="mt-1 grid grid-cols-3 gap-1.5">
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

                  <div className="col-span-4">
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
              )}

              {listingType === "livestock" ? (
                <div className="grid grid-cols-2 gap-3">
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
                      placeholder="Brahman Cross"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="spec-age"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Age <span className="font-normal text-ink-subtle">(auto +1 wk/wk)</span>
                    </label>
                    <div className="mt-1 flex gap-1.5">
                      <Input
                        id="spec-age"
                        type="number"
                        min="0"
                        step="any"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="14"
                        className="w-20 shrink-0 font-mono"
                      />
                      <select
                        aria-label="Age unit preset"
                        value={ageUnit}
                        onChange={(e) => setAgeUnit(e.target.value as AgeUnit)}
                        className="h-9 min-w-0 flex-1 rounded-md border border-stone-border bg-card px-2 text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 cursor-pointer"
                      >
                        {AGE_UNIT_PRESETS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {existingProduct &&
                      getLiveLivestockAge(existingProduct) && (
                        <p className="mt-1 font-mono text-[10px] text-forest">
                          Live age: {getLiveLivestockAge(existingProduct)}
                        </p>
                      )}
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
                      placeholder="280"
                      className="mt-1 font-mono"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="spec-vaccines"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Vaccines / Health
                    </label>
                    <Input
                      id="spec-vaccines"
                      value={vaccines}
                      onChange={(e) => setVaccines(e.target.value)}
                      placeholder="Hemosep & Dewormed"
                      className="mt-1"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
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
                      placeholder="Ribeye Steak"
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

              <div>
                <label
                  htmlFor="prod-desc"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Description
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short notes on raising, cut trim, or temperament"
                  className="mt-1 w-full rounded-md border border-stone-border bg-card px-3 py-2 text-base text-ink placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 md:text-sm"
                />
              </div>
            </div>

            {/* 4. Website Visibility */}
            <label className="flex items-center justify-between gap-3 rounded-lg border border-stone-hairline bg-sand/40 px-3.5 py-2.5 cursor-pointer">
              <div>
                <span className="block text-xs font-semibold text-ink">
                  Visible on Public Website
                </span>
                <span className="text-[11px] text-ink-muted">
                  Uncheck to hide without deleting history.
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
          </div>

          {/* Sticky Sidebar Save Footer */}
          <div className="sticky bottom-0 z-20 flex items-center gap-2.5 border-t border-stone-hairline bg-card/95 px-5 py-3.5 backdrop-blur-xs sm:px-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleRequestClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || uploadingPhoto}
              variant={listingType === "meat" ? "terracotta" : "default"}
              className="flex-1"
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

      {/* Centered Blurred Confirmation Popup */}
      {confirmDiscardOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="discard-confirm-title"
          onClick={(e) => {
            e.stopPropagation();
            handleBackToEditing();
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-stone-border bg-card p-6 shadow-2xl space-y-4"
          >
            <div>
              <h3
                id="discard-confirm-title"
                className="font-serif text-xl font-medium text-ink"
              >
                {isDirty ? "Discard unsaved changes?" : "Close product editor?"}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {isDirty
                  ? "You have unsaved product information or photos. Would you like to continue editing or discard them?"
                  : "Would you like to continue editing this listing or close the editor?"}
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="border-[#D8B08A] text-[#A8531B] hover:bg-[#FDF0E6] hover:text-[#8C3F14]"
              >
                Discard
              </Button>
              <Button type="button" onClick={handleBackToEditing}>
                Continue Editing
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
