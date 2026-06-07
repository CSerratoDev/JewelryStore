import { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { useAuth } from '../../lib/authContext';
import { createAdminApi } from '../../lib/adminApi';
import { withAdminAuth } from '@/app/lib/withAdminAuth';

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-stone-400">{label}</p>
      <p className="mt-2 font-mono text-3xl font-light text-stone-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-stone-400">{sub}</p>}
    </div>
  );
}

function DashboardPage() {
  const { getValidToken } = useAuth();
  const [metrics, setMetrics] = useState<any>(null);

  useEffect(() => {
    createAdminApi(getValidToken).metrics.get().then(setMetrics);
  }, [getValidToken]);

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="font-serif text-3xl text-stone-900">Dashboard</h1>
        <p className="mt-1 text-sm text-stone-400">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        <StatCard
          label="Total Revenue"
          value={metrics ? `$${metrics.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}
          sub="Paid + shipped + delivered"
        />
        <StatCard
          label="Total Orders"
          value={metrics?.totalOrders?.toString() ?? '—'}
        />
        <StatCard
          label="Awaiting Payment"
          value={metrics?.pendingOrders?.toString() ?? '—'}
          sub="Pending checkout"
        />
      </div>

      {/* Recent Orders */}
      <div>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-stone-400">
          Recent Orders
        </h2>
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50 text-xs uppercase tracking-wider text-stone-400">
                <th className="px-4 py-3 text-left">Order ID</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {(metrics?.recentOrders ?? []).map((order: any) => (
                <tr key={order.id} className="border-b border-stone-50 hover:bg-stone-50">
                  <td className="px-4 py-3 font-mono text-xs text-stone-400">
                    {order.id.slice(0, 8)}…
                  </td>
                  <td className="px-4 py-3">{order.customerEmail}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    ${Number(order.totalAmount).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

// Reusable across orders and dashboard
export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending:    'bg-amber-50   text-amber-700  border-amber-200',
    paid:       'bg-emerald-50 text-emerald-700 border-emerald-200',
    processing: 'bg-blue-50    text-blue-700   border-blue-200',
    shipped:    'bg-violet-50  text-violet-700 border-violet-200',
    delivered:  'bg-stone-100  text-stone-600  border-stone-200',
    cancelled:  'bg-red-50     text-red-600    border-red-200',
    refunded:   'bg-orange-50  text-orange-700 border-orange-200',
  };

  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium capitalize ${styles[status] ?? ''}`}>
      {status}
    </span>
  );
}

export default withAdminAuth(DashboardPage);