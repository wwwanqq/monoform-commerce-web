import type {
  AdminAfterSaleRow,
  AdminDashboardData,
  AdminOrderRow,
  AdminRiskData,
  AdminSeckillItem,
  AfterSaleRecord,
  CatalogProduct,
  DeskSetup,
  FilterFacets,
  NotificationItem,
  OrderDTO,
  PendingReviewItem,
  SubscriptionItem,
  UserProfile,
} from '../types/commerce';

export const TRADE_BASE = '/api/trade';
export const SUPPORT_BASE = '/api/support';

export class ApiError extends Error {
  status: number;
  code?: number;

  constructor(message: string, status = 400, code?: number) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let tokenGetter: () => string | null = () => null;
let onUnauthorized: () => void = () => {};

export function bindAuthBridge(getToken: () => string | null, handleUnauthorized: () => void) {
  tokenGetter = getToken;
  onUnauthorized = handleUnauthorized;
}

function tradeHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const token = tokenGetter();
  if (token) {
    headers['X-Auth-Token'] = token;
  }
  return headers;
}

function supportHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const token = tokenGetter();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function tradeRequest<T>(path: string, init: RequestInit = {}, unwrapResult = true): Promise<T> {
  const res = await fetch(`${TRADE_BASE}${path}`, {
    ...init,
    headers: tradeHeaders((init.headers as Record<string, string>) || {}),
  });

  if (res.status === 401) {
    onUnauthorized();
    throw new ApiError('请先登录您的账户', 401);
  }
  if (res.status === 403) {
    throw new ApiError('权限不足，无法执行此操作', 403);
  }

  const text = await res.text();
  const payload = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const msg = payload?.message || payload?.detail || `请求失败 (${res.status})`;
    throw new ApiError(msg, res.status, payload?.code);
  }

  if (unwrapResult && payload && typeof payload === 'object' && 'code' in payload) {
    if (payload.code !== 0) {
      if (payload.code === 1002 || payload.code === 401) {
        onUnauthorized();
      }
      throw new ApiError(payload.message || '操作未成功', res.status, payload.code);
    }
    return payload.data as T;
  }
  return payload as T;
}

async function supportRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SUPPORT_BASE}${path}`, {
    ...init,
    headers: supportHeaders((init.headers as Record<string, string>) || {}),
  });

  if (res.status === 401) {
    onUnauthorized();
    throw new ApiError('会话已过期，请重新登录', 401);
  }
  if (res.status === 403) {
    throw new ApiError('当前账户无权执行此审核操作', 403);
  }

  const text = await res.text();
  const payload = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const msg = payload?.detail || payload?.message || `服务请求失败 (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return payload as T;
}

// ==================== Storefront Public Catalog ====================

export interface CatalogQueryParams {
  keyword?: string;
  category?: string;
  brand?: string;
  switchType?: string;
  connectivity?: string;
  colorway?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  onlyNew?: boolean;
  onlyFeatured?: boolean;
  onlySeckill?: boolean;
  sort?: string;
}

export const storeApi = {
  getCatalog(params: CatalogQueryParams = {}): Promise<CatalogProduct[]> {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return tradeRequest<CatalogProduct[]>(`/store/catalog${suffix}`);
  },

  getProductDetail(productId: number): Promise<CatalogProduct> {
    return tradeRequest<CatalogProduct>(`/store/catalog/${productId}`);
  },

  getDeskSetups(): Promise<DeskSetup[]> {
    return tradeRequest<DeskSetup[]>('/store/setups');
  },

  getFilterFacets(): Promise<FilterFacets> {
    return tradeRequest<FilterFacets>('/store/filters');
  },
};

// ==================== Auth & User ====================

