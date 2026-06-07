import { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../lib/authContext';

const NAV = [
  { href: '/admin',            label: 'Dashboard',  icon: '◈' },
  { href: '/admin/products',   label: 'Products',   icon: '◇' },
  { href: '/admin/inventory',  label: 'Inventory',  icon: '◉' },
  { href: '/admin/orders',     label: 'Orders',     icon: '◎' },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { admin, logout } = useAuth();

  return (
    <div className="flex h-screen bg-stone-50 font-sans text-stone-900">
      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside className="flex w-56 flex-col border-r border-stone-200 bg-white">
        {/* Brand */}
        <div className="px-6 py-6 border-b border-stone-100">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
            Admin
          </p>
          <p className="mt-0.5 font-serif text-lg text-stone-900">Jewelry Store</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 px-3 py-4">
          {NAV.map(({ href, label, icon }) => {
            const isActive = router.pathname === href ||
              (href !== '/admin' && router.pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={[
                  'flex items-center gap-3 rounded px-3 py-2.5 text-sm transition-colors',
                  isActive
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-500 hover:bg-stone-50 hover:text-stone-900',
                ].join(' ')}
              >
                <span className="text-base leading-none">{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>

        {/* User + logout */}
        <div className="border-t border-stone-100 px-4 py-4">
          <p className="text-xs text-stone-500 truncate">{admin?.email}</p>
          <button
            onClick={logout}
            className="mt-2 text-xs text-stone-400 hover:text-red-600 transition-colors"
          >
            Sign out →
          </button>
        </div>
      </aside>

      {/* ── Main content ─────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}