import { useEffect, useState } from 'react'
import { getActiveFlashSales } from '../api/shop.js'
import FlashSaleCard from './FlashSaleCard.jsx'

export default function FlashSaleSection() {
  const [sales, setSales] = useState([])
  const [loaded, setLoaded] = useState(false)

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
      className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-red-50/60 p-5 sm:p-6"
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
        <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
          </span>
          {sales.length} {sales.length === 1 ? 'deal' : 'deals'} live
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sales.map((sale) => (
          <FlashSaleCard key={sale.id} sale={sale} />
        ))}
      </div>
    </section>
  )
}
