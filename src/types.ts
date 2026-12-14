export type FoodCategory =
  | 'Rice & Mains'
  | 'Soups & Swallows'
  | 'Small Chops & Pastries'
  | 'Shawarma & Grills'
  | 'Cakes & Sweet Treats';

export const FOOD_CATEGORIES: readonly FoodCategory[] = [
  'Rice & Mains',
  'Soups & Swallows',
  'Small Chops & Pastries',
  'Shawarma & Grills',
  'Cakes & Sweet Treats',
] as const;

export interface FoodPortion {
  id: string;
  label: string;
  servings: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: FoodCategory;
  description: string;
  imageUrl: string;
  available: boolean;
  featured: boolean;
  prepTime: string;
  portions: FoodPortion[];
}

export interface DeliveryZone {
  id: string;
  location: string;
  fee: number;
  estimatedWindow: string;
  active: boolean;
}

export type OrderStatus =
  | 'Order Received'
  | 'Order Confirmed'
  | 'Preparing Your Food'
  | 'Ready for Dispatch'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Rejected';

export const ORDER_TRACKING_STEPS: readonly OrderStatus[] = [
  'Order Received',
  'Order Confirmed',
  'Preparing Your Food',
  'Ready for Dispatch',
  'Out for Delivery',
  'Delivered',
] as const;

export type AdminDecision = 'pending' | 'accepted' | 'rejected';

export type PaymentStatus = 'Pending' | 'Paid (Paystack)' | 'Confirmed';

export type FulfillmentType = 'delivery' | 'pickup';

export interface OrderItem {
  menuItemId: string;
  name: string;
  imageUrl: string;
  portionId: string;
  portionLabel: string;
  unitPrice: number;
  quantity: number;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  customerName: string;
  phone: string;
  email: string;
  fulfillmentType: FulfillmentType;
  deliveryZoneId: string;
  deliveryLocation: string;
  deliveryAddress: string;
  preferredDate: string;
  preferredTime: string;
  instructions: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  adminDecision: AdminDecision;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  paystackMode: 'live' | 'test';
  statusHistory: StatusHistoryEntry[];
}

export interface CartItem {
  menuItemId: string;
  name: string;
  imageUrl: string;
  portionId: string;
  portionLabel: string;
  unitPrice: number;
  quantity: number;
}

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}
