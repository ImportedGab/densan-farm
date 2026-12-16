import type {
  FarmSettings,
  Inquiry,
  Product,
  StaffSession,
  StockLog,
} from "../types/database";

const KEYS = {
  products: "densan_mock_products_v2",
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
  delivery_areas:
    "Town Proper & nearby barangays (chilled meat delivery via insulated cooler)",
  google_maps_url: "https://maps.app.goo.gl/D7pVZM43iPLyjH8y5",
  reservation_expiry_hours: 48,
  updated_by: null,
  updated_at: "2026-12-15T00:00:00.000Z",
};

export const SEED_PRODUCTS: Product[] = [
  // === LIVE ANIMALS (8 Popular Philippine Livestock Listings) ===
  {
    id: "11111111-1111-4111-8111-111111111101",
    sku: "DF-C01",
    listing_type: "livestock",
    category: "Cattle",
    name: "Brahman Cross Heifer (Baka)",
    description:
      "Pasture-raised Brahman cross with calm temperament, adapted to Philippine tropical heat. Rotational grazing with documented health care.",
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
    images: [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Bull_grazing_Progardes_Desmanthus_-Townsville_7997.JPG/960px-Bull_grazing_Progardes_Desmanthus_-Townsville_7997.JPG",
      "https://images.unsplash.com/photo-1791179953678-d4d661658dd7?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    sku: "DF-C02",
    listing_type: "livestock",
    category: "Cattle",
    name: "Philippine Native Pasture Steer",
    description:
      "Healthy grass-finished native cattle ready for farm gate inspection. Contact us directly for current live-weight pricing.",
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
    images: [
      "https://images.unsplash.com/photo-1791179953678-d4d661658dd7?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1769056644224-2e235d695354?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    sku: "DF-H01",
    listing_type: "livestock",
    category: "Hogs",
    name: "Large White / Landrace Grower",
    description:
      "Fast-growing 4-month fattener hogs raised in clean, well-ventilated pens with balanced commercial feeds.",
    price: 14500,
    show_price: true,
    unit: "head",
    stock_qty: 4,
    low_stock_threshold: 2,
    status: "available",
    is_published: true,
    details: {
      breed: "Large White × Landrace",
      age: "4 mos",
      weight_kg: 68,
      vaccines: "Hog Cholera & Dewormed",
    },
    images: [
      "https://images.unsplash.com/photo-1681153573656-dde97fa28d71?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    sku: "DF-H02",
    listing_type: "livestock",
    category: "Hogs",
    name: "Native Lechon Piglet (Biik)",
    description:
      "Ideal size for family fiesta lechon or backyard raising. Active, healthy, and weaned cleanly.",
    price: 4200,
    show_price: true,
    unit: "head",
    stock_qty: 6,
    low_stock_threshold: 2,
    status: "available",
    is_published: true,
    details: {
      breed: "Philippine Native Pig",
      age: "2.5 mos",
      weight_kg: 18,
      vaccines: "Iron & Dewormed",
    },
    images: [
      "https://images.unsplash.com/photo-1548781518-d5f5e6a5e281?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    sku: "DF-G01",
    listing_type: "livestock",
    category: "Goats",
    name: "Boer × Anglo-Nubian Buck",
    description:
      "Upgraded meat-type breeding buck with strong frame and clean forage-plus-concentrate diet.",
    price: 12500,
    show_price: true,
    unit: "head",
    stock_qty: 1,
    low_stock_threshold: 1,
    status: "reserved",
    is_published: true,
    details: {
      breed: "Boer × Anglo-Nubian",
      age: "11 mos",
      weight_kg: 44,
      vaccines: "Dewormed & Vitamin ADE",
    },
    images: [
      "https://images.unsplash.com/photo-1789568682051-88ca5ba673a3?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1788328248955-e7362f7c8bf9?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    sku: "DF-G02",
    listing_type: "livestock",
    category: "Goats",
    name: "Native Goat Doe (Kambing)",
    description:
      "Hardy pasture-fed native doe suited for backyard grazing or upgrading with Boer bucks.",
    price: 7500,
    show_price: true,
    unit: "head",
    stock_qty: 3,
    low_stock_threshold: 1,
    status: "available",
    is_published: true,
    details: {
      breed: "Philippine Native Goat",
      age: "9 mos",
      weight_kg: 26,
      vaccines: "Dewormed",
    },
    images: [
      "https://images.unsplash.com/photo-1753772662908-3a9f54574be1?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111107",
    sku: "DF-P01",
    listing_type: "livestock",
    category: "Poultry",
    name: "Free-Range Native Chicken (Bisaya)",
    description:
      "Flavorful pasture-foraged Philippine native chickens ideal for tinola, inasal, or backyard breeding.",
    price: 380,
    show_price: true,
    unit: "head",
    stock_qty: 20,
    low_stock_threshold: 5,
    status: "available",
    is_published: true,
    details: {
      breed: "Native Bisaya / Darag",
      age: "5 mos",
      weight_kg: 1.5,
      vaccines: "NCD B1B1 Vaccinated",
    },
    images: [
      "https://images.unsplash.com/photo-1790705867758-1199e56cd180?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111108",
    sku: "DF-P02",
    listing_type: "livestock",
    category: "Poultry",
    name: "Ready-to-Lay Pullets (Lohmann)",
    description:
      "16-week vaccinated brown egg layer pullets ready to start laying in 2–3 weeks.",
    price: 320,
    show_price: true,
    unit: "head",
    stock_qty: 30,
    low_stock_threshold: 10,
    status: "available",
    is_published: true,
    details: {
      breed: "Lohmann Brown",
      age: "16 wks",
      weight_kg: 1.4,
      vaccines: "Complete Layer Program",
    },
    images: [
      "https://images.unsplash.com/photo-1733044102247-61d29265803a?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },

  // === FARM MEATS & BUTCHER CUTS (8 Popular Philippine Cuts & Products) ===
  {
    id: "11111111-1111-4111-8111-111111111201",
    sku: "DF-M01",
    listing_type: "meat",
    category: "Beef",
    name: "Grass-Fed Beef Ribeye",
    description:
      "Hand-trimmed 1-inch ribeye steaks, individually vacuum-sealed and kept chilled at 0–4°C.",
    price: 560,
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
    images: [
      "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=80",
      "https://plus.unsplash.com/premium_photo-1726863084475-e9169bb95b7a?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111202",
    sku: "DF-M02",
    listing_type: "meat",
    category: "Beef",
    name: "Beef Bulalo (Bone-In Shank)",
    description:
      "Marrow-rich beef shank sliced cleanly for traditional Batangas-style bulalo and nilagang baka.",
    price: 440,
    show_price: true,
    unit: "kg",
    stock_qty: 12,
    low_stock_threshold: 5,
    status: "available",
    is_published: true,
    details: {
      cut_type: "Bone-In Shank",
      packaging: "1 kg vacuum-sealed",
      cold_chain: "Chilled 0–4°C",
    },
    images: [
      "https://plus.unsplash.com/premium_photo-1669986145776-22292fc25252?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111203",
    sku: "DF-M03",
    listing_type: "meat",
    category: "Pork",
    name: "Fresh Pork Belly (Liempo)",
    description:
      "Cleanly trimmed pork belly slabs ideal for inihaw na liempo, lechon kawali, or sinigang.",
    price: 370,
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
    images: [
      "https://plus.unsplash.com/premium_photo-1663040364167-b8026d3307dc?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111204",
    sku: "DF-M04",
    listing_type: "meat",
    category: "Pork",
    name: "Pork Kasim (Shoulder Cut)",
    description:
      "Tender lean-to-fat pork shoulder cut fresh daily for adobo, menudo, or pork BBQ skewers.",
    price: 340,
    show_price: true,
    unit: "kg",
    stock_qty: 14,
    low_stock_threshold: 5,
    status: "available",
    is_published: true,
    details: {
      cut_type: "Pork Shoulder",
      packaging: "1 kg vacuum-sealed",
      cold_chain: "Chilled 0–4°C",
    },
    images: [
      "https://images.unsplash.com/photo-1720264714469-4ba66d42d6af?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111205",
    sku: "DF-M05",
    listing_type: "meat",
    category: "Pork",
    name: "Pork Pata (Front Hock)",
    description:
      "Whole or chopped front pork hock ready for crispy pata, pata tim, or kare-kare.",
    price: 295,
    show_price: true,
    unit: "kg",
    stock_qty: 4,
    low_stock_threshold: 5,
    status: "low_stock",
    is_published: true,
    details: {
      cut_type: "Front Pork Hock",
      packaging: "1.5 kg pack",
      cold_chain: "Chilled 0–4°C",
    },
    images: [
      "https://images.unsplash.com/photo-1606851685679-2a35cfdd62d6?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111206",
    sku: "DF-M06",
    listing_type: "meat",
    category: "Goat",
    name: "Caldereta Goat Cuts (Kambing)",
    description:
      "Cleanly dressed bone-in cubed goat cuts packed fresh for kaldereta, papaitan, or kilawin.",
    price: 490,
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
    images: [
      "https://plus.unsplash.com/premium_photo-1726863084475-e9169bb95b7a?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111207",
    sku: "DF-M07",
    listing_type: "meat",
    category: "Poultry",
    name: "Free-Range Dressed Chicken",
    description:
      "Whole dressed native-cross chicken (~1.3 kg per pack), cleanly dressed, chilled, and sealed.",
    price: 285,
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
    images: [
      "https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1606851577347-5ec511dfb22d?auto=format&fit=crop&w=900&q=80",
    ],
    updated_by: null,
    updated_at: "2026-12-15T00:00:00.000Z",
    created_at: "2026-12-15T00:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111208",
    sku: "DF-M08",
    listing_type: "meat",
    category: "Poultry",
    name: "Farm Fresh Brown Eggs (30 pcs)",
    description:
      "Daily-harvested medium-to-large brown eggs from our free-range & layer hens, packed 30 per tray.",
    price: 250,
    show_price: true,
    unit: "tray",
    stock_qty: 15,
    low_stock_threshold: 5,
    status: "available",
    is_published: true,
    details: {
      cut_type: "Medium–Large Brown",
      packaging: "30 pcs pulp tray",
      cold_chain: "Fresh Daily Harvest",
    },
    images: [
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Trays_of_eggs.jpg/960px-Trays_of_eggs.jpg",
    ],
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
