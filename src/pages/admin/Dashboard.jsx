import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getProducts } from '../../api/shop.js'
import { adminOrders, adminTickets, getConversations } from '../../api/admin.js'
import { useAuth } from '../../context/AuthContext.jsx'

function Stat({ label, value, to }) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-gray-900">
            {value ?? '-'}
          </p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-lg font-bold text-orange-600 transition group-hover:scale-110">
          +
        </span>
      </div>
    </Link>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const isAdmin = user.role === 'ADMIN'
  const pending = useQuery({
    queryKey: ['stat', 'orders-pending'],
    queryFn: () => adminOrders({ status: 'PENDING', size: 1 }),
    enabled: isAdmin,
  })
  const products = useQuery({
    queryKey: ['stat', 'products'],
    queryFn: () => getProducts({ size: 1 }),
    enabled: isAdmin,
  })
  const tickets = useQuery({
    queryKey: ['stat', 'tickets-open'],
    queryFn: () => adminTickets({ status: 'OPEN', size: 1 }),
  })
  const chats = useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
  })
  const hasError =
    pending.isError || products.isError || tickets.isError || chats.isError

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-orange-600">
          {isAdmin ? 'Store overview' : 'Support overview'}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">
          Welcome back, {(user.fullName || user.name || 'there').split(' ')[0]}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Here is what is happening in your shop today.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isAdmin && (
          <>
            <Stat
              label="Orders waiting"
              value={pending.data?.totalElements}
              to="/admin/orders"
            />
            <Stat
              label="Products"
              value={products.data?.totalElements}
              to="/admin/products"
            />
          </>
        )}
        <Stat
          label="Open tickets"
          value={tickets.data?.totalElements}
          to="/admin/tickets"
        />
        <Stat
          label="Chat conversations"
          value={chats.data?.length}
          to="/admin/chat"
        />
      </div>
      {hasError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          Some dashboard figures could not be loaded. Refresh to try again.
        </p>
      )}
    </div>
  )
}
