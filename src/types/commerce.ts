export interface ProductVariant {
  id: string;
  name: string;
  colorHex?: string;
  switchType?: string;
  priceDelta?: number;
  imageUrl?: string;
}

export interface ProductHighlight {
  title: string;
  description: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface SeckillMeta {
  id: number;
  seckillPrice: number;
  mysqlStock: number;
  liveStock: number;
  localSoldOut: boolean;
  startTime: string;
  endTime: string;
  phase: 'UPCOMING' | 'ACTIVE' | 'ENDED' | 'DISABLED';
}

export interface CatalogProduct {
  id: number;
  name: string;
  description: string;
  originalPrice: number;
  currentPrice: number;
  effectivePrice: number;
  stock: number;
  availableStock: number;
  imageUrl: string;
  status: number;
  brand: string;
  categoryKey: string;
  categoryName: string;
  subtitle: string;
  keySpec: string;
  switchType: string;
  connectivity: string;
  colorway: string;
  isNew: boolean;
  isFeatured: boolean;
  isFlagshipDark: boolean;
  sortOrder: number;
  warrantyNote: string;
  gallery: string[];
  variants: ProductVariant[];
  highlights: ProductHighlight[];
  scenarios: ProductHighlight[];
  specs: ProductSpec[];
  packageList: string[];
  isSeckill: boolean;
  seckill: SeckillMeta | null;
  relatedProducts?: CatalogProduct[];
}

export interface DeskSetup {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  curatorNote: string;
  coverImage: string;
  tag: string;
  products: CatalogProduct[];
  bundlePrice: number;
}

export interface FilterFacets {
  categories: { key: string; name: string }[];
  brands: string[];
  switchTypes: string[];
  connectivities: string[];
  colorways: string[];
  minPrice: number;
  maxPrice: number;
}

export interface UserProfile {
  id: number;
  username: string;
  email?: string;
  phone?: string;
  status?: number;
  createTime?: string;
}

export interface OrderDTO {
  id: number;
  orderNo: string;
  userId: number;
  productId: number;
  productName: string;
  seckillId?: number | null;
  quantity: number;
  totalAmount: number;
  orderStatus: number;
  orderStatusDesc: string;
  createTime: string;
}

export interface AfterSaleRecord {
  order_no: string;
  state: 'PENDING' | 'REFUNDED' | 'REJECTED' | 'CANCELLED';
  amount?: number;
  reason?: string;
  submitted_at?: string;
  updated_at?: string;
  user_id?: number;
}

export interface PendingReviewItem {
  order_no: string;
  user_id: number;
  amount: number;
  reason: string;
  state: string;
  submitted_at?: string;
  updated_at?: string;
}

export interface SubscriptionItem {
  activityId: string;
  on_start: number | boolean;
  restock: number | boolean;
}

export interface NotificationItem {
  id: number;
  content: string;
  kind: string;
  created: string;
}

export interface BagItem {
  key: string;
  productId: number;
  name: string;
  subtitle: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  variantId?: string;
  variantName?: string;
}

export interface AdminDashboardData {
  kpi: {
    totalOrders: number;
    pendingOrders: number;
    paidOrders: number;
    cancelledOrders: number;
    completedOrders: number;
    refundedOrders: number;
    gmv: number;
    pendingAfterSales: number;
    pendingCompensations: number;
    totalProducts: number;
    activeProducts: number;
    lowStockProducts: number;
  };
  dailyTrend: { day: string; orders: number; revenue: number }[];
  seckillHealth: AdminSeckillItem[];
  scopes: string[];
}

export interface AdminSeckillItem {
  id: number;
  productId: number;
  productName: string;
  productImage: string;
  originalPrice: number;
  seckillPrice: number;
  mysqlStock: number;
  redisStock: number | null;
  buyerCount: number;
  localSoldOut: boolean;
  startTime: string;
  endTime: string;
  status: number;
  phase: string;
}

export interface AdminOrderRow {
  id: number;
  orderNo: string;
  userId: number;
  username?: string;
  productId: number;
  productName?: string;
  productImage?: string;
  seckillId?: number | null;
  quantity: number;
  totalAmount: number;
  orderStatus: number;
  paymentTime?: string | null;
  createTime: string;
}

export interface AdminAfterSaleRow {
  orderNo: string;
  userId: number;
  username?: string;
  productName?: string;
  amount: number;
  reason: string;
  state: 'PENDING' | 'REFUNDED' | 'REJECTED' | 'CANCELLED';
  reviewer?: number | null;
  submittedAt?: string;
  updatedAt?: string;
}

export interface AdminRiskData {
  compensations: {
    id: number;
    orderNo: string;
    paymentTxId: string;
    amount: number;
    reason: string;
    status: number;
    createTime: string;
  }[];
  dispatchGuards: {
    orderNo: string;
    userId: number;
    seckillId: number | null;
    quantity: number;
    state: string;
    rollbackCompleted: number;
    updateTime: string;
  }[];
  refundRecords: {
    refundId: string;
    orderNo: string;
    refundRequestId: string;
    amount: number;
    reason: string;
    operatorName: string;
    createTime: string;
  }[];
}
