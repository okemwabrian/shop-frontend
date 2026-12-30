import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { resolveMediaUrl } from '../api/client.js'
import QuickAdd from './QuickAdd.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useWishlist } from '../context/WishlistContext.jsx'
import { money } from '../utils/format.js'
import { getProductDiscount } from '../utils/productPricing.js'

const cardClass =
  'group relative overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg'
const heartClass =
  'absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg shadow-md'

function formatCountdown(endsAt) {
  if (!endsAt) return null
  const remaining = new Date(endsAt).getTime() - Date.now()
  if (!Number.isFinite(remaining)) return null
  const seconds = Math.max(0, Math.floor(remaining / 1000))
  const pad = (value) => String(value).padStart(2, '0')
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`
}

export default function ProductCard({ product }) {
  const { user } = useAuth()
  const { has, toggle } = useWishlist()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [, setTick] = useState(0)
  const wished = has(product.id)
  const imageUrl = resolveMediaUrl(
    product.imageUrl || product.image,
    'https://placehold.co/600x400?text=No+image',
  )
  const sale = getProductDiscount(product)
  const hasSale = Boolean(sale)
  const saleCountdown = sale ? formatCountdown(product.flashSaleEndsAt) : null

  useEffect(() => {
    if (!hasSale || !product.flashSaleEndsAt) return undefined
    const timer = setInterval(() => setTick((tick) => tick + 1), 1000)
    return () => clearInterval(timer)
  }, [hasSale, product.flashSaleEndsAt])

  async function onHeart() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }

    setBusy(true)
    try {
      await toggle(product)
      toast.success(wished ? 'Removed from wishlist' : 'Saved to wishlist')
    } catch {
      toast.error('Could not update your wishlist')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`${cardClass} ${sale ? 'sale-card-pulse' : ''}`}>
      <div className="relative">
        <Link to={`/products/${product.id}`} className="block">
          <div className="relative">
            <img
              src={imageUrl}
              alt={product.name}
              className="h-44 w-full bg-gray-50 object-contain"
            />
            {sale && (
              <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
                {sale.discountPercent}% off
              </span>
            )}
          </div>
        </Link>
        <QuickAdd
          product={product}
          className="absolute bottom-2 right-2 z-10"
        />
      </div>
      <Link to={`/products/${product.id}`} className="block">
        <div className="p-3">
          {sale && (
            <p className="mb-1 text-xs font-semibold text-red-600">
              {saleCountdown && saleCountdown !== '00:00:00'
                ? `Ends in ${saleCountdown}`
                : 'Limited time deal'}
            </p>
          )}
          <p className="truncate text-sm font-medium group-hover:text-orange-600">
            {product.name}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">{product.brand || ' '}</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <p className="font-bold text-orange-600">
              {money(sale?.salePrice ?? product.price)}
            </p>
            {sale && (
              <p className="text-xs text-gray-500">
                List: <span className="line-through">{money(sale.originalPrice)}</span>
              </p>
            )}
          </div>
          {Number(product.stock) === 0 && (
            <p className="text-xs text-red-600">Out of stock</p>
          )}
        </div>
      </Link>
      <button
        type="button"
        onClick={onHeart}
        disabled={busy}
        aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={wished}
        className={`${heartClass} ${wished ? 'text-red-600' : 'text-gray-400'} disabled:opacity-60`}
      >
        {wished ? '\u2665' : '\u2661'}
      </button>
    </div>
  )
}
