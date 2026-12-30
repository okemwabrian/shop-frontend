import { useState } from 'react'
import toast from 'react-hot-toast'
import { useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'

export default function QuickAdd({ product, className = '' }) {
  const { user } = useAuth()
  const { cart, add, setQuantity, remove } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const item = cart.items.find(
    (entry) => String(entry.productId) === String(product.id ?? product.productId),
  )
  const quantity = item?.quantity ?? 0
  const stock = Number(product.stock)
  const soldOut = Number.isFinite(stock) && stock <= 0

  async function changeQuantity(nextQuantity) {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    setBusy(true)
    try {
      if (nextQuantity === 0) {
        await remove(product.id ?? product.productId)
      } else if (quantity === 0) {
        await add(product.id ?? product.productId, 1)
      } else if (nextQuantity > quantity) {
        await add(product.id ?? product.productId, 1)
      } else {
        await setQuantity(product.id ?? product.productId, nextQuantity)
      }
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return quantity > 0 ? (
    <div
      className={`inline-flex h-9 items-center overflow-hidden rounded-full border border-amber-300 bg-amber-50 text-sm font-bold text-gray-900 shadow-md ${className}`}
      aria-label={`${quantity} in cart`}
    >
      <button
        type="button"
        aria-label={`Remove one ${product.name} from cart`}
        disabled={busy}
        onClick={() => changeQuantity(quantity - 1)}
        className="h-9 w-9 text-lg text-orange-700 hover:bg-amber-100 disabled:opacity-50"
      >
        -
      </button>
      <span aria-live="polite" className="min-w-6 text-center">
        {quantity}
      </span>
      <button
        type="button"
        aria-label={`Add one ${product.name} to cart`}
        disabled={busy || (Number.isFinite(stock) && quantity >= stock)}
        onClick={() => changeQuantity(quantity + 1)}
        className="h-9 w-9 text-lg text-orange-700 hover:bg-amber-100 disabled:opacity-50"
      >
        +
      </button>
    </div>
  ) : (
    <button
      type="button"
      aria-label={`Quick add ${product.name} to cart`}
      disabled={busy || soldOut}
      onClick={() => changeQuantity(1)}
      className={`flex h-10 w-10 items-center justify-center rounded-full border border-amber-300 bg-amber-400 text-2xl font-medium leading-none text-gray-950 shadow-md transition hover:scale-105 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      +
    </button>
  )
}
