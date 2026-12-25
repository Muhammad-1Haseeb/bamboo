import { supabase, isSupabaseConfigured } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  Table,
  Hut,
  HutTable,
  Category,
  Product,
  ProductVariant,
  ProductAddon,
  Order,
  OrderItem,
  OrderEvent,
  OrderStatus,
  ResourceStatus,
  ServiceRequest,
  ServiceRequestType,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Reservation,
  ReservationStatus,
  RestaurantSettings,
  Profile,
  UserRole,
  AppNotification,
  MenuCategory,
  MenuItem,
  ItemOption,
} from '../types/database';
import { INITIAL_SETTINGS } from './initialData';
import { playOrderBellChime } from '../utils/audioAlert';

// Storage keys for local fallback
const STORAGE_KEYS = {
  TABLES: 'bamboo_tables_v2',
  HUTS: 'bamboo_huts_v2',
  CATEGORIES: 'bamboo_categories_v2',
  PRODUCTS: 'bamboo_products_v2',
  VARIANTS: 'bamboo_variants_v2',
  ADDONS: 'bamboo_addons_v2',
  ORDERS: 'bamboo_orders_v2',
  REQUESTS: 'bamboo_requests_v2',
  RESERVATIONS: 'bamboo_reservations_v2',
  PAYMENTS: 'bamboo_payments_v2',
  SETTINGS: 'bamboo_settings_v2',
  STAFF: 'bamboo_staff_v2',
  NOTIFICATIONS: 'bamboo_notifications_v2',
};

function loadStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function saveStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Failed to save to localStorage (${key}):`, e);
  }
}

// Local in-memory state initialized to pure empty states
let localTables: Table[] = loadStorage(STORAGE_KEYS.TABLES, []);
let localHuts: Hut[] = loadStorage(STORAGE_KEYS.HUTS, []);
let localCategories: Category[] = loadStorage(STORAGE_KEYS.CATEGORIES, []);
let localProducts: Product[] = loadStorage(STORAGE_KEYS.PRODUCTS, []);
let localVariants: ProductVariant[] = loadStorage(STORAGE_KEYS.VARIANTS, []);
let localAddons: ProductAddon[] = loadStorage(STORAGE_KEYS.ADDONS, []);
let localOrders: Order[] = loadStorage(STORAGE_KEYS.ORDERS, []);
let localRequests: ServiceRequest[] = loadStorage(STORAGE_KEYS.REQUESTS, []);
let localReservations: Reservation[] = loadStorage(STORAGE_KEYS.RESERVATIONS, []);
let localPayments: Payment[] = loadStorage(STORAGE_KEYS.PAYMENTS, []);
let localSettings: RestaurantSettings = loadStorage(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
let localStaff: Profile[] = loadStorage(STORAGE_KEYS.STAFF, []);
let localNotifications: AppNotification[] = loadStorage(STORAGE_KEYS.NOTIFICATIONS, []);

// Realtime listeners
type Listener<T> = (data: T) => void;
const orderListeners = new Set<Listener<Order[]>>();
const requestListeners = new Set<Listener<ServiceRequest[]>>();
const tableListeners = new Set<Listener<Table[]>>();
const hutListeners = new Set<Listener<Hut[]>>();
const reservationListeners = new Set<Listener<Reservation[]>>();
const notificationListeners = new Set<Listener<AppNotification[]>>();

function notifyOrderListeners(): void {
  const data = [...localOrders];
  orderListeners.forEach((fn) => fn(data));
}
function notifyTableListeners(): void {
  const data = [...localTables];
  tableListeners.forEach((fn) => fn(data));
}
function notifyHutListeners(): void {
  const data = [...localHuts];
  hutListeners.forEach((fn) => fn(data));
}
function notifyRequestListeners(): void {
  const data = [...localRequests];
  requestListeners.forEach((fn) => fn(data));
}
function notifyReservationListeners(): void {
  const data = [...localReservations];
  reservationListeners.forEach((fn) => fn(data));
}
function notifyNotificationListeners(): void {
  const data = [...localNotifications];
  notificationListeners.forEach((fn) => fn(data));
}

/* ====================================================================
 * STORAGE UPLOAD API (Supabase Storage: menu-images, hut-images, etc.)
 * ==================================================================== */
export async function uploadStorageImage(file: File, bucket: 'menu-images' | 'hut-images' | 'payment-proofs' = 'menu-images'): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const filePath = `uploads/${fileName}`;

      const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

      if (!uploadError) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
        return data.publicUrl;
      }
      console.warn('Supabase storage upload error:', uploadError);
    } catch (err) {
      console.warn('Storage upload fallback:', err);
    }
  }

  // Base64 DataURL fallback
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

/* ====================================================================
 * RESTAURANT SETTINGS API
 * ==================================================================== */
export async function getRestaurantSettings(): Promise<RestaurantSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
    if (!error && data) return data as RestaurantSettings;
  }
  return localSettings;
}

export async function updateRestaurantSettings(settings: Partial<RestaurantSettings>): Promise<RestaurantSettings> {
  if (isSupabaseConfigured && supabase) {
    // Strip columns that do not exist in the DB (e.g. is_open) and undefined values.
    const { is_open: _ignored, ...cleanSettings } = (settings || {}) as any;
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    for (const [k, v] of Object.entries(cleanSettings)) {
      if (v !== undefined) payload[k] = v;
    }
    const { data, error } = await supabase
      .from('settings')
      .update(payload)
      .eq('id', 1)
      .select()
      .single();
    if (!error && data) return data as RestaurantSettings;
    if (error) console.error('updateRestaurantSettings failed:', error.message);
  }

  localSettings = { ...localSettings, ...settings, updated_at: new Date().toISOString() };
  saveStorage(STORAGE_KEYS.SETTINGS, localSettings);
  return localSettings;
}

/* ====================================================================
 * TABLES API
 * ==================================================================== */
export async function getTables(): Promise<Table[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('tables')
      .select('*, area:seating_areas(*)')
      .order('table_number', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as Table[];
  }
  return [...localTables];
}

export async function getTableByCode(code: string): Promise<Table | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('tables')
      .select('*, area:seating_areas(*)')
      .eq('code', code)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Table) || null;
  }
  return localTables.find((t) => t.code.toLowerCase() === code.toLowerCase()) || null;
}

export async function createTable(table: Omit<Table, 'id' | 'created_at' | 'updated_at'>): Promise<Table> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('tables').insert(table).select('*, area:seating_areas(*)').single();
    if (error) throw new Error(error.message);
    if (data) return data as Table;
    throw new Error('Failed to create table');
  }

  const newTable: Table = {
    ...table,
    id: `table-${Date.now()}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  localTables.push(newTable);
  saveStorage(STORAGE_KEYS.TABLES, localTables);
  notifyTableListeners();
  return newTable;
}

