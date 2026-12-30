import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

const base =
  'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition '
const linkClass = ({ isActive }) =>
  base +
  (isActive
    ? 'bg-orange-50 font-semibold text-orange-700 shadow-sm'
    : 'text-gray-600 hover:bg-gray-50 hover:text-orange-700')

export default function AdminLayout() {
  const { user } = useAuth()
  const isAdmin = user.role === 'ADMIN'

  return (
    <div className="grid items-start gap-5 md:grid-cols-5">
      <aside className="admin-sidebar h-fit rounded-2xl border border-gray-200 bg-white p-4 md:col-span-1">
        <div className="mb-5 flex items-center gap-3 px-1">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-sm font-extrabold text-white shadow-sm">
            SC
          </span>
          <div>
            <p className="text-sm font-bold text-gray-900">Workspace</p>
            <p className="text-xs text-gray-500">
              {isAdmin ? 'Admin tools' : 'Support desk'}
            </p>
          </div>
        </div>
        <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">
          Menu
        </p>
        <nav aria-label="Admin navigation" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-1">
          {[
            { to: '/admin', label: 'Dashboard', end: true },
            ...(isAdmin
              ? [
                  { to: '/admin/products', label: 'Products' },
                  { to: '/admin/categories', label: 'Categories' },
                  { to: '/admin/flash-sales', label: 'Flash sales' },
                  { to: '/admin/orders', label: 'Orders' },
                ]
              : []),
            { to: '/admin/tickets', label: 'Support tickets' },
            { to: '/admin/chat', label: 'Live chat' },
          ].map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <span>{label}</span>
              <span aria-hidden="true" className="text-xs text-orange-500">
                &rarr;
              </span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <section className="min-w-0 md:col-span-4">
        <Outlet />
      </section>
    </div>
  )
}
