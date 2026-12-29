import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { errorMessage, resolveMediaUrl } from '../api/client.js'
import { getProduct, getShareLink } from '../api/shop.js'
import ErrorBox from '../components/ErrorBox.jsx'
import Loading from '../components/Loading.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useWishlist } from '../context/WishlistContext.jsx'
import { money } from '../utils/format.js'
import { openInNewTab } from '../utils/links.js'
import { getProductDiscount } from '../utils/productPricing.js'

function formatCountdown(endsAt) {
  if (!endsAt) return null
  const remaining = new Date(endsAt).getTime() - Date.now()
  if (!Number.isFinite(remaining)) return null
  if (remaining <= 0) return '00:00:00'

  const seconds = Math.floor(remaining / 1000)
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  const pad = (value) => String(value).padStart(2, '0')
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(rest)}`
  return days ? `${days}d ${clock}` : clock
}

export default function ProductDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const { add } = useCart()
  const { has, toggle } = useWishlist()
  const navigate = useNavigate()
  const location = useLocation()
  const [product, setProduct] = useState(null)
  const [qty, setQty] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [, setSaleTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setProduct(null)
    setQty(1)

    getProduct(id)
      .then((result) => {
        if (active) setProduct(result)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err.response?.status === 404 ? 'Product not found' : errorMessage(err),
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    if (!product?.flashSaleEndsAt) return undefined
    const timer = setInterval(() => setSaleTick((tick) => tick + 1), 1000)
    return () => clearInterval(timer)
  }, [product?.flashSaleEndsAt])

  async function addToCart() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }

    setActionError('')
    setAdding(true)
    try {
      await add(product.id, qty)
      toast.success('Added to your cart')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setAdding(false)
    }
  }

  async function saveForLater() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }

    setActionError('')
    setSaving(true)
    try {
      await toggle(product)
    } catch (err) {
      setActionError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function share() {
    setActionError('')
    try {
      await openInNewTab(() => getShareLink(product.id))
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  if (loading) return <Loading />
  if (error) return <ErrorBox message={error} />
  if (!product) return <ErrorBox message="Product not found" />

  const stock = Number(product.stock) || 0
  const soldOut = stock === 0
  const imageUrl = resolveMediaUrl(
    product.imageUrl || product.image,
    'https://placehold.co/600x400?text=No+image',
  )
  const sale = getProductDiscount(product)
  const saleCountdown = sale
    ? formatCountdown(product.flashSaleEndsAt)
    : null

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="relative">
        <img
          src={imageUrl}
          alt={product.name}
          className="h-80 w-full rounded-xl border border-gray-200 bg-white object-contain"
        />
        {sale && (
          <span className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1 text-sm font-extrabold text-white shadow-sm">
            -{sale.discountPercent}%
          </span>
        )}
      </div>
      <div>
        <Link to="/products" className="text-sm text-orange-600">
          Back to shop
        </Link>
        <h1 className="mt-2 text-3xl font-bold">{product.name}</h1>
        <p className="text-gray-500">
          {[product.brand, product.categoryName].filter(Boolean).join(' - ')}
        </p>
        <div className="mt-4 flex flex-wrap items-baseline gap-3">
          <p className="text-3xl font-bold text-orange-600">
            {money(sale?.salePrice ?? product.price)}
          </p>
          {sale && (
            <p className="text-lg text-gray-400 line-through">
              {money(sale.originalPrice)}
            </p>
          )}
        </div>
        {sale && (
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
            <p>Save {money(sale.savings)}</p>
            {saleCountdown && (
              <p>
                {saleCountdown === '00:00:00'
                  ? 'Sale ended'
                  : `Sale ends in ${saleCountdown}`}
              </p>
            )}
          </div>
        )}
        <p className={`mt-1 text-sm ${soldOut ? 'text-red-600' : 'text-green-700'}`}>
          {soldOut ? 'Out of stock' : `${stock} in stock`}
        </p>
        <p className="mt-4 text-gray-700">
          {product.description || 'No description yet.'}
        </p>

        {!soldOut && (
          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center rounded-md border border-gray-300 bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty((current) => Math.max(1, current - 1))}
                className="px-3 py-2 disabled:opacity-40"
              >
                -
              </button>
              <span className="w-10 text-center">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= stock}
                onClick={() =>
                  setQty((current) => Math.min(stock, current + 1))
                }
                className="px-3 py-2 disabled:opacity-40"
              >
                +
              </button>
            </div>
            <button
              type="button"
              disabled={adding}
              onClick={addToCart}
              className="rounded-md bg-orange-600 px-6 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {adding ? 'Adding...' : 'Add to cart'}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={saveForLater}
          disabled={saving}
          className="mt-4 rounded-md border border-gray-300 px-4 py-2 text-sm disabled:opacity-50"
        >
          {saving
            ? 'Saving...'
            : has(product.id)
              ? '\u2665 Saved to wishlist'
              : '\u2661 Save to wishlist'}
        </button>
        <button
          type="button"
          onClick={share}
          className="ml-3 mt-4 rounded-md border border-green-600 px-4 py-2 text-sm text-green-700"
        >
          Share on WhatsApp
        </button>

        {actionError && (
          <p className="mt-3 text-sm text-red-600">{actionError}</p>
        )}
      </div>
    </div>
  )
}