export async function updateTable(id: string, updates: Partial<Table>): Promise<Table> {
  if (isSupabaseConfigured && supabase) {
    const { id: _id, created_at: _ca, area: _area, ...cleanUpdates } = (updates || {}) as any;
    const { data, error } = await supabase
      .from('tables')
      .update({ ...cleanUpdates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*, area:seating_areas(*)')
      .single();
    if (error) throw new Error(error.message);
    if (data) return data as Table;
    throw new Error('Failed to update table');
  }

  const idx = localTables.findIndex((t) => t.id === id);
  if (idx !== -1) {
    localTables[idx] = { ...localTables[idx], ...updates, updated_at: new Date().toISOString() };
    saveStorage(STORAGE_KEYS.TABLES, localTables);
    notifyTableListeners();
    return localTables[idx];
  }
  throw new Error('Table not found');
}

export async function deleteTable(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('tables').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }

  localTables = localTables.filter((t) => t.id !== id);
  saveStorage(STORAGE_KEYS.TABLES, localTables);
  notifyTableListeners();
  return true;
}

/* ====================================================================
 * HUTS API
 * ==================================================================== */
export async function getHuts(): Promise<Hut[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('huts')
      .select('*, area:seating_areas(*)')
      .order('hut_number', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as Hut[];
  }
  return [...localHuts];
}

export async function getHutByCode(code: string): Promise<Hut | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('huts')
      .select('*, area:seating_areas(*)')
      .eq('code', code)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Hut) || null;
  }
  return localHuts.find((h) => h.code.toLowerCase() === code.toLowerCase()) || null;
}

