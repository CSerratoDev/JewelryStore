import { OrderStatus } from './types';

const BASE = process.env.NEXT_PUBLIC_API_URL;

// Token getter is injected at call site — avoids circular imports with authContext
type TokenGetter = () => Promise<string | null>;

async function adminRequest<T>(
  path: string,
  getToken: TokenGetter,
  options?: RequestInit,
): Promise<T> {
  const token = await getToken();
  if (!token) throw new Error('Not authenticated');

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? 'Admin API error');
  }

  return res.status === 204 ? (null as T) : res.json();
}

export function createAdminApi(getToken: TokenGetter) {
  return {
    metrics: {
      get: () =>
        adminRequest<{
          totalOrders: number;
          totalRevenue: number;
          pendingOrders: number;
          recentOrders: unknown[];
        }>('/admin/orders/metrics', getToken),
    },

    products: {
      list:   ()          => adminRequest<any[]>('/admin/products', getToken),
      create: (body: any) => adminRequest<any>('/admin/products', getToken, { method: 'POST', body: JSON.stringify(body) }),
      update: (id: string, body: any) =>
        adminRequest<any>(`/admin/products/${id}`, getToken, { method: 'PATCH', body: JSON.stringify(body) }),
      togglePublish: (id: string, isPublished: boolean) =>
        adminRequest<any>(`/admin/products/${id}/publish`, getToken, {
          method: 'PATCH',
          body: JSON.stringify({ isPublished }),
        }),
      remove: (id: string) =>
        adminRequest<void>(`/admin/products/${id}`, getToken, { method: 'DELETE' }),
    },

    inventory: {
      list:   ()    => adminRequest<any[]>('/admin/inventory', getToken),
      adjust: (variantId: string, delta: number, reason: string) =>
        adminRequest<any>(`/admin/inventory/${variantId}/adjust`, getToken, {
          method: 'PATCH',
          body: JSON.stringify({ delta, reason }),
        }),
    },

    orders: {
      list: (page = 1, status?: OrderStatus) =>
        adminRequest<{ data: any[]; meta: any }>(
          `/admin/orders?page=${page}${status ? `&status=${status}` : ''}`,
          getToken,
        ),
      updateStatus: (id: string, status: OrderStatus) =>
        adminRequest<any>(`/admin/orders/${id}/status`, getToken, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }),
    },
  };
}