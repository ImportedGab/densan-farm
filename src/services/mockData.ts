import type {
  FarmSettings,
  Inquiry,
  Product,
  StaffSession,
  StockLog,
} from "../types/database";

const KEYS = {
  products: "densan_mock_products_v1",
  inquiries: "densan_mock_inquiries_v1",
  stockLogs: "densan_mock_stock_logs_v1",
  settings: "densan_mock_settings_v5",
  session: "densan_mock_session_v1",
} as const;

const memoryStore = new Map<string, string>();

function getStorage(): Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  return {
    getItem: (key: string) => memoryStore.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memoryStore.set(key, value);
    },
    removeItem: (key: string) => {
      memoryStore.delete(key);
    },
  };
}

const nowIso = () => new Date().toISOString();

export const SEED_SETTINGS: FarmSettings = {
  id: 1,
  phone: "09622447671",
  viber: "09622447671",
  messenger_url: "https://www.facebook.com/profile.php?id=61593779994123",
  email: "densanlivestockfarm@yahoo.com",
  pickup_hours: "Monday – Sunday, 7:00 AM – 5:00 PM",
  delivery_areas: "Town Proper & nearby barangays (chilled meat delivery via insulated cooler)",
  google_maps_url: "https://maps.app.goo.gl/D7pVZM43iPLyjH8y5",
  updated_by: null,
  updated_at: "2026-12-15T00:00:00.000Z",
};

export const SEED_PRODUCTS: Product[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    sku: "DF-C01",
    listing_type: "livestock",
    category: "Cattle",
    name: "Brahman Cross Heifer",
    description:
      "Pasture-raised with calm temperament. Raised on rotational grazing with clean water and documented health care.",
    price: 62000,
    show_price: true,
    unit: "head",
    stock_qty: 1,
    low_stock_threshold: 1,
    status: "available",
    is_published: true,
    details: {
      breed: "Brahman Cross",
      age: "14 mos",
      weight_kg: 280,
      vaccines: "Hemosep & Dewormed (Up to date)",
    },
    images: [],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    sku: "DF-C02",
    listing_type: "livestock",
    category: "Cattle",
    name: "Native Pasture Steer",
    description:
      "Healthy grass-finished steer ready for farm inspection. Contact us directly for current live-weight pricing.",
    price: null,
    show_price: false,
    unit: "head",
    stock_qty: 1,
    low_stock_threshold: 1,
    status: "available",
    is_published: true,
    details: {
      breed: "Philippine Native Cross",
      age: "18 mos",
      weight_kg: 310,
      vaccines: "Dewormed & FMD Vaccinated",
    },
    images: [],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    sku: "DF-H01",
    listing_type: "livestock",
    category: "Hogs",
    name: "Large White Grower Batch",
    description: "Healthy 4-month grower hogs raised in clean, well-ventilated pens.",
    price: 14500,
    show_price: true,
    unit: "batch",
    stock_qty: 4,
    low_stock_threshold: 2,
    status: "available",
    is_published: true,
    details: {
      breed: "Large White",
      age: "4 mos",
      weight_kg: 65,
      vaccines: "Hog Cholera & Dewormed",
    },
    images: [],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    sku: "DF-G01",
    listing_type: "livestock",
    category: "Goats",
    name: "Boer Cross Buck",
    description: "Sturdy breeding buck with good conformation and clean forage diet.",
    price: 11000,
    show_price: true,
    unit: "head",
    stock_qty: 1,
    low_stock_threshold: 1,
    status: "reserved",
    is_published: true,
    details: {
      breed: "Boer Cross",
      age: "11 mos",
      weight_kg: 42,
      vaccines: "Dewormed",
    },
    images: [],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111201",
    sku: "DF-M01",
    listing_type: "meat",
    category: "Beef",
    name: "Grass-Fed Beef Ribeye",
    description:
      "Hand-trimmed 1-inch steaks, individually vacuum-sealed and kept chilled at 0–4°C.",
    price: 540,
    show_price: true,
    unit: "kg",
    stock_qty: 3,
    low_stock_threshold: 5,
    status: "low_stock",
    is_published: true,
    details: {
      cut_type: "Ribeye Steak",
      packaging: "1 kg vacuum-sealed",
      cold_chain: "Chilled 0–4°C",
    },
    images: [],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111202",
    sku: "DF-M02",
    listing_type: "meat",
    category: "Pork",
    name: "Fresh Pork Belly (Liempo)",
    description:
      "Cleanly trimmed pork belly slabs, portioned in 1 kg vacuum packs for grilling or roasting.",
    price: 360,
    show_price: true,
    unit: "kg",
    stock_qty: 18,
    low_stock_threshold: 5,
    status: "available",
    is_published: true,
    details: {
      cut_type: "Pork Belly",
      packaging: "1 kg vacuum-sealed",
      cold_chain: "Chilled 0–4°C",
    },
    images: [],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111203",
    sku: "DF-M03",
    listing_type: "meat",
    category: "Goat",
    name: "Caldereta Goat Cuts",
    description: "Bone-in cubed goat cuts packed fresh and ready for stewing.",
    price: 480,
    show_price: true,
    unit: "kg",
    stock_qty: 6,
    low_stock_threshold: 4,
    status: "available",
    is_published: true,
    details: {
      cut_type: "Mixed Stew Cuts",
      packaging: "1 kg vacuum-sealed",
      cold_chain: "Chilled 0–4°C",
    },
    images: [],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111204",
    sku: "DF-M04",
    listing_type: "meat",
    category: "Poultry",
    name: "Free-Range Dressed Chicken",
    description: "Whole dressed native-cross chicken (~1.3 kg per pack), cleanly dressed and sealed.",
    price: 280,
    show_price: true,
    unit: "pack",
    stock_qty: 0,
    low_stock_threshold: 5,
    status: "sold_out",
    is_published: true,
    details: {
      cut_type: "Whole Dressed",
      packaging: "1.3 kg pack",
      cold_chain: "Chilled 0–4°C",
    },
    images: [],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
];