export async function createHut(hut: Omit<Hut, 'id' | 'created_at' | 'updated_at'>): Promise<Hut> {
  // Strip columns that do not exist in the huts table schema (e.g. table_number).
  const { table_number: _ignored, ...payload } = hut as any;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('huts').insert(payload).select('*, area:seating_areas(*)').single();
    if (error) throw new Error(error.message);
    if (data) return data as Hut;
    throw new Error('Failed to create hut');
  }

  const newHut: Hut = {
    ...payload,
    id: `hut-${Date.now()}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  localHuts.push(newHut);
  saveStorage(STORAGE_KEYS.HUTS, localHuts);
  notifyHutListeners();
  return newHut;
}

export async function updateHut(id: string, updates: Partial<Hut>): Promise<Hut> {
  if (isSupabaseConfigured && supabase) {
    const { table_number: _ignored, id: _id, created_at: _ca, area: _area, ...cleanUpdates } = (updates || {}) as any;
    const { data, error } = await supabase
      .from('huts')
      .update({ ...cleanUpdates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*, area:seating_areas(*)')
      .single();
    if (error) throw new Error(error.message);
    if (data) return data as Hut;
    throw new Error('Failed to update hut');
  }

  const idx = localHuts.findIndex((h) => h.id === id);
  if (idx !== -1) {
    localHuts[idx] = { ...localHuts[idx], ...updates, updated_at: new Date().toISOString() };
    saveStorage(STORAGE_KEYS.HUTS, localHuts);
    notifyHutListeners();
    return localHuts[idx];
  }
  throw new Error('Hut not found');
}

export async function deleteHut(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('huts').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }

  localHuts = localHuts.filter((h) => h.id !== id);
  saveStorage(STORAGE_KEYS.HUTS, localHuts);
  notifyHutListeners();
  return true;
}

// Backward compatibility alias for HutTable
export async function updateHutStatus(id: string, status: ResourceStatus): Promise<Hut | Table> {
  // With Supabase configured, localHuts is often empty, so always try huts first.
  try {
    return await updateHut(id, { status });
  } catch (e) {
    try {
      return await updateTable(id, { status });
    } catch {
      throw e;
    }
  }
}

/* ====================================================================
 * CATEGORIES API
 * ==================================================================== */
export async function getCategories(includeArchived: boolean = false): Promise<Category[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase.from('categories').select('*').order('display_order', { ascending: true });
    if (!includeArchived) {
      query = query.neq('is_archived', true);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as Category[];
  }
  const filtered = includeArchived ? localCategories : localCategories.filter((c) => !c.is_archived);
  return [...filtered].sort((a, b) => a.display_order - b.display_order);
}

export async function saveCategory(category: Partial<Category> & { name: string }): Promise<Category> {
  if (isSupabaseConfigured && supabase) {
    if (category.id) {
      const { data, error } = await supabase
        .from('categories')
        .update({ ...category, updated_at: new Date().toISOString() })
        .eq('id', category.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (data) return data as Category;
    } else {
      const { data, error } = await supabase
        .from('categories')
        .insert({ ...category, display_order: category.display_order ?? localCategories.length + 1 })
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (data) return data as Category;
    }
  }

  if (category.id) {
    const idx = localCategories.findIndex((c) => c.id === category.id);
    if (idx !== -1) {
      localCategories[idx] = { ...localCategories[idx], ...category, updated_at: new Date().toISOString() };
      saveStorage(STORAGE_KEYS.CATEGORIES, localCategories);
      return localCategories[idx];
    }
  }

  const newCat: Category = {
    id: `cat-${Date.now()}`,
    name: category.name,
    name_ur: category.name_ur || '',
    description: category.description || '',
    image_url: category.image_url || null,
    display_order: category.display_order ?? localCategories.length + 1,
    is_active: category.is_active ?? true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  localCategories.push(newCat);
  saveStorage(STORAGE_KEYS.CATEGORIES, localCategories);
  return newCat;
}

export async function deleteCategory(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (!error) return true;

    // Foreign key constraint fallback: soft-delete archive
    const { error: archErr } = await supabase.from('categories').update({ is_archived: true }).eq('id', id);
    if (!archErr) return true;
    throw new Error((archErr || error)?.message || 'Failed to delete category');
  }

  const idx = localCategories.findIndex((c) => c.id === id);
  if (idx !== -1) {
    // Check if any product references this category
    const hasProducts = localProducts.some((p) => p.category_id === id);
    if (hasProducts) {
      localCategories[idx].is_archived = true;
    } else {
      localCategories.splice(idx, 1);
    }
    saveStorage(STORAGE_KEYS.CATEGORIES, localCategories);
    return true;
  }
  return true;
}

/* ====================================================================
 * PRODUCTS API (with Variants, Addons, Images, Archiving)
 * ==================================================================== */
export async function getProducts(includeArchived: boolean = false): Promise<Product[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('products')
      .select('*, category:categories(*), variants:product_variants(*), addons:product_addons(*), images:product_images(*)')
      .order('display_order', { ascending: true });
    if (!includeArchived) {
      query = query.neq('is_archived', true);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as Product[];
  }
  const filtered = includeArchived ? localProducts : localProducts.filter((p) => !p.is_archived);
  return [...filtered].sort((a, b) => a.display_order - b.display_order);
}

export async function saveProduct(product: Partial<Product> & { name: string; price: number; category_id: string }): Promise<Product> {
  if (isSupabaseConfigured && supabase) {
    const payload = {
      category_id: product.category_id,
      name: product.name,
      name_ur: product.name_ur || null,
      description: product.description || null,
      description_ur: product.description_ur || null,
      price: product.price,
      image_url: product.image_url || null,
      is_available: product.is_available ?? true,
      is_featured: product.is_featured ?? false,
      is_popular: product.is_popular ?? false,
      is_veg: product.is_veg ?? false,
      is_archived: false,
      spice_level: product.spice_level ?? 0,
      prep_time_minutes: product.prep_time_minutes ?? 25,
      kitchen_station: product.kitchen_station || 'Main Kitchen',
      display_order: product.display_order ?? localProducts.length + 1,
      updated_at: new Date().toISOString(),
    };

    if (product.id) {
      const { data, error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', product.id)
        .select('*, category:categories(*), variants:product_variants(*), addons:product_addons(*), images:product_images(*)')
        .single();
      if (error) throw new Error(error.message);
      if (data) return data as Product;
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert(payload)
        .select('*, category:categories(*), variants:product_variants(*), addons:product_addons(*), images:product_images(*)')
        .single();
      if (error) throw new Error(error.message);
      if (data) return data as Product;
    }
  }

  if (product.id) {
    const idx = localProducts.findIndex((p) => p.id === product.id);
    if (idx !== -1) {
      localProducts[idx] = { ...localProducts[idx], ...product, updated_at: new Date().toISOString() };
      saveStorage(STORAGE_KEYS.PRODUCTS, localProducts);
      return localProducts[idx];
    }
  }

  const newProd: Product = {
    id: `prod-${Date.now()}`,
    category_id: product.category_id,
    name: product.name,
    name_ur: product.name_ur || '',
    description: product.description || '',
    description_ur: product.description_ur || '',
    price: product.price,
    image_url: product.image_url || null,
    is_available: product.is_available ?? true,
    is_featured: product.is_featured ?? false,
    is_popular: product.is_popular ?? false,
    is_veg: product.is_veg ?? false,
    is_archived: false,
    spice_level: product.spice_level ?? 0,
    prep_time_minutes: product.prep_time_minutes ?? 25,
    kitchen_station: product.kitchen_station || 'Main Kitchen',
    display_order: product.display_order ?? localProducts.length + 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  localProducts.push(newProd);
  saveStorage(STORAGE_KEYS.PRODUCTS, localProducts);
  return newProd;
}

export async function deleteProduct(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (!error) return true;

    // Foreign key constraint fallback: soft-delete archive
    const { error: archErr } = await supabase
      .from('products')
      .update({ is_archived: true, is_available: false, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (!archErr) return true;
    throw new Error(error.message);
  }

  const idx = localProducts.findIndex((p) => p.id === id);
  if (idx !== -1) {
    // Check if this product has been ordered
    const hasOrders = localOrders.some((o) => o.items?.some((i) => i.product_id === id));
    if (hasOrders) {
      localProducts[idx].is_archived = true;
      localProducts[idx].is_available = false;
    } else {
      localProducts.splice(idx, 1);
    }
    saveStorage(STORAGE_KEYS.PRODUCTS, localProducts);
    return true;
  }
  return true;
}

export async function toggleProductAvailability(id: string, isAvailable: boolean): Promise<Product> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('products')
      .update({ is_available: isAvailable, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*, category:categories(*), variants:product_variants(*), addons:product_addons(*), images:product_images(*)')
      .single();
    if (!error && data) return data as Product;
  }

  const idx = localProducts.findIndex((p) => p.id === id);
  if (idx !== -1) {
    localProducts[idx] = { ...localProducts[idx], is_available: isAvailable, updated_at: new Date().toISOString() };
    saveStorage(STORAGE_KEYS.PRODUCTS, localProducts);
    return localProducts[idx];
  }
  throw new Error('Product not found');
}

/* ====================================================================
 * VARIANTS & ADDONS API
 * ==================================================================== */
export async function saveProductVariant(variant: {
  id?: string;
  product_id: string;
  name: string;
  price_delta: number;
}): Promise<ProductVariant> {
  if (isSupabaseConfigured && supabase) {
    if (variant.id) {
      const { data } = await supabase.from('product_variants').update(variant).eq('id', variant.id).select().single();
      if (data) return data as ProductVariant;
    } else {
      const { data } = await supabase.from('product_variants').insert(variant).select().single();
      if (data) return data as ProductVariant;
    }
  }

  const newVar: ProductVariant = {
    id: variant.id || `var-${Date.now()}`,
    product_id: variant.product_id,
    name: variant.name,
    price_delta: variant.price_delta,
    is_default: false,
    created_at: new Date().toISOString(),
  };
  localVariants.push(newVar);
  saveStorage(STORAGE_KEYS.VARIANTS, localVariants);
  return newVar;
}

export async function deleteProductVariant(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('product_variants').delete().eq('id', id);
  }
  localVariants = localVariants.filter((v) => v.id !== id);
  saveStorage(STORAGE_KEYS.VARIANTS, localVariants);
  return true;
}

export async function saveProductAddon(addon: {
  id?: string;
  product_id: string;
  name: string;
  price_delta: number;
}): Promise<ProductAddon> {
  if (isSupabaseConfigured && supabase) {
    if (addon.id) {
      const { data } = await supabase.from('product_addons').update(addon).eq('id', addon.id).select().single();
      if (data) return data as ProductAddon;
    } else {
      const { data } = await supabase.from('product_addons').insert(addon).select().single();
      if (data) return data as ProductAddon;
    }
  }

  const newAddon: ProductAddon = {
    id: addon.id || `addon-${Date.now()}`,
    product_id: addon.product_id,
    name: addon.name,
    price_delta: addon.price_delta,
    is_available: true,
    created_at: new Date().toISOString(),
  };
  localAddons.push(newAddon);
  saveStorage(STORAGE_KEYS.ADDONS, localAddons);
  return newAddon;
}

export async function deleteProductAddon(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('product_addons').delete().eq('id', id);
  }
  localAddons = localAddons.filter((a) => a.id !== id);
  saveStorage(STORAGE_KEYS.ADDONS, localAddons);
  return true;
}

// Backward compatibility helper for menu screen
export async function getMenu(): Promise<{
  categories: Category[];
  items: Product[];
  options: ItemOption[];
}> {
  const [categories, items] = await Promise.all([getCategories(), getProducts()]);
  const options: ItemOption[] = [];

  items.forEach((item) => {
    item.variants?.forEach((v) => {
      options.push({
        id: v.id,
        item_id: item.id,
        group_name: 'Portion Size',
        name: v.name,
        price_delta: v.price_delta,
        is_required: true,
        created_at: v.created_at || new Date().toISOString(),
      });
    });
    item.addons?.forEach((a) => {
      options.push({
        id: a.id,
        item_id: item.id,
        group_name: 'Add-ons & Extras',
        name: a.name,
        price_delta: a.price_delta,
        is_required: false,
        created_at: a.created_at || new Date().toISOString(),
      });
    });
  });

  return { categories, items, options };
}

export const toggleItemAvailability = toggleProductAvailability;
export const saveMenuItem = saveProduct;
export const deleteMenuItem = deleteProduct;

export async function saveItemOption(option: {
  item_id: string;
  group_name: string;
  name: string;
  price_delta: number;
}): Promise<ItemOption> {
  if (option.group_name.toLowerCase().includes('size') || option.group_name.toLowerCase().includes('portion')) {
    const v = await saveProductVariant({
      product_id: option.item_id,
      name: option.name,
      price_delta: option.price_delta,
    });
    return {
      id: v.id,
      item_id: v.product_id,
      group_name: option.group_name,
      name: v.name,
      price_delta: v.price_delta,
      is_required: true,
      created_at: v.created_at || new Date().toISOString(),
    };
  }

  const a = await saveProductAddon({
    product_id: option.item_id,
    name: option.name,
    price_delta: option.price_delta,
  });
  return {
    id: a.id,
    item_id: a.product_id,
    group_name: option.group_name,
    name: a.name,
    price_delta: a.price_delta,
    is_required: false,
    created_at: a.created_at || new Date().toISOString(),
  };
}

export async function deleteItemOption(optionId: string): Promise<boolean> {
  await deleteProductVariant(optionId);
  await deleteProductAddon(optionId);
  return true;
}

/* ====================================================================
 * ORDERS API
 * ==================================================================== */
export async function getLiveOrders(): Promise<Order[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*, table:tables(*), hut:huts(*), items:order_items(*), events:order_events(*)')
      .order('created_at', { ascending: false });
    if (!error && data) return data as Order[];
  }
  return [...localOrders].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export const getOrders = getLiveOrders;

export async function getOrderByToken(token: string): Promise<{
  order: Order | null;
  table: Table | null;
  hut: Hut | null;
  items: OrderItem[];
  events: OrderEvent[];
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('get_order_by_token', { p_token: token });
    if (!error && data && data.success) {
      return {
        order: data.order,
        table: data.table,
        hut: data.hut,
        items: data.items || [],
        events: data.events || [],
      };
    }
  }

  const order = localOrders.find((o) => o.order_token === token);
  if (!order) return { order: null, table: null, hut: null, items: [], events: [] };
  const table = localTables.find((t) => t.id === order.table_id) || null;
  const hut = localHuts.find((h) => h.id === order.hut_id) || null;
  return {
    order,
    table,
    hut,
    items: order.items || [],
    events: order.events || [],
  };
}

export async function getOrderByNumberAndPhone(
  orderNumber: number,
  phone: string
): Promise<{
  order: Order | null;
  table: Table | null;
  hut: Hut | null;
  items: OrderItem[];
  events: OrderEvent[];
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('get_order_by_number_and_phone', {
      p_order_number: orderNumber,
      p_phone: phone,
    });
    if (!error && data && data.success) {
      return {
        order: data.order,
        table: data.table,
        hut: data.hut,
        items: data.items || [],
        events: data.events || [],
      };
    }
  }

  const norm = (s: string) => (s || '').replace(/[^0-9]/g, '');
  const target = norm(phone);
  const order = localOrders.find(
    (o) =>
      o.order_number === orderNumber &&
      o.customer_phone &&
      (norm(o.customer_phone).endsWith(target) || target.endsWith(norm(o.customer_phone)))
  );
  if (!order) return { order: null, table: null, hut: null, items: [], events: [] };
  const table = localTables.find((t) => t.id === order.table_id) || null;
  const hut = localHuts.find((h) => h.id === order.hut_id) || null;
  return {
    order,
    table,
    hut,
    items: order.items || [],
    events: order.events || [],
  };
}

export async function placeOrder(input: {
  tableId?: string | null;
  hutId?: string | null;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  orderType?: 'dine_in' | 'takeaway' | 'delivery';
  items: {
    productId?: string;
    itemId?: string;
    name?: string;
    price?: number;
    quantity: number;
    variantId?: string | null;
    addonIds?: string[];
    selectedOptionIds?: string[];
    notes?: string;
  }[];
  existingOrderId?: string | null;
}): Promise<{
  success: boolean;
  orderId: string;
  orderNumber: number;
  orderToken: string;
  total: number;
}> {
  if (isSupabaseConfigured && supabase) {
    const formattedItems = input.items.map((i) => ({
      product_id: i.productId || i.itemId || '',
      quantity: i.quantity,
      variant_id: i.variantId || null,
      addons: (i.addonIds || i.selectedOptionIds || []).map((id) => ({ addon_id: id })),
      notes: i.notes || null,
    }));

    const { data, error } = await supabase.rpc('place_order', {
      p_table_id: input.tableId || null,
      p_hut_id: input.hutId || null,
      p_customer_name: input.customerName || null,
      p_customer_phone: input.customerPhone || null,
      p_notes: input.notes || null,
      p_order_type: input.orderType || 'dine_in',
      p_items: formattedItems,
      p_existing_order_id: input.existingOrderId || null,
    });

    if (error) {
      throw new Error(error.message);
    }

    playOrderBellChime();
    return {
      success: true,
      orderId: data.order_id,
      orderNumber: data.order_number,
      orderToken: data.order_token,
      total: data.total,
    };
  }

  // Local fallback simulation
  const orderNum = localOrders.length > 0 ? Math.max(...localOrders.map((o) => o.order_number)) + 1 : 101;
  const token = `tok-${Date.now().toString(36)}`;
  let subtotal = 0;

  const orderItems: OrderItem[] = input.items.map((it, idx) => {
    const pId = it.productId || it.itemId || '';
    const prod = localProducts.find((p) => p.id === pId);
    const unitPrice = typeof it.price === 'number' ? it.price : (prod?.price || 1000);
    const itTotal = unitPrice * it.quantity;
    subtotal += itTotal;
    return {
      id: `oi-${Date.now()}-${idx}`,
      order_id: `ord-${Date.now()}`,
      product_id: pId,
      name_snapshot: it.name || prod?.name || 'Dish',
      unit_price_snapshot: unitPrice,
      quantity: it.quantity,
      variant_snapshot: {},
      addons_snapshot: [],
      notes: it.notes,
      item_total: itTotal,
      created_at: new Date().toISOString(),
    };
  });

  const tax = 0;
  const svc = 0;
  const total = subtotal;

  const newOrder: Order = {
    id: `ord-${Date.now()}`,
    order_number: orderNum,
    table_id: input.tableId,
    hut_id: input.hutId,
    order_token: token,
    order_type: input.orderType || 'dine_in',
    status: 'placed',
    customer_name: input.customerName || 'Guest',
    customer_phone: input.customerPhone || '',
    notes: input.notes || '',
    subtotal,
    tax_rate: 0,
    tax_amount: 0,
    service_charge_rate: 0,
    service_charge_amount: 0,
    discount_amount: 0,
    total,
    is_paid: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    items: orderItems,
    events: [
      {
        id: `ev-${Date.now()}`,
        order_id: `ord-${Date.now()}`,
        new_status: 'placed',
        actor_role: 'customer',
        reason: 'Order placed via digital menu',
        created_at: new Date().toISOString(),
      },
    ],
  };

  // Auto-occupy table / hut
  if (input.tableId) {
    const tIdx = localTables.findIndex((t) => t.id === input.tableId);
    if (tIdx !== -1) {
      localTables[tIdx].status = 'occupied';
      saveStorage(STORAGE_KEYS.TABLES, localTables);
      notifyTableListeners();
    }
  }
  if (input.hutId) {
    const hIdx = localHuts.findIndex((h) => h.id === input.hutId);
    if (hIdx !== -1) {
      localHuts[hIdx].status = 'occupied';
      saveStorage(STORAGE_KEYS.HUTS, localHuts);
      notifyHutListeners();
    }
  }

  localOrders.unshift(newOrder);
  saveStorage(STORAGE_KEYS.ORDERS, localOrders);
  notifyOrderListeners();
  playOrderBellChime();

  return {
    success: true,
    orderId: newOrder.id,
    orderNumber: newOrder.order_number,
    orderToken: newOrder.order_token,
    total: newOrder.total,
  };
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  reason?: string,
  actorRole: string = 'staff'
): Promise<Order> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .update({
        status: newStatus,
        rejection_reason: newStatus === 'rejected' ? reason : null,
        cancellation_reason: newStatus === 'cancelled' ? reason : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .select('*, table:tables(*), hut:huts(*), items:order_items(*), events:order_events(*)')
      .single();

    if (!error && data) {
      await supabase.from('order_events').insert({
        order_id: orderId,
        new_status: newStatus,
        reason: reason || `Status changed to ${newStatus}`,
        actor_role: actorRole,
      });
      return data as Order;
    }
  }

  const idx = localOrders.findIndex((o) => o.id === orderId);
  if (idx !== -1) {
    const prev = localOrders[idx].status;
    localOrders[idx] = {
      ...localOrders[idx],
      status: newStatus,
      rejection_reason: newStatus === 'rejected' ? reason : localOrders[idx].rejection_reason,
      cancellation_reason: newStatus === 'cancelled' ? reason : localOrders[idx].cancellation_reason,
      updated_at: new Date().toISOString(),
    };
    localOrders[idx].events = [
      ...(localOrders[idx].events || []),
      {
        id: `ev-${Date.now()}`,
        order_id: orderId,
        previous_status: prev,
        new_status: newStatus,
        actor_role: 'staff',
        reason: reason || `Updated to ${newStatus}`,
        created_at: new Date().toISOString(),
      },
    ];
    saveStorage(STORAGE_KEYS.ORDERS, localOrders);
    notifyOrderListeners();
    return localOrders[idx];
  }
  throw new Error('Order not found');
}

export const advanceOrderStatus = updateOrderStatus;

export async function cancelOrder(orderId: string, reason: string): Promise<Order> {
  return updateOrderStatus(orderId, 'cancelled', reason);
}

/* ====================================================================
 * BILLS, PAYMENTS & SESSION SETTLEMENT API
 * ==================================================================== */
export async function settlePaymentAndCloseSession(params: {
  orderId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  notes?: string;
}): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('settle_payment_and_close_session', {
      p_order_id: params.orderId,
      p_amount: params.amount,
      p_payment_method: params.paymentMethod,
      p_transaction_reference: params.transactionReference || null,
      p_notes: params.notes || null,
    });
    if (!error && data?.success) return true;
  }

  // Local settlement simulation
  const order = localOrders.find((o) => o.id === params.orderId);
  if (order) {
    const prevStatus = order.status;
    order.is_paid = true;
    const shouldComplete = prevStatus === 'served' || prevStatus === 'completed';
    if (shouldComplete) {
      order.status = 'completed';
    }
    order.updated_at = new Date().toISOString();

    // Release seating only when the dining flow is actually finished.
    if (shouldComplete) {
      if (order.table_id) {
        const tbl = localTables.find((t) => t.id === order.table_id);
        if (tbl) {
          tbl.status = 'available';
          tbl.current_order_id = null;
        }
      }
      if (order.hut_id) {
        const hut = localHuts.find((h) => h.id === order.hut_id);
        if (hut) {
          hut.status = 'available';
          hut.current_order_id = null;
        }
      }
    }

    order.events = [
      ...(order.events || []),
      {
        id: `ev-${Date.now()}`,
        order_id: order.id,
        previous_status: prevStatus,
        new_status: order.status,
        actor_role: 'admin',
        reason: shouldComplete ? 'Bill settled and session closed' : 'Payment received (order still in progress)',
        created_at: new Date().toISOString(),
      },
    ];

    const newPayment: Payment = {
      id: `pay-${Date.now()}`,
      order_id: params.orderId,
      amount: params.amount,
      payment_method: params.paymentMethod,
      status: 'completed',
      transaction_reference: params.transactionReference,
      notes: params.notes,
      created_at: new Date().toISOString(),
      verified_at: new Date().toISOString(),
    };
    localPayments.unshift(newPayment);

    saveStorage(STORAGE_KEYS.ORDERS, localOrders);
    saveStorage(STORAGE_KEYS.TABLES, localTables);
    saveStorage(STORAGE_KEYS.HUTS, localHuts);
    saveStorage(STORAGE_KEYS.PAYMENTS, localPayments);
    notifyOrderListeners();
    notifyTableListeners();
    notifyHutListeners();
    return true;
  }
  return false;
}

export const recordPayment = settlePaymentAndCloseSession;

export async function getPayments(): Promise<Payment[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('payments').select('*').order('created_at', { ascending: false });
    if (!error && data) return data as Payment[];
  }
  return [...localPayments];
}

export async function verifyPayment(paymentId: string, status: 'completed' | 'rejected', notes?: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('payments')
      .update({ status, notes, verified_at: new Date().toISOString() })
      .eq('id', paymentId);
    if (!error) return true;
  }
  const idx = localPayments.findIndex((p) => p.id === paymentId);
  if (idx !== -1) {
    localPayments[idx] = { ...localPayments[idx], status, notes, verified_at: new Date().toISOString() };
    saveStorage(STORAGE_KEYS.PAYMENTS, localPayments);
    return true;
  }
  return false;
}

/* ====================================================================
 * RESERVATIONS API
 * ==================================================================== */
export async function getReservations(): Promise<Reservation[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reservations')
      .select('*, table:tables(*), hut:huts(*)')
      .order('reservation_date', { ascending: true });
    if (!error && data) return data as Reservation[];
  }
  return [...localReservations];
}

export async function createReservation(res: Omit<Reservation, 'id' | 'created_at' | 'updated_at' | 'status'>): Promise<Reservation> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reservations')
      .insert({ ...res, status: 'pending' })
      .select('*, table:tables(*), hut:huts(*)')
      .single();
    if (error) {
      throw new Error(error.message);
    }
    if (data) {
      // In-app alert (best effort)
      try {
        await supabase.from('notifications').insert({
          recipient_role: 'admin',
          title: 'New Reservation Request!',
          message: `${res.customer_name} requested a reservation for ${res.party_size} guests on ${res.reservation_date} at ${res.reservation_time}.`,
          type: 'reservation',
          reference_id: data.id,
        });
      } catch (e) {
        console.warn('Reservation notification insert failed:', e);
      }
      return data as Reservation;
    }
  }

  const newRes: Reservation = {
    ...res,
    id: `res-${Date.now()}`,
    status: 'pending',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  localReservations.unshift(newRes);
  saveStorage(STORAGE_KEYS.RESERVATIONS, localReservations);
  notifyReservationListeners();
  return newRes;
}

export async function updateReservationStatus(
  id: string,
  status: ReservationStatus,
  tableId?: string,
  hutId?: string,
  rejectionReason?: string
): Promise<Reservation> {
  const updates: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (rejectionReason !== undefined) updates.rejection_reason = rejectionReason || null;
  if (tableId !== undefined) updates.table_id = tableId || null;
  if (hutId !== undefined) updates.hut_id = hutId || null;

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reservations')
      .update(updates)
      .eq('id', id)
      .select('*, table:tables(*), hut:huts(*)')
      .single();
    if (error) {
      throw new Error(error.message);
    }
    if (data) {
      // In-app notification (best effort, never fail the update)
      try {
        await supabase.from('notifications').insert({
          recipient_role: 'admin',
          title: `Reservation ${status}`,
          message: `Reservation ${id} is now ${status}.`,
          type: 'reservation',
          reference_id: id,
        });
      } catch (e) {
        console.warn('Reservation notification insert failed:', e);
      }
      // Email notification via Edge Function (best effort)
      if (data.customer_email && (status === 'approved' || status === 'confirmed' || status === 'rejected')) {
        const subject = status === 'rejected'
          ? 'Your Bamboo Bites Reservation Update'
          : 'Your Bamboo Bites Reservation Has Been Confirmed';
        const html = `<p>Dear ${data.customer_name},</p>
<p>Your reservation (${id}) on ${data.reservation_date} at ${data.reservation_time} is ${status}.</p>
${status === 'rejected' ? `<p>Reason: ${rejectionReason || 'Not available'}.</p>` : `<p>Assigned table/hut: ${data.table?.table_number || data.hut?.hut_number || data.hut?.name || 'TBA'}.</p><p>Party size: ${data.party_size}.</p>`}
<p>Contact us for assistance.</p>`;
        try {
          await supabase.functions.invoke('send-reservation-email', {
            body: { to: data.customer_email, subject, html },
          });
        } catch (e) {
          console.warn('Email invocation failed:', e);
        }
      }
      return data as Reservation;
    }
  }

  const idx = localReservations.findIndex((r) => r.id === id);
  if (idx !== -1) {
    localReservations[idx] = {
      ...localReservations[idx],
      status,
      table_id: tableId || localReservations[idx].table_id,
      hut_id: hutId || localReservations[idx].hut_id,
      rejection_reason: rejectionReason ?? localReservations[idx].rejection_reason,
      updated_at: new Date().toISOString(),
    };
    saveStorage(STORAGE_KEYS.RESERVATIONS, localReservations);
    notifyReservationListeners();
    return localReservations[idx];
  }
  throw new Error('Reservation not found');
}

/* ====================================================================
 * SERVICE REQUESTS (Call Waiter / Bill) API
 * ==================================================================== */
export async function getServiceRequests(): Promise<ServiceRequest[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('service_requests')
      .select('*, table:tables(*), hut:huts(*)')
      .order('created_at', { ascending: false });
    if (!error && data) return data as ServiceRequest[];
  }
  return [...localRequests];
}

export async function callWaiter(params: {
  tableId?: string | null;
  hutId?: string | null;
  notes?: string;
}): Promise<ServiceRequest> {
  const resolvedTableId = params.tableId || null;
  const resolvedHutId = params.hutId || null;

  if (isSupabaseConfigured && supabase) {
    // Prevent duplicate active waiter requests for the same seating
    const { data: existing } = await supabase
      .from('service_requests')
      .select('*, table:tables(*), hut:huts(*)')
      .eq('request_type', 'call_waiter')
      .in('status', ['pending', 'acknowledged', 'in_progress'])
      .or(`table_id.eq.${resolvedTableId || '00000000-0000-0000-0000-000000000000'},hut_id.eq.${resolvedHutId || '00000000-0000-0000-0000-000000000000'}`)
      .limit(1);
    if (existing && existing.length > 0) {
      playOrderBellChime();
      return existing[0] as ServiceRequest;
    }

    const { data, error } = await supabase
      .from('service_requests')
      .insert({
        table_id: resolvedTableId || null,
        hut_id: resolvedHutId || null,
        request_type: 'call_waiter',
        notes: params.notes || 'Customer requested waiter assistance',
        status: 'pending',
      })
      .select('*, table:tables(*), hut:huts(*)')
      .single();
    if (!error && data) {
      try {
        await supabase.from('notifications').insert({
          recipient_role: 'admin',
          title: 'Waiter Requested',
          message: `Waiter called for ${data.table?.table_number || data.hut?.hut_number || data.hut?.name || 'seating'}.`,
          type: 'service',
          reference_id: data.id,
        });
      } catch (e) {
        console.warn('Waiter notification insert failed:', e);
      }
      playOrderBellChime();
      return data as ServiceRequest;
    }
  }

  const tableObj = localTables.find((t) => t.id === resolvedTableId) || null;
  const hutObj = localHuts.find((h) => h.id === resolvedHutId) || null;

  const newReq: ServiceRequest = {
    id: `req-${Date.now()}`,
    table_id: resolvedTableId || undefined,
    hut_id: resolvedHutId || undefined,
    request_type: 'call_waiter',
    status: 'pending',
    notes: params.notes || 'Customer called waiter',
    created_at: new Date().toISOString(),
    table: tableObj,
    hut: hutObj,
  };
  localRequests.unshift(newReq);
  saveStorage(STORAGE_KEYS.REQUESTS, localRequests);
  notifyRequestListeners();
  playOrderBellChime();
  return newReq;
}

export async function requestBill(params: {
  tableId?: string | null;
  hutId?: string | null;
  orderId?: string | null;
}): Promise<ServiceRequest> {
  const resolvedTableId = params.tableId || null;
  const resolvedHutId = params.hutId || null;

  if (isSupabaseConfigured && supabase) {
    // Prevent duplicate active bill requests
    const { data: existing } = await supabase
      .from('service_requests')
      .select('*, table:tables(*), hut:huts(*)')
      .eq('request_type', 'request_bill')
      .in('status', ['pending', 'acknowledged', 'in_progress'])
      .or(`table_id.eq.${resolvedTableId || '00000000-0000-0000-0000-000000000000'},hut_id.eq.${resolvedHutId || '00000000-0000-0000-0000-000000000000'}`)
      .limit(1);
    if (existing && existing.length > 0) {
      playOrderBellChime();
      return existing[0] as ServiceRequest;
    }

    const { data, error } = await supabase
      .from('service_requests')
      .insert({
        table_id: resolvedTableId || null,
        hut_id: resolvedHutId || null,
        order_id: params.orderId || null,
        request_type: 'request_bill',
        notes: 'Customer requested dining bill',
        status: 'pending',
      })
      .select('*, table:tables(*), hut:huts(*)')
      .single();
    if (!error && data) {
      try {
        await supabase.from('notifications').insert({
          recipient_role: 'admin',
          title: 'Bill Requested',
          message: `Bill requested for ${data.table?.table_number || data.hut?.hut_number || data.hut?.name || 'seating'}.`,
          type: 'service',
          reference_id: data.id,
        });
      } catch (e) {
        console.warn('Bill notification insert failed:', e);
      }
      playOrderBellChime();
      return data as ServiceRequest;
    }
  }

  const tableObj = localTables.find((t) => t.id === resolvedTableId) || null;
  const hutObj = localHuts.find((h) => h.id === resolvedHutId) || null;

  const newReq: ServiceRequest = {
    id: `req-${Date.now()}`,
    table_id: resolvedTableId || undefined,
    hut_id: resolvedHutId || undefined,
    order_id: params.orderId || undefined,
    request_type: 'request_bill',
    status: 'pending',
    notes: 'Customer requested bill',
    created_at: new Date().toISOString(),
    table: tableObj,
    hut: hutObj,
  };
  localRequests.unshift(newReq);
  saveStorage(STORAGE_KEYS.REQUESTS, localRequests);
  notifyRequestListeners();
  playOrderBellChime();
  return newReq;
}

export async function createServiceRequest(
  resourceId: string,
  requestType: ServiceRequestType,
  notes?: string,
  orderId?: string,
  resourceKind?: 'table' | 'hut'
): Promise<ServiceRequest> {
  // Resolve whether resourceId is a table or a hut. Verify against the DB in
  // Supabase mode so a wrong hint from the UI cannot mis-route the request.
  let kind: 'table' | 'hut' | undefined;
  if (localTables.some((t) => t.id === resourceId)) kind = 'table';
  else if (localHuts.some((h) => h.id === resourceId)) kind = 'hut';
  else if (isSupabaseConfigured && supabase) {
    const { data: hut } = await supabase.from('huts').select('id').eq('id', resourceId).maybeSingle();
    if (hut) kind = 'hut';
    else {
      const { data: tbl } = await supabase.from('tables').select('id').eq('id', resourceId).maybeSingle();
      if (tbl) kind = 'table';
    }
  }
  // Honour an explicit hint only if it matches the resolved kind.
  if (resourceKind && (kind === undefined || kind === resourceKind)) {
    kind = resourceKind;
  }
  if (!kind) kind = resourceKind || 'hut';
  const params = kind === 'table'
    ? { tableId: resourceId, orderId }
    : { hutId: resourceId, orderId };

  if (requestType === 'request_bill') {
    return requestBill(params);
  }
  return callWaiter({ ...params, notes });
}

export async function acknowledgeServiceRequest(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('service_requests')
      .update({ status: 'in_progress', acknowledged_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) return true;
  }
  const idx = localRequests.findIndex((r) => r.id === id);
  if (idx !== -1) {
    localRequests[idx] = {
      ...localRequests[idx],
      status: 'in_progress',
      acknowledged_at: new Date().toISOString(),
    };
    saveStorage(STORAGE_KEYS.REQUESTS, localRequests);
    notifyRequestListeners();
    return true;
  }
  return false;
}

export async function resolveServiceRequest(id: string, status: string = 'completed'): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('service_requests')
      .update({ status, resolved_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) return true;
  }
  const idx = localRequests.findIndex((r) => r.id === id);
  if (idx !== -1) {
    localRequests[idx] = { ...localRequests[idx], status: 'completed', resolved_at: new Date().toISOString() };
    saveStorage(STORAGE_KEYS.REQUESTS, localRequests);
    notifyRequestListeners();
    return true;
  }
  return false;
}

/* ====================================================================
 * NOTIFICATIONS API
 * ==================================================================== */
export async function getNotifications(): Promise<AppNotification[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    if (!error && data) return data as AppNotification[];
  }
  return [...localNotifications];
}

export async function markNotificationRead(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  }
  const idx = localNotifications.findIndex((n) => n.id === id);
  if (idx !== -1) {
    localNotifications[idx].is_read = true;
    saveStorage(STORAGE_KEYS.NOTIFICATIONS, localNotifications);
    notifyNotificationListeners();
    return true;
  }
  return false;
}

/* ====================================================================
 * STAFF & PROFILES API
 * ==================================================================== */
export async function getStaffProfiles(): Promise<Profile[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: true });
    if (!error && data) return data as Profile[];
  }
  return [...localStaff];
}

export async function updateStaffProfile(id: string, updates: Partial<Profile>): Promise<Profile> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('profiles').update(updates).eq('id', id).select().single();
    if (!error && data) return data as Profile;
  }
  const idx = localStaff.findIndex((s) => s.id === id);
  if (idx !== -1) {
    localStaff[idx] = { ...localStaff[idx], ...updates, updated_at: new Date().toISOString() };
    saveStorage(STORAGE_KEYS.STAFF, localStaff);
    return localStaff[idx];
  }
  throw new Error('Staff not found');
}

export async function inviteStaff(staff: {
  full_name: string;
  role: UserRole;
  phone?: string;
  email?: string;
  password?: string;
}): Promise<Profile> {
  // Supabase mode: create a real auth account so the staff member can sign in,
  // then assign the requested role to their profile. Restore the admin session
  // afterwards because signUp auto-signs-in the new user.
  if (isSupabaseConfigured && supabase) {
    if (!staff.email) {
      throw new Error('Email is required to invite a staff member.');
    }
    const tempPassword = staff.password || `Bamboo-${Math.random().toString(36).slice(2, 10)}!`;

    // Save current (admin) session so we can restore it after signUp.
    const { data: sessionData } = await supabase.auth.getSession();
    const adminSession = sessionData?.session ?? null;

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: staff.email.trim(),
      password: tempPassword,
      options: {
        data: {
          full_name: staff.full_name.trim(),
          phone: staff.phone?.trim(),
        },
      },
    });

    if (signUpError) {
      // Restore admin session just in case.
      if (adminSession) {
        await supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token,
        });
      }
      throw new Error(signUpError.message);
    }

    const newUserId = signUpData?.user?.id;
    if (!newUserId) {
      throw new Error('Failed to create staff account.');
    }

    // Assign role to the auto-created profile (admin has full access).
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .update({
        full_name: staff.full_name.trim(),
        role: staff.role,
        phone: staff.phone?.trim() || null,
        is_active: true,
      })
      .eq('id', newUserId)
      .select()
      .single();

    // Restore admin session.
    if (adminSession) {
      await supabase.auth.setSession({
        access_token: adminSession.access_token,
        refresh_token: adminSession.refresh_token,
      });
    }

    if (profileError) {
      throw new Error(profileError.message);
    }

    const profile = (profileData as Profile) || ({
      id: newUserId,
      full_name: staff.full_name.trim(),
      role: staff.role,
      phone: staff.phone?.trim(),
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as Profile);

    // Attach temp password so the UI can show it to the admin.
    (profile as any)._tempPassword = tempPassword;
    return profile;
  }

  const newStaff: Profile = {
    id: `staff-${Date.now()}`,
    full_name: staff.full_name,
    role: staff.role,
    phone: staff.phone,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  localStaff.push(newStaff);
  saveStorage(STORAGE_KEYS.STAFF, localStaff);
  return newStaff;
}

/* ====================================================================
 * REALTIME SUBSCRIPTIONS
 * ==================================================================== */
export function subscribeToOrderById(orderId: string, callback: () => void): () => void {
  if (!isSupabaseConfigured || !supabase || !orderId) return () => {};
  let channel: RealtimeChannel | null = null;
  try {
    channel = supabase
      .channel(`order-track-${orderId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` }, () => {
        try { callback(); } catch { /* ignore */ }
      })
      .subscribe();
  } catch {
    // ignore subscription errors; polling fallback covers updates
  }
  return () => {
    if (channel && supabase) {
      try { supabase.removeChannel(channel); } catch { /* ignore */ }
    }
  };
}

export function subscribeToOrders(callback: Listener<Order[]>): () => void {
  orderListeners.add(callback);
  let channel: RealtimeChannel | null = null;
  if (isSupabaseConfigured && supabase) {
    channel = supabase
      .channel('public:orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, async () => {
        const fresh = await getLiveOrders();
        callback(fresh);
      })
      .subscribe();
  }
  return () => {
    orderListeners.delete(callback);
    if (channel && supabase) supabase.removeChannel(channel);
  };
}

export function subscribeToTables(callback: Listener<Table[]>): () => void {
  tableListeners.add(callback);
  let channel: RealtimeChannel | null = null;
  if (isSupabaseConfigured && supabase) {
    channel = supabase
      .channel('public:tables')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tables' }, async () => {
        const fresh = await getTables();
        callback(fresh);
      })
      .subscribe();
  }
  return () => {
    tableListeners.delete(callback);
    if (channel && supabase) supabase.removeChannel(channel);
  };
}

export function subscribeToHuts(callback: Listener<Hut[]>): () => void {
  hutListeners.add(callback);
  let channel: RealtimeChannel | null = null;
  if (isSupabaseConfigured && supabase) {
    channel = supabase
      .channel('public:huts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'huts' }, async () => {
        const fresh = await getHuts();
        callback(fresh);
      })
      .subscribe();
  }
  return () => {
    hutListeners.delete(callback);
    if (channel && supabase) supabase.removeChannel(channel);
  };
}

export function subscribeToServiceRequests(callback: Listener<ServiceRequest[]>): () => void {
  requestListeners.add(callback);
  let channel: RealtimeChannel | null = null;
  if (isSupabaseConfigured && supabase) {
    channel = supabase
      .channel('public:service_requests')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, async () => {
        const fresh = await getServiceRequests();
        callback(fresh);
      })
      .subscribe();
  }
  return () => {
    requestListeners.delete(callback);
    if (channel && supabase) supabase.removeChannel(channel);
  };
}

export function subscribeToReservations(callback: Listener<Reservation[]>): () => void {
  reservationListeners.add(callback);
  let channel: RealtimeChannel | null = null;
  if (isSupabaseConfigured && supabase) {
    channel = supabase
      .channel('public:reservations')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations' }, async () => {
        const fresh = await getReservations();
        callback(fresh);
      })
      .subscribe();
  }
  return () => {
    reservationListeners.delete(callback);
    if (channel && supabase) supabase.removeChannel(channel);
  };
}
