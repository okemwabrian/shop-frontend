import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { resolveMediaUrl } from '../api/client.js'
import QuickAdd from './QuickAdd.jsx'
import { money } from '../utils/format.js'

const FALLBACK_IMAGE = 'https://placehold.co/600x400/fff7ed/ea580c?text=Flash+Sale'

const STYLE_MAP = {
  BLINK_RED: {
    card: 'flash-card-blink-red',
    badge: 'bg-red-600 text-white flash-badge-blink-red',
    cta: 'bg-red-600 hover:bg-red-700 text-white',
    timer: 'bg-red-50 text-red-700 border-red-200',
  },
  PULSE_ORANGE: {
    card: 'flash-card-pulse-orange',
    badge: 'bg-gradient-to-r from-orange-600 to-red-600 text-white flash-badge-pulse-orange',
    cta: 'bg-orange-600 hover:bg-orange-700 text-white',
    timer: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  GLOW_GOLD: {
    card: 'flash-card-glow-gold',
    badge: 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 text-gray-950 flash-badge-glow-gold',
    cta: 'bg-amber-500 hover:bg-amber-600 text-gray-950',
    timer: 'bg-amber-50 text-amber-800 border-amber-200',
  },
}

function pad(n) {
  return String(n).padStart(2, '0')
}

function formatCountdown(endsAt) {
  if (!endsAt) return null
  const diff = new Date(endsAt).getTime() - Date.now()
  if (Number.isNaN(diff)) return null
  if (diff <= 0) return '00:00:00'

  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const hms = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  return days > 0 ? `${days}d ${hms}` : hms
}

function computeDiscount(originalPrice, salePrice, discountPercent) {
  const orig = Number(originalPrice)
  const sale = Number(salePrice)
  if (!(orig > 0 && sale >= 0 && sale < orig)) return 0

  const pct = Number(discountPercent)
  if (Number.isFinite(pct) && pct > 0) {
    return Math.round(pct)
  }
  return Math.round(((orig - sale) / orig) * 100)
}

export default function FlashSaleCard({ sale }) {
  const [, setTick] = useState(0)
  const [failedSrc, setFailedSrc] = useState('')

  useEffect(() => {
    if (!sale.endsAt) return undefined
    const timer = setInterval(() => {
      setTick((t) => t + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [sale.endsAt])

  const resolvedSrc = resolveMediaUrl(sale.imageUrl || sale.image, FALLBACK_IMAGE)
  const imgSrc = failedSrc === resolvedSrc ? FALLBACK_IMAGE : resolvedSrc
  const countdown = formatCountdown(sale.endsAt)

  const normalizedStyle = String(sale.highlightStyle || 'PULSE_ORANGE')
    .trim()
    .toUpperCase()
  const style = STYLE_MAP[normalizedStyle] || STYLE_MAP.PULSE_ORANGE
  const discount = computeDiscount(
    sale.originalPrice,
    sale.salePrice,
    sale.discountPercent,
  )
  const badgeText = sale.badgeText?.trim() || '⚡ FLASH SALE'

  const destination = sale.productId
    ? `/products/${sale.productId}`
    : sale.targetUrl?.trim() || '/products'
  const isExternal = /^https?:\/\//i.test(destination)

  const ctaContent = (
    <span
      className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${style.cta}`}
    >
      Grab deal
      <span aria-hidden="true">&rarr;</span>
    </span>
  )

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl ${style.card}`}
    >
      <div className="relative h-44 w-full overflow-hidden bg-gray-100">
        <img
          src={imgSrc}
          alt={sale.title}
          onError={() => {
            if (imgSrc !== FALLBACK_IMAGE) setFailedSrc(resolvedSrc)
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {sale.productId && (
          <QuickAdd
            product={{
              id: sale.productId,
              name: sale.title,
              stock: sale.stock,
            }}
            className="absolute bottom-2 right-2 z-10"
          />
        )}

        {/* Subtle shimmer sweep */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className={`flash-shimmer-sweep h-full w-1/2 bg-gradient-to-r from-transparent ${
              normalizedStyle === 'GLOW_GOLD'
                ? 'via-yellow-100/55'
                : 'via-white/35'
            } to-transparent`}
          />
        </div>

        {/* Animated badge */}
        <span
          className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 overflow-hidden rounded-full px-2.5 py-1 text-xs font-bold tracking-wide shadow-sm ${style.badge}`}
        >
          {normalizedStyle === 'PULSE_ORANGE' ? (
            <>
              <span className="flash-bolt-bounce">⚡</span>
              <span>{badgeText.replace(/^⚡\s*/, '')}</span>
            </>
          ) : (
            badgeText
          )}
          {normalizedStyle === 'GLOW_GOLD' && (
            <span
              aria-hidden="true"
              className="flash-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent"
            />
          )}
        </span>

        {/* Discount pill */}
        {discount > 0 && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-gray-900/90 px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
            -{discount}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="line-clamp-1 text-base font-bold text-gray-900">
            {sale.title}
          </h3>
          {sale.description && (
            <p className="mt-1 line-clamp-2 text-xs text-gray-600">
              {sale.description}
            </p>
          )}
        </div>

        <div className="mt-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-lg font-extrabold text-orange-600">
              {money(sale.salePrice)}
            </span>
            {Number(sale.originalPrice) > Number(sale.salePrice) && (
              <span className="text-xs font-medium text-gray-400 line-through">
                {money(sale.originalPrice)}
              </span>
            )}
          </div>

          {countdown && (
            <div
              className={`mt-2.5 flex items-center justify-between rounded-md border px-2.5 py-1.5 text-xs font-semibold ${style.timer}`}
            >
              <span>Ends in</span>
              <span className="font-mono tracking-wider">{countdown}</span>
            </div>
          )}

          {isExternal ? (
            <a
              href={destination}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              {ctaContent}
            </a>
          ) : (
            <Link to={destination} className="block">
              {ctaContent}
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
