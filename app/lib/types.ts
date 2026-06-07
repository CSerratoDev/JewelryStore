// ── Catalog Types (populated from SSG) ───────────────────────────────────

export interface ProductImage {
  id: string;
  url: string;
  altText: string;
  sortOrder: number;
}

export interface Inventory {
  stockQuantity: number;
  reserved: number;
  availableQuantity: number;    // computed: stockQuantity - reserved
}

export interface Variant {
  id: string;
  sku: string;
  material: string;
  size: string | null;
  priceDelta: number;
  inventory: Inventory;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  description: string;
  basePrice: number;
  images: ProductImage[];
  variants: Variant[];
}

// ── Cart / Checkout Types ────────────────────────────────────────────────

export interface CartItem {
  variantId: string;
  quantity: number;
  // Denormalised for display
  productTitle: string;
  variantLabel: string;        // e.g. "14k Yellow Gold — Size 7"
  unitPrice: number;
  imageUrl: string;
}

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface InitiateOrderPayload {
  items: { variantId: string; quantity: number }[];
  customerEmail: string;
  customerName: string;
  shippingAddress: ShippingAddress;
}

export interface InitiateOrderResponse {
  success: boolean;
  data: {
    orderId: string;
    clientSecret: string;
  };
}

// ── Live Inventory Check ─────────────────────────────────────────────────

export interface InventoryCheckResponse {
  variantId: string;
  availableQuantity: number;
}