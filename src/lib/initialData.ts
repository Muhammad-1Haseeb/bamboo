import {
  HutTable,
  MenuCategory,
  MenuItem,
  ItemOption,
  RestaurantSettings,
  Profile,
  Order,
  ServiceRequest,
  Reservation,
  Table,
  Hut,
} from '../types/database';

export const INITIAL_SETTINGS: RestaurantSettings = {
  id: 1,
  restaurant_name: 'Bamboo Bites',
  restaurant_name_ur: ' ',
  logo_url: null,
  currency: 'PKR',
  currency_symbol: 'Rs.',
  tax_percentage: 0.0,
  service_charge_percentage: 0.0,
  opening_time: '12:00 PM',
  closing_time: '01:00 AM',
  is_open: true,
  is_ordering_enabled: true,
  is_dinein_enabled: true,
  is_takeaway_enabled: true,
  is_delivery_enabled: false,
  is_reservations_enabled: true,
  contact_phone: '+92 300 1234567',
  address: 'Bamboo Grove Dining Lawn, Off Ring Road Phase 6, Lahore',
  updated_at: new Date().toISOString(),
};

// Pure empty states: The restaurant owner/admin creates all real operational records!
export const INITIAL_TABLES: Table[] = [];
export const INITIAL_HUTS: Hut[] = [];
export const INITIAL_HUT_TABLES: HutTable[] = [];
export const INITIAL_CATEGORIES: MenuCategory[] = [];
export const INITIAL_MENU_ITEMS: MenuItem[] = [];
export const INITIAL_OPTIONS: ItemOption[] = [];
export const INITIAL_ORDERS: Order[] = [];
export const INITIAL_SERVICE_REQUESTS: ServiceRequest[] = [];
export const INITIAL_RESERVATIONS: Reservation[] = [];
export const INITIAL_STAFF: Profile[] = [];