export const authApi = {
  login(username: string, password: string): Promise<string> {
    const body = new URLSearchParams({ username, password });
    return tradeRequest<string>('/user/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  },

  register(payload: { username: string; password: string; email?: string; phone?: string }): Promise<number> {
    return tradeRequest<number>('/user/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<void> {
    return tradeRequest<void>('/user/logout', { method: 'POST' });
  },

  getUserInfo(): Promise<UserProfile> {
    return tradeRequest<UserProfile>('/user/info');
  },

  getSession(): Promise<{ sub: string; scopes: string[] }> {
    return tradeRequest<{ sub: string; scopes: string[] }>('/user/session', {}, false);
  },
};

// ==================== Orders, Seckill, Subscriptions, After-Sale ====================

export const orderApi = {
  createNormalOrder(productId: number, quantity: number): Promise<OrderDTO> {
    return tradeRequest<OrderDTO>('/order/normal/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity }),
    });
  },

  executeSeckill(seckillId: number, quantity = 1): Promise<string> {
    return tradeRequest<string>('/product/seckill/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seckillId, quantity }),
    });
  },

  getSeckillResult(orderNo: string): Promise<{ status: 'PENDING' | 'SUCCESS' | 'FAILED' }> {
    return tradeRequest<{ status: 'PENDING' | 'SUCCESS' | 'FAILED' }>(
      `/order/result/${encodeURIComponent(orderNo)}`,
      {},
      false
    );
  },

  getOrderListCursor(params: {
    status?: number;
    cursorCreateTime?: string;
    cursorId?: number;
    pageSize?: number;
  } = {}): Promise<OrderDTO[]> {
    const qs = new URLSearchParams();
    if (params.status !== undefined) qs.set('status', String(params.status));
    if (params.cursorCreateTime) qs.set('cursorCreateTime', params.cursorCreateTime);
    if (params.cursorId !== undefined) qs.set('cursorId', String(params.cursorId));
    qs.set('pageSize', String(params.pageSize ?? 20));
    return tradeRequest<OrderDTO[]>(`/order/list/cursor?${qs.toString()}`);
  },

  getOrderByNo(orderNo: string): Promise<OrderDTO> {
    return tradeRequest<OrderDTO>(`/order/detail/no/${encodeURIComponent(orderNo)}`);
  },

  payOrder(orderId: number): Promise<void> {
    return tradeRequest<void>(`/order/pay/${orderId}`, { method: 'POST' });
  },

  cancelOrder(orderId: number): Promise<void> {
    return tradeRequest<void>(`/order/cancel/${orderId}`, { method: 'POST' });
  },

  getAfterSales(period: 'recent' | 'pending' | 'today' | 'yesterday' = 'recent'): Promise<AfterSaleRecord[]> {
    return tradeRequest<AfterSaleRecord[]>(`/order/after-sale?period=${period}`, {}, false);
  },

  applyAfterSale(orderNo: string, reason: string): Promise<AfterSaleRecord> {
    const body = new URLSearchParams({ reason });
    return tradeRequest<AfterSaleRecord>(
      `/order/after-sale/${encodeURIComponent(orderNo)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      },
      false
    );
  },

  cancelAfterSale(orderNo: string): Promise<void> {
    return tradeRequest<void>(`/order/after-sale/${encodeURIComponent(orderNo)}/cancel`, { method: 'POST' }, false);
  },

  getSubscriptions(): Promise<SubscriptionItem[]> {
    return tradeRequest<SubscriptionItem[]>('/commerce/subscriptions', {}, false);
  },

  setSubscription(activityId: number, start: boolean, restock: boolean): Promise<SubscriptionItem> {
    return tradeRequest<SubscriptionItem>(
      `/commerce/subscriptions/${activityId}?start=${start}&restock=${restock}`,
      { method: 'PUT' },
      false
    );
  },

  getNotifications(): Promise<NotificationItem[]> {
    return tradeRequest<NotificationItem[]>('/commerce/notifications', {}, false);
  },

  markNotificationRead(id: number): Promise<{ read: boolean }> {
    return tradeRequest<{ read: boolean }>(`/commerce/notifications/${id}`, { method: 'PUT' }, false);
  },
};

// ==================== Support Agent & Reviewer ====================

export interface StreamEventPayload {
  event: string;
  data: any;
}

async function readSseStream(
  response: Response,
  onEvent: (ev: StreamEventPayload) => void,
  signal?: AbortSignal
): Promise<void> {
  if (!response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      if (signal?.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || '';
      for (const block of blocks) {
        const lines = block.split(/\r?\n/);
        let eventName = 'message';
        const dataLines: string[] = [];
        for (const line of lines) {
          if (line.startsWith(':')) continue;
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }
        if (dataLines.length > 0) {
          const raw = dataLines.join('\n');
          let parsed: any = raw;
          try {
            parsed = JSON.parse(raw);
          } catch {
            // plain text chunk
          }
          onEvent({ event: eventName, data: parsed });
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export const supportApi = {
  getHealth(): Promise<{ version: string; llm_configured: boolean; vector_backend: string; tracing: boolean }> {
    return supportRequest('/healthz');
  },

  getMetricsSummary(): Promise<Record<string, any>> {
    return supportRequest('/metrics/summary');
  },

  getSessionState(sessionId: string): Promise<{ interrupted: boolean; pending_approval?: any }> {
    return supportRequest(`/sessions/${encodeURIComponent(sessionId)}/state`);
  },

  async streamChat(
    payload: { message: string; session_id?: string },
    onEvent: (ev: StreamEventPayload) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const res = await fetch(`${SUPPORT_BASE}/chat/stream`, {
      method: 'POST',
      headers: supportHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
      signal,
    });
    if (res.status === 401) {
      onUnauthorized();
      throw new ApiError('请先登录后使用智能客服', 401);
    }
    if (!res.ok) {
      const text = await res.text();
      let msg = `客服服务暂时不可用 (${res.status})`;
      try {
        msg = JSON.parse(text).detail || msg;
      } catch {}
      throw new ApiError(msg, res.status);
    }
    await readSseStream(res, onEvent, signal);
  },

  async streamResume(
    payload: { session_id: string; approved: boolean; comment?: string },
    onEvent: (ev: StreamEventPayload) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const res = await fetch(`${SUPPORT_BASE}/chat/resume/stream`, {
      method: 'POST',
      headers: supportHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
      signal,
    });
    if (res.status === 401) {
      onUnauthorized();
      throw new ApiError('会话已过期，请重新登录', 401);
    }
    if (!res.ok) {
      const text = await res.text();
      let msg = `确认操作失败 (${res.status})`;
      try {
        msg = JSON.parse(text).detail || msg;
      } catch {}
      throw new ApiError(msg, res.status);
    }
    await readSseStream(res, onEvent, signal);
  },

  async streamNotifications(
    onItem: (item: NotificationItem) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const res = await fetch(`${SUPPORT_BASE}/notifications/stream`, {
      method: 'GET',
      headers: supportHeaders(),
      signal,
    });
    if (!res.ok) return;
    await readSseStream(
      res,
      (ev) => {
        if (ev.data && typeof ev.data === 'object' && 'id' in ev.data) {
          onItem(ev.data as NotificationItem);
        }
      },
      signal
    );
  },

  getPendingReviews(): Promise<PendingReviewItem[]> {
    return supportRequest('/reviews/pending');
  },

  reviewAfterSale(orderId: string, approve: boolean): Promise<any> {
    return supportRequest(`/reviews/${encodeURIComponent(orderId)}?approve=${approve}`, {
      method: 'POST',
    });
  },
};

// ==================== Admin Management APIs ====================

export const adminApi = {
  getDashboard(): Promise<AdminDashboardData> {
    return tradeRequest<AdminDashboardData>('/admin/dashboard');
  },

  listProducts(keyword?: string, category?: string): Promise<CatalogProduct[]> {
    const qs = new URLSearchParams();
    if (keyword) qs.set('keyword', keyword);
    if (category) qs.set('category', category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return tradeRequest<CatalogProduct[]>(`/admin/products${suffix}`);
  },

  createProduct(body: Record<string, any>): Promise<CatalogProduct> {
    return tradeRequest<CatalogProduct>('/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  },

  updateProduct(id: number, body: Record<string, any>): Promise<CatalogProduct> {
    return tradeRequest<CatalogProduct>(`/admin/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  },

  updateProductStatus(id: number, status: number): Promise<{ id: number; status: number }> {
    return tradeRequest<{ id: number; status: number }>(`/admin/products/${id}/status?status=${status}`, {
      method: 'PATCH',
    });
  },

  listSeckill(): Promise<AdminSeckillItem[]> {
    return tradeRequest<AdminSeckillItem[]>('/admin/seckill');
  },

  createSeckill(body: Record<string, any>): Promise<any> {
    return tradeRequest('/admin/seckill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  },

  updateSeckill(id: number, body: Record<string, any>): Promise<any> {
    return tradeRequest(`/admin/seckill/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  },

  warmupSeckill(id: number): Promise<{ id: number; syncedStock: number; localSoldOutCleared: boolean }> {
    return tradeRequest(`/admin/seckill/${id}/warmup`, { method: 'POST' });
  },

  listOrders(params: { pageNum?: number; pageSize?: number; orderNo?: string; buyerId?: number; status?: number } = {}): Promise<{
    records: AdminOrderRow[];
    total: number;
    pageNum: number;
    pageSize: number;
  }> {
    const qs = new URLSearchParams();
    qs.set('pageNum', String(params.pageNum ?? 1));
    qs.set('pageSize', String(params.pageSize ?? 20));
    if (params.orderNo) qs.set('orderNo', params.orderNo);
    if (params.buyerId !== undefined) qs.set('buyerId', String(params.buyerId));
    if (params.status !== undefined) qs.set('status', String(params.status));
    return tradeRequest(`/admin/orders?${qs.toString()}`);
  },

  listAfterSales(state?: string): Promise<AdminAfterSaleRow[]> {
    const suffix = state && state !== 'ALL' ? `?state=${encodeURIComponent(state)}` : '';
    return tradeRequest<AdminAfterSaleRow[]>(`/admin/after-sales${suffix}`);
  },

  getRiskOverview(): Promise<AdminRiskData> {
    return tradeRequest<AdminRiskData>('/admin/risk/overview');
  },

  resolveCompensation(id: number): Promise<{ id: number; status: number }> {
    return tradeRequest(`/admin/risk/compensations/${id}/resolve`, { method: 'POST' });
  },
};
