import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { resolveMediaUrl } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useWishlist } from '../context/WishlistContext.jsx'
import { money } from '../utils/format.js'
import { getProductDiscount } from '../utils/productPricing.js'

const cardClass =
  'group relative overflow-hidden rounded-lg border border-gray-200 bg-white hover:shadow-md'
const heartClass =
  'absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg shadow-md'

export default function ProductCard({ product }) {
  const { user } = useAuth()
  const { has, toggle } = useWishlist()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const wished = has(product.id)
  const imageUrl = resolveMediaUrl(
    product.imageUrl || product.image,
    'https://placehold.co/600x400?text=No+image',
  )
  const sale = getProductDiscount(product)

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
    <div className={cardClass}>
      <Link to={`/products/${product.id}`} className="block">
        <div className="relative">
          <img
            src={imageUrl}
            alt={product.name}
            className="h-40 w-full bg-gray-50 object-contain"
          />
          {sale && (
            <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
              -{sale.discountPercent}%
            </span>
          )}
        </div>
        <div className="p-3">
          <p className="truncate text-sm font-medium group-hover:text-orange-600">
            {product.name}
          </p>
          <p className="text-xs text-gray-500">{product.brand}</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <p className="font-bold text-orange-600">
              {money(sale?.salePrice ?? product.price)}
            </p>
            {sale && (
              <p className="text-xs text-gray-400 line-through">
                {money(sale.originalPrice)}
              </p>
            )}
          </div>
          {product.stock === 0 && (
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
