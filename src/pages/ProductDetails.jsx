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

const FALLBACK_IMAGE = 'https://placehold.co/900x900?text=No+image'

function formatCountdown(endsAt) {
  if (!endsAt) return null
  const remaining = new Date(endsAt).getTime() - Date.now()
  if (!Number.isFinite(remaining)) return null
  const seconds = Math.max(0, Math.floor(remaining / 1000))
  const pad = (value) => String(value).padStart(2, '0')
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`
}

function getProductImages(product) {
  const images = []
  const add = (entry) => {
    const url =
      typeof entry === 'string'
        ? entry
        : entry?.imageUrl || entry?.url || entry?.src
    if (url && !images.includes(url)) images.push(url)
  }

  add(product.primaryImageUrl || product.imageUrl || product.image)
  const additional = product.images || product.imageUrls || []
  if (Array.isArray(additional)) additional.forEach(add)
  return images.slice(0, 15)
}

export default function ProductDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const { add } = useCart()
  const { has, toggle } = useWishlist()
  const navigate = useNavigate()
  const location = useLocation()
  const [product, setProduct] = useState(null)
  const [selectedImage, setSelectedImage] = useState(0)
  const [qty, setQty] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [, setSaleTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setProduct(null)
    setQty(1)
    setSelectedImage(0)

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

  const saleEndsAt = product?.flashSaleEndsAt
  useEffect(() => {
    if (!saleEndsAt) return undefined
    const timer = setInterval(() => setSaleTick((tick) => tick + 1), 1000)
    return () => clearInterval(timer)
  }, [saleEndsAt])

  useEffect(() => {
    if (!zoomOpen) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') setZoomOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [zoomOpen])

  async function addToCart(buyNow = false) {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }

    setActionError('')
    setAdding(true)
    try {
      await add(product.id, qty)
      if (buyNow) navigate('/checkout')
      else toast.success('Added to your cart')
    } catch (err) {
      const message = errorMessage(err)
      setActionError(message)
      toast.error(message)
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

  const stock = Math.max(0, Number(product.stock) || 0)
  const soldOut = stock === 0
  const images = getProductImages(product)
  const resolvedImages = images.map((image) => resolveMediaUrl(image, FALLBACK_IMAGE))
  const mainImage = resolvedImages[selectedImage] || FALLBACK_IMAGE
  const sale = getProductDiscount(product)
  const saleCountdown = sale ? formatCountdown(product.flashSaleEndsAt) : null
  const rating = Number(product.averageRating ?? product.rating)
  const reviewCount = Number(product.reviewCount ?? product.reviewsCount)
  const stockMessage =
    stock === 0
      ? 'Out of stock'
      : stock <= 5
        ? `Only ${stock} left in stock`
        : 'In stock'

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_18rem]">
        <section aria-label="Product images" className="flex min-w-0 gap-3">
          {resolvedImages.length > 1 && (
            <div className="w-16 shrink-0">
              <div className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
                {resolvedImages.map((image, index) => (
                  <button
                    key={`${images[index]}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    onMouseEnter={() => setSelectedImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={selectedImage === index}
                    className={`block h-14 w-14 overflow-hidden rounded-md border bg-white p-1 ${
                      selectedImage === index
                        ? 'border-orange-500 ring-1 ring-orange-500'
                        : 'border-gray-200 hover:border-orange-300'
                    }`}
                  >
                    <img src={image} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
              {resolvedImages.length > 5 && (
                <p className="mt-2 text-center text-[10px] text-gray-500">
                  Scroll for more
                </p>
              )}
            </div>
          )}
          <div className="relative flex min-h-80 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white p-4">
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="View full-size product image"
              className="h-full min-h-72 w-full cursor-zoom-in"
            >
              <img
                src={mainImage}
                alt={product.name}
                className="h-full max-h-[30rem] min-h-72 w-full object-contain"
              />
            </button>
            {sale && (
              <span className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1 text-sm font-extrabold text-white shadow-sm">
                -{sale.discountPercent}%
              </span>
            )}
          </div>
        </section>

        <section className="min-w-0">
          <Link to="/products" className="text-sm text-orange-600">
            Back to shop
          </Link>
          {product.brand && (
            <Link
              to={`/products?q=${encodeURIComponent(product.brand)}`}
              className="mt-3 block text-sm font-semibold text-blue-700 hover:underline"
            >
              Visit the {product.brand} store
            </Link>
          )}
          <h1 className="mt-1 text-2xl font-semibold leading-snug text-gray-900">
            {product.name}
          </h1>
          {Number.isFinite(rating) && rating > 0 && (
            <p className="mt-2 text-sm text-gray-700">
              <span className="font-semibold text-amber-600">{rating.toFixed(1)} ★</span>
              {Number.isFinite(reviewCount) && reviewCount > 0 && (
                <span className="ml-2 text-blue-700">{reviewCount} reviews</span>
              )}
            </p>
          )}
          {product.categoryName && (
            <p className="mt-2 text-sm text-gray-500">{product.categoryName}</p>
          )}
          <hr className="my-4 border-gray-200" />
          {sale && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded bg-red-600 px-2 py-1 text-sm font-bold text-white">
                -{sale.discountPercent}%
              </span>
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                {saleCountdown && saleCountdown !== '00:00:00'
                  ? `Ends in ${saleCountdown}`
                  : 'Limited time deal'}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="text-3xl font-bold text-gray-900">
              {money(sale?.salePrice ?? product.price)}
            </p>
            {sale && (
              <p className="text-sm text-gray-500">
                List: <span className="line-through">{money(sale.originalPrice)}</span>
              </p>
            )}
          </div>
          {sale && (
            <p className="mt-1 text-sm text-gray-600">
              You save {money(sale.savings)}
            </p>
          )}
          <hr className="my-4 border-gray-200" />
          <h2 className="font-semibold">About this item</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-700">
            {product.description || 'No description yet.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={saveForLater}
              disabled={saving}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm disabled:opacity-50"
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
              className="rounded-md border border-green-600 px-4 py-2 text-sm text-green-700"
            >
              Share on WhatsApp
            </button>
          </div>
        </section>

        <aside className="h-fit rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-2xl font-bold text-gray-900">
            {money(sale?.salePrice ?? product.price)}
          </p>
          {sale && (
            <p className="mt-1 text-sm text-gray-500">
              List: <span className="line-through">{money(sale.originalPrice)}</span>
            </p>
          )}
          <p className={`mt-3 text-sm font-semibold ${soldOut ? 'text-red-600' : 'text-green-700'}`}>
            {stockMessage}
          </p>
          {!soldOut && (
            <>
              <label htmlFor="product-quantity" className="mt-4 block text-sm text-gray-700">
                Quantity
              </label>
              <div className="mt-1 flex h-10 items-center justify-between rounded-md border border-gray-300">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={qty <= 1}
                  onClick={() => setQty((current) => Math.max(1, current - 1))}
                  className="h-full w-10 text-lg disabled:opacity-40"
                >
                  -
                </button>
                <select
                  id="product-quantity"
                  aria-label="Quantity"
                  value={qty}
                  onChange={(event) => setQty(Number(event.target.value))}
                  className="h-full flex-1 bg-transparent text-center text-sm"
                >
                  {Array.from({ length: Math.min(stock, 15) }, (_, index) => index + 1).map(
                    (quantity) => (
                      <option key={quantity} value={quantity}>
                        {quantity}
                      </option>
                    ),
                  )}
                </select>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={qty >= stock}
                  onClick={() => setQty((current) => Math.min(stock, current + 1))}
                  className="h-full w-10 text-lg disabled:opacity-40"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                disabled={adding}
                onClick={() => addToCart(false)}
                className="mt-4 w-full rounded-full bg-amber-400 px-4 py-2.5 text-sm font-semibold text-gray-900 hover:bg-amber-300 disabled:opacity-60"
              >
                {adding ? 'Adding...' : 'Add to Cart'}
              </button>
              <button
                type="button"
                disabled={adding}
                onClick={() => addToCart(true)}
                className="mt-2 w-full rounded-full bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
              >
                Buy Now
              </button>
            </>
          )}
          <p className="mt-4 text-xs text-gray-500">
            Secure checkout · Delivery options at checkout
          </p>
          {actionError && <p className="mt-3 text-sm text-red-600">{actionError}</p>}
        </aside>
      </div>

      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} image`}
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            autoFocus
            aria-label="Close full-size image"
            onClick={() => setZoomOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white px-3 py-2 text-xl"
          >
            &times;
          </button>
          <img
            src={mainImage}
            alt={product.name}
            onClick={(event) => event.stopPropagation()}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}
    </>
  )
}
