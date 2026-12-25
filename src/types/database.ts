export type UserRole = 'admin' | 'waiter' | 'kitchen' | 'customer';

export type ResourceStatus =
  | 'available'
  | 'reserved'
  | 'occupied_waiting'
  | 'occupied_ordered'
  | 'occupied_preparing'
  | 'occupied_served'
  | 'occupied_bill_pending'
  | 'payment_pending'
  | 'cleaning'
  // Backward compatibility:
  | 'free'
  | 'occupied';

export type HutStatus = ResourceStatus;
export type TableStatus = ResourceStatus;

export type OrderStatus =
  | 'pending'
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export type ServiceRequestType =
  | 'call_waiter'
  | 'request_bill'
  | 'water_refill'
  | 'clean_table';

export type ServiceRequestStatus =
  | 'pending'
  | 'acknowledged'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'bank_transfer'
  | 'easypaisa'
  | 'jazzcash'
  | 'easypaisa_jazzcash'
  | 'other';

export type PaymentStatus =
  | 'pending_verification'
  | 'completed'
  | 'rejected'
  | 'pending'
  | 'refunded';

export type ReservationStatus =
  | 'pending'
  | 'approved'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'seated'
  | 'completed';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SeatingArea {
  id: string;
  name: string;
  name_ur?: string;
  description?: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Table {
  id: string;
  table_number: string;
  name?: string;
  code: string;
  capacity: number;
  area_id?: string | null;
  status: ResourceStatus;
  current_order_id?: string | null;
  location_note?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  area?: SeatingArea;
}

export interface Hut {
  id: string;
  hut_number?: string;
  table_number?: string;
  name: string;
  name_ur?: string;
  code: string;
  capacity: number;
  area_id?: string | null;
  image_url?: string | null;
  status: ResourceStatus;
  current_order_id?: string | null;
  location_note?: string;
  is_active?: boolean;
  created_at: string;
  updated_at: string;
  area?: SeatingArea;
}

// Backward compatibility alias:
export type HutTable = Hut;

export interface Category {
  id: string;
  name: string;
  name_ur?: string;
  description?: string;
  image_url?: string | null;
  display_order: number;
  is_active: boolean;
  is_archived?: boolean;
  created_at: string;
  updated_at?: string;
}

export type MenuCategory = Category;

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  display_order: number;
  created_at?: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  name_ur?: string;
  price_delta: number;
  is_default: boolean;
  created_at?: string;
}

export interface ProductAddon {
  id: string;
  product_id: string;
  name: string;
  name_ur?: string;
  price_delta: number;
  is_available: boolean;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  name_ur?: string;
  description?: string;
  description_ur?: string;
  price: number;
  image_url?: string | null;
  is_available: boolean;
  is_archived?: boolean;
  is_featured: boolean;
  is_popular: boolean;
  is_veg: boolean;
  spice_level: number; // 0 to 3
  prep_time_minutes: number;
  kitchen_station?: string;
  display_order: number;
  created_at: string;
  updated_at: string;
  category?: Category;
  images?: ProductImage[];
  variants?: ProductVariant[];
  addons?: ProductAddon[];
}

export type MenuItem = Product;

export interface ItemOption {
  id: string;
  item_id: string;
  group_name: string;
  group_name_ur?: string;
  name: string;
  name_ur?: string;
  price_delta: number;
  is_required: boolean;
  created_at: string;
}

export interface OrderItemOptionSnapshot {
  option_id?: string;
  group_name?: string;
  name: string;
  price_delta: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id?: string | null;
  item_id?: string | null; // backward compatibility
  name_snapshot: string;
  unit_price_snapshot: number;
  quantity: number;
  variant_snapshot?: {
    id?: string;
    name?: string;
    price_delta?: number;
  } | Record<string, unknown>;
  addons_snapshot?: OrderItemOptionSnapshot[];
  options_snapshot?: OrderItemOptionSnapshot[]; // backward compatibility
  notes?: string;
  item_total: number;
  created_at: string;
}

export interface OrderEvent {
  id: string;
  order_id: string;
  previous_status?: OrderStatus | null;
  new_status: OrderStatus;
  changed_by?: string | null;
  actor_role: string;
  reason?: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: number;
  table_id?: string | null;
  hut_id?: string | null;
  session_id?: string | null;
  status: OrderStatus;
  order_token: string;
  order_type: 'dine_in' | 'takeaway' | 'delivery';
  customer_name?: string;
  customer_phone?: string;
  notes?: string;
  rejection_reason?: string;
  cancellation_reason?: string;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  service_charge_rate: number;
  service_charge_amount: number;
  discount_amount: number;
  total: number;
  is_paid: boolean;
  created_at: string;
  updated_at: string;
  // Joined relation fields for convenience
  table?: Table | HutTable | null;
  hut?: Hut | null;
  items?: OrderItem[];
  events?: OrderEvent[];
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  proof_image_url?: string | null;
  transaction_reference?: string | null;
  received_by?: string | null;
  notes?: string | null;
  created_at: string;
  verified_at?: string | null;
}

export interface ServiceRequest {
  id: string;
  table_id?: string | null;
  hut_id?: string | null;
  order_id?: string | null;
  request_type: ServiceRequestType;
  status: ServiceRequestStatus;
  notes?: string | null;
  resolved_by?: string | null;
  acknowledged_by?: string | null;
  acknowledged_at?: string | null;
  created_at: string;
  resolved_at?: string | null;
  table?: Table | HutTable | null;
  hut?: Hut | null;
}

export interface Reservation {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  party_size: number;
  reservation_date: string;
  reservation_time: string;
  table_id?: string | null;
  hut_id?: string | null;
  seating_preference: 'hut' | 'table' | 'any';
  special_requests?: string | null;
  status: ReservationStatus;
  rejection_reason?: string | null;
  created_at: string;
  updated_at: string;
  table?: Table | null;
  hut?: Hut | null;
}

export interface AppNotification {
  id: string;
  recipient_role: string;
  title: string;
  message: string;
  type: 'order' | 'reservation' | 'service' | 'payment' | 'system';
  reference_id?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface RestaurantSettings {
  id: number;
  restaurant_name: string;
  restaurant_name_ur: string;
  logo_url?: string | null;
  currency: string;
  currency_symbol: string;
  tax_percentage: number;
  service_charge_percentage: number;
  opening_time: string;
  closing_time: string;
  is_open?: boolean;
  is_ordering_enabled: boolean;
  is_dinein_enabled: boolean;
  is_takeaway_enabled: boolean;
  is_delivery_enabled: boolean;
  is_reservations_enabled: boolean;
  contact_phone?: string | null;
  address?: string | null;
  updated_at: string;
}
