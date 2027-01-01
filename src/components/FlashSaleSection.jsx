import { useEffect, useState } from 'react'
import { getActiveFlashSales } from '../api/shop.js'
import FlashSaleCard from './FlashSaleCard.jsx'

export default function FlashSaleSection() {
  const [sales, setSales] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [marqueePaused, setMarqueePaused] = useState(false)

  useEffect(() => {
    let active = true
    getActiveFlashSales()
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : (res?.content ?? res?.data?.content ?? [])
        setSales(list)
      })
      .catch((err) => {
        console.error('Failed to load active flash sales:', err)
        if (active) setSales([])
      })
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  if (!loaded || sales.length === 0) return null

  return (
    <section
      aria-label="Flash Sales"
      className="flash-sale-section rounded-2xl border border-orange-200 p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-600 to-red-600 text-base text-white shadow-sm">
            ⚡
          </span>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-gray-900">
              Flash Sales
            </h2>
            <p className="text-xs text-gray-600">
              Limited-time deals before the clock runs out
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {sales.length > 1 && (
            <button
              type="button"
              aria-controls="flash-sale-marquee-track"
              aria-label={
                marqueePaused
                  ? 'Resume flash sale marquee'
                  : 'Pause flash sale marquee'
              }
              aria-pressed={marqueePaused}
              onClick={() => setMarqueePaused((paused) => !paused)}
              className="flash-sale-marquee-control rounded-full border border-orange-200 bg-white/80 px-3 py-1 text-xs font-semibold text-orange-700 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              {marqueePaused ? 'Play' : 'Pause'}
            </button>
          )}
          <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
            </span>
            {sales.length} {sales.length === 1 ? 'deal' : 'deals'} live
          </span>
        </div>
      </div>

      <div className="flash-sale-marquee">
        <div
          id="flash-sale-marquee-track"
          className={`flash-sale-marquee-track ${sales.length < 2 ? 'is-static' : ''} ${marqueePaused ? 'is-paused' : ''}`}
          style={{
            '--flash-sale-marquee-duration': `${Math.max(18, sales.length * 5.5)}s`,
          }}
        >
          {(sales.length > 1 ? [0, 1] : [0]).map((copy) => (
            <div
              key={copy}
              className="flash-sale-marquee-group"
              aria-hidden={copy === 1}
              inert={copy === 1}
            >
              {sales.map((sale) => (
                <div key={sale.id} className="w-72 shrink-0">
                  <FlashSaleCard sale={sale} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