function readJson<T>(key: string, fallback: T): T {
  const storage = getStorage();
  const raw = storage.getItem(key);
  if (!raw) {
    const cloned = structuredClone(fallback);
    storage.setItem(key, JSON.stringify(cloned));
    return cloned;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    const cloned = structuredClone(fallback);
    storage.setItem(key, JSON.stringify(cloned));
    return cloned;
  }
}

function writeJson<T>(key: string, value: T): void {
  getStorage().setItem(key, JSON.stringify(value));
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mock-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getMockProducts(): Product[] {
  return readJson<Product[]>(KEYS.products, SEED_PRODUCTS);
}

export function saveMockProducts(products: Product[]): void {
  writeJson(KEYS.products, products);
}

export function getMockInquiries(): Inquiry[] {
  return readJson<Inquiry[]>(KEYS.inquiries, []);
}

export function saveMockInquiries(inquiries: Inquiry[]): void {
  writeJson(KEYS.inquiries, inquiries);
}

export function getMockStockLogs(): StockLog[] {
  return readJson<StockLog[]>(KEYS.stockLogs, []);
}

export function saveMockStockLogs(logs: StockLog[]): void {
  writeJson(KEYS.stockLogs, logs);
}

export function getMockSettings(): FarmSettings {
  return readJson<FarmSettings>(KEYS.settings, SEED_SETTINGS);
}

export function saveMockSettings(settings: FarmSettings): void {
  writeJson(KEYS.settings, settings);
}

export function getMockSession(): StaffSession | null {
  const raw = getStorage().getItem(KEYS.session);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StaffSession;
  } catch {
    return null;
  }
}

export function saveMockSession(session: StaffSession | null): void {
  const storage = getStorage();
  if (!session) {
    storage.removeItem(KEYS.session);
    return;
  }
  storage.setItem(KEYS.session, JSON.stringify(session));
}

export function createMockSession(email: string): StaffSession {
  const ts = nowIso();
  return {
    user: {
      id: "00000000-0000-4000-8000-000000000001",
      email,
    },
    profile: {
      id: "00000000-0000-4000-8000-000000000001",
      full_name: "Farm Owner (Demo)",
      roles: ["admin"],
      is_active: true,
      created_at: ts,
    },
  };
}

export function resetMockStore(): void {
  const storage = getStorage();
  storage.removeItem(KEYS.products);
  storage.removeItem(KEYS.inquiries);
  storage.removeItem(KEYS.stockLogs);
  storage.removeItem(KEYS.settings);
  storage.removeItem(KEYS.session);
}
