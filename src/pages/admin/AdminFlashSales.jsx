import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useLocation, useNavigate } from 'react-router-dom'
import { errorMessage, resolveMediaUrl } from '../../api/client.js'
import {
  createFlashSale,
  deleteFlashSale,
  getAdminFlashSales,
  toggleFlashSale,
  updateFlashSale,
} from '../../api/admin.js'
import { getProducts } from '../../api/shop.js'
import ErrorBox from '../../components/ErrorBox.jsx'
import Loading from '../../components/Loading.jsx'
import { formatDate, money } from '../../utils/format.js'

const FALLBACK_THUMB = 'https://placehold.co/160x120/fff7ed/ea580c?text=Sale'

const inputClass =
  'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none'

const STYLE_OPTIONS = [
  {
    value: 'BLINK_RED',
    label: 'Blink Red',
    pillClass: 'bg-red-100 text-red-700 border-red-200',
  },
  {
    value: 'PULSE_ORANGE',
    label: 'Pulse Orange',
    pillClass: 'bg-orange-100 text-orange-700 border-orange-200',
  },
  {
    value: 'GLOW_GOLD',
    label: 'Glow Gold',
    pillClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
]

const STATUS_CLASS = {
  Active: 'bg-green-100 text-green-700',
  Scheduled: 'bg-blue-100 text-blue-700',
  Expired: 'bg-gray-100 text-gray-600',
  Paused: 'bg-yellow-100 text-yellow-800',
}

function getScheduleStatus(sale) {
  if (!sale.active) return 'Paused'
  const now = Date.now()
  if (sale.startsAt && new Date(sale.startsAt).getTime() > now) {
    return 'Scheduled'
  }
  if (sale.endsAt && new Date(sale.endsAt).getTime() <= now) {
    return 'Expired'
  }
  return 'Active'
}

function getDiscountPercent(sale) {
  if (typeof sale.discountPercent === 'number' && sale.discountPercent > 0) {
    return Math.round(sale.discountPercent)
  }
  const orig = Number(sale.originalPrice)
  const price = Number(sale.salePrice)
  if (orig > 0 && price >= 0 && price < orig) {
    return Math.round(((orig - price) / orig) * 100)
  }
  return 0
}

function discountForPrices(originalPrice, salePrice) {
  const original = Number(originalPrice)
  const sale = Number(salePrice)
  if (
    originalPrice === '' ||
    salePrice === '' ||
    !Number.isFinite(original) ||
    !Number.isFinite(sale) ||
    original <= 0 ||
    sale < 0 ||
    sale >= original
  ) {
    return ''
  }
  return String(Math.round(((original - sale) / original) * 100))
}

function toDateTimeLocal(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function buildFlashSaleFormData(form, imageFile) {
  const fd = new FormData()
  fd.append('title', form.title.trim())
  fd.append('description', form.description.trim())
  if (form.productId) fd.append('productId', String(form.productId))
  if (form.targetUrl.trim()) fd.append('targetUrl', form.targetUrl.trim())
  fd.append('originalPrice', String(form.originalPrice))
  fd.append('salePrice', String(form.salePrice))
  if (!imageFile && form.imageUrl) fd.append('imageUrl', form.imageUrl)
  fd.append('badgeText', form.badgeText.trim() || '⚡ FLASH SALE')
  fd.append('highlightStyle', form.highlightStyle)
  if (form.startsAt) fd.append('startsAt', new Date(form.startsAt).toISOString())
  if (form.endsAt) fd.append('endsAt', new Date(form.endsAt).toISOString())
  fd.append('displayOrder', String(Number(form.displayOrder) || 0))
  fd.append('active', String(Boolean(form.active)))
  if (imageFile) fd.append('image', imageFile)
  return fd
}

const blankForm = {
  title: '',
  description: '',
  productId: '',
  imageUrl: '',
  targetUrl: '',
  originalPrice: '',
  salePrice: '',
  discountPercent: '',
  badgeText: '⚡ FLASH SALE',
  highlightStyle: 'PULSE_ORANGE',
  startsAt: '',
  endsAt: '',
  displayOrder: '0',
  active: true,
}

function formForProduct(product) {
  const imageUrl = product?.imageUrl || product?.image || ''
  return {
    ...blankForm,
    ...(product
      ? {
          title: product.name || '',
          description: product.description || '',
          productId: String(product.id),
          originalPrice: String(product.price ?? ''),
          imageUrl,
        }
      : {}),
  }
}

function imageForSale(sale, fallbackProduct) {
  return (
    sale.imageUrl ||
    sale.image ||
    fallbackProduct?.imageUrl ||
    fallbackProduct?.image ||
    ''
  )
}

function formForSale(sale, fallbackProduct = null) {
  return {
    ...blankForm,
    title: sale.title || fallbackProduct?.name || '',
    description: sale.description || fallbackProduct?.description || '',
    productId: String(sale.productId ?? fallbackProduct?.id ?? ''),
    imageUrl: imageForSale(sale, fallbackProduct),
    targetUrl: sale.targetUrl || '',
    originalPrice: String(
      sale.originalPrice ?? fallbackProduct?.price ?? '',
    ),
    salePrice: String(sale.salePrice ?? ''),
    discountPercent: String(getDiscountPercent(sale) || ''),
    badgeText: sale.badgeText || '⚡ FLASH SALE',
    highlightStyle: sale.highlightStyle || 'PULSE_ORANGE',
    startsAt: toDateTimeLocal(sale.startsAt),
    endsAt: toDateTimeLocal(sale.endsAt),
    displayOrder: String(sale.displayOrder ?? 0),
    active: Boolean(sale.active),
  }
}

export default function AdminFlashSales() {
  const queryClient = useQueryClient()
  const location = useLocation()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const requestedProduct = location.state?.flashSaleProduct || null
  const requestedSale = location.state?.existingFlashSale || null
  const [modalOpen, setModalOpen] = useState(Boolean(requestedProduct))
  const [editingSale, setEditingSale] = useState(requestedSale)
  const [form, setForm] = useState(() =>
    requestedSale
      ? formForSale(requestedSale, requestedProduct)
      : formForProduct(requestedProduct),
  )
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(() =>
    resolveMediaUrl(
      requestedSale
        ? imageForSale(requestedSale, requestedProduct)
        : requestedProduct?.imageUrl || requestedProduct?.image,
      '',
    ),
  )
  const [isDragging, setIsDragging] = useState(false)
  const [formError, setFormError] = useState('')
  const [togglingId, setTogglingId] = useState(null)

  const salesQuery = useQuery({
    queryKey: ['admin-flash-sales'],
    queryFn: getAdminFlashSales,
  })

  const productsQuery = useQuery({
    queryKey: ['admin-flash-sales-products'],
    queryFn: () => getProducts({ size: 100 }),
  })

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  useEffect(() => {
    if (location.state?.flashSaleProduct) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.key, location.pathname, location.state, navigate])

  async function refreshFlashSales() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-flash-sales'] }),
      queryClient.invalidateQueries({ queryKey: ['products'] }),
    ])
  }

  const saveMutation = useMutation({
    mutationFn: ({ id, formData }) =>
      id ? updateFlashSale(id, formData) : createFlashSale(formData),
    onSuccess: async () => {
      toast.success(editingSale ? 'Flash sale updated' : 'Flash sale created')
      closeModal()
      await refreshFlashSales()
    },
    onError: (err) => {
      const msg = errorMessage(err)
      setFormError(msg)
      toast.error(msg)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteFlashSale,
    onSuccess: async () => {
      toast.success('Flash sale deleted')
      await refreshFlashSales()
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  async function handleToggleActive(sale) {
    setTogglingId(sale.id)
    try {
      await toggleFlashSale(sale.id)
      toast.success(sale.active ? 'Flash sale paused' : 'Flash sale activated')
      await refreshFlashSales()
    } catch (err) {
      const status = err?.response?.status
      if (status === 404 || status === 405) {
        try {
          const fd = buildFlashSaleFormData(
            {
              title: sale.title || '',
              description: sale.description || '',
              productId: sale.productId ? String(sale.productId) : '',
              targetUrl: sale.targetUrl || '',
              originalPrice: String(sale.originalPrice ?? ''),
              salePrice: String(sale.salePrice ?? ''),
              badgeText: sale.badgeText || '⚡ FLASH SALE',
              highlightStyle: sale.highlightStyle || 'PULSE_ORANGE',
              startsAt: toDateTimeLocal(sale.startsAt),
              endsAt: toDateTimeLocal(sale.endsAt),
              displayOrder: String(sale.displayOrder ?? 0),
              active: !sale.active,
            },
            null,
          )
          await updateFlashSale(sale.id, fd)
          toast.success(sale.active ? 'Flash sale paused' : 'Flash sale activated')
          await refreshFlashSales()
          return
        } catch (fallbackErr) {
          toast.error(errorMessage(fallbackErr))
          return
        }
      }
      toast.error(errorMessage(err))
    } finally {
      setTogglingId(null)
    }
  }

  function openCreate(product = null) {
    setEditingSale(null)
    const nextForm = formForProduct(product)
    setForm(nextForm)
    setImageFile(null)
    setPreviewUrl(resolveMediaUrl(nextForm.imageUrl, ''))
    setFormError('')
    setIsDragging(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setModalOpen(true)
  }

  function openEdit(sale, fallbackProduct = null) {
    const linkedProduct =
      productOptions.find(
        (product) => String(product.id) === String(sale.productId),
      ) || fallbackProduct
    const nextForm = formForSale(sale, linkedProduct)
    setEditingSale(sale)
    setForm(nextForm)
    setImageFile(null)
    setPreviewUrl(resolveMediaUrl(nextForm.imageUrl, ''))
    setFormError('')
    setIsDragging(false)
    setModalOpen(true)
  }

  function closeModal() {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setModalOpen(false)
    setEditingSale(null)
    setForm({ ...blankForm })
    setImageFile(null)
    setPreviewUrl('')
    setFormError('')
    setIsDragging(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleFileSelect(file) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (PNG, JPG, WebP, etc.).')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setImageFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setFormError('')
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer?.files?.[0]
    if (file) handleFileSelect(file)
  }

  function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const orig = Number(form.originalPrice)
    const sale = Number(form.salePrice)
    if (!form.title.trim()) {
      setFormError('Title is required.')
      return
    }
    if (Number.isNaN(orig) || orig <= 0) {
      setFormError('Original price must be greater than 0.')
      return
    }
    if (Number.isNaN(sale) || sale < 0 || sale >= orig) {
      setFormError('Sale price must be 0 or more and less than the original price.')
      return
    }
    if (form.startsAt && form.endsAt) {
      if (new Date(form.endsAt).getTime() <= new Date(form.startsAt).getTime()) {
        setFormError('End time must be after start time.')
        return
      }
    }

    const formData = buildFlashSaleFormData(form, imageFile)
    saveMutation.mutate({ id: editingSale?.id, formData })
  }

  function setField(key) {
    return (event) => {
      const rawValue =
        event.target.type === 'checkbox'
          ? event.target.checked
          : event.target.value
      const value =
        key === 'discountPercent' && rawValue !== ''
          ? String(Number(rawValue))
          : rawValue
      if (key === 'productId' && value) {
        const product = productOptions.find(
          (entry) => String(entry.id) === String(value),
        )
        if (product) {
          const imageUrl = product.imageUrl || product.image || ''
          setImageFile(null)
          setPreviewUrl(resolveMediaUrl(imageUrl, ''))
          if (fileInputRef.current) fileInputRef.current.value = ''
          setForm((prev) => ({
            ...prev,
            productId: String(product.id),
            title: product.name || '',
            description: product.description || '',
            originalPrice: String(product.price ?? ''),
            salePrice: '',
            discountPercent: '',
            imageUrl,
          }))
          setFormError('')
          return
        }
      }
      setForm((prev) => {
        const next = { ...prev, [key]: value }
        if (key === 'salePrice' || key === 'originalPrice') {
          next.discountPercent = discountForPrices(
            next.originalPrice,
            next.salePrice,
          )
        }
        if (key === 'discountPercent' && value !== '') {
          const original = Number(prev.originalPrice)
          const percent = Number(value)
          if (
            Number.isFinite(original) &&
            Number.isFinite(percent) &&
            original > 0 &&
            percent >= 0 &&
            percent <= 100
          ) {
            next.salePrice = String(
              Math.round((original * (100 - percent)) / 100 * 100) / 100,
            )
          }
        }
        return next
      })
      setFormError('')
    }
  }

  const salesList = Array.isArray(salesQuery.data)
    ? salesQuery.data
    : salesQuery.data?.content || []
  const productOptions = productsQuery.data?.content || []
  const calculatorDiscount = discountForPrices(
    form.originalPrice,
    form.salePrice,
  )
  const hasCalculatedDiscount = calculatorDiscount !== ''

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Flash Sales</h1>
          <p className="text-sm text-gray-500">
            Schedule limited-time promotions with custom badges and countdowns.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-md bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-700"
        >
          + New Flash Sale
        </button>
      </div>

      {salesQuery.isLoading ? (
        <Loading />
      ) : salesQuery.isError ? (
        <ErrorBox message={errorMessage(salesQuery.error)} />
      ) : salesList.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-600">No flash sales created yet.</p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-3 rounded-md bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Create your first flash sale
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Sale</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Style</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {salesList.map((sale) => {
                const status = getScheduleStatus(sale)
                const discount = getDiscountPercent(sale)
                const styleMeta =
                  STYLE_OPTIONS.find((s) => s.value === sale.highlightStyle) ||
                  STYLE_OPTIONS[1]
                const thumb = resolveMediaUrl(
                  sale.imageUrl || sale.image,
                  FALLBACK_THUMB,
                )

                return (
                  <tr key={sale.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={thumb}
                          alt={sale.title}
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_THUMB) {
                              e.currentTarget.src = FALLBACK_THUMB
                            }
                          }}
                          className="h-12 w-16 shrink-0 rounded-md border border-gray-200 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900">
                            {sale.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {sale.endsAt
                              ? `Ends ${formatDate(sale.endsAt)}`
                              : 'No end date'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-bold text-orange-600">
                        {money(sale.salePrice)}
                      </p>
                      <p className="text-xs text-gray-400 line-through">
                        {money(sale.originalPrice)}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded-full bg-gray-900 px-2.5 py-0.5 text-xs font-bold text-white">
                        -{discount}%
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASS[status]}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${styleMeta.pillClass}`}
                      >
                        {styleMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(sale.active)}
                        aria-label={`Toggle ${sale.title} active`}
                        disabled={togglingId === sale.id}
                        onClick={() => handleToggleActive(sale)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                          sale.active ? 'bg-orange-600' : 'bg-gray-300'
                        } disabled:opacity-50`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            sale.active ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(sale)}
                          className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => {
                            if (window.confirm(`Delete "${sale.title}"?`)) {
                              deleteMutation.mutate(sale.id)
                            }
                          }}
                          className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="flash-sale-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="flash-sale-modal-title"
                className="text-xl font-bold text-gray-900"
              >
                {editingSale ? `Edit: ${editingSale.title}` : 'New Flash Sale'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-md px-2 py-1 text-gray-500 hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  Link to existing product (optional)
                </span>
                <select
                  value={form.productId}
                  onChange={setField('productId')}
                  className={inputClass}
                >
                  <option value="">-- None --</option>
                  {form.productId &&
                    !productOptions.some(
                      (product) =>
                        String(product.id) === String(form.productId),
                    ) && (
                      <option value={form.productId}>{form.title}</option>
                    )}
                  {productOptions.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>
              {productsQuery.isError && (
                <ErrorBox message={errorMessage(productsQuery.error)} />
              )}

              {/* Drag-and-drop image upload */}
              <div>
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  Promo / Product Image
                </span>
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition ${
                    isDragging
                      ? 'border-orange-500 bg-orange-50'
                      : 'border-gray-300 hover:border-orange-400 hover:bg-gray-50'
                  }`}
                >
                  {previewUrl ? (
                    <div className="relative w-full">
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="mx-auto max-h-44 rounded-lg object-contain"
                      />
                      <p className="mt-2 text-xs text-gray-500">
                        Click or drag a new image to replace
                      </p>
                    </div>
                  ) : (
                    <div className="py-4">
                      <p className="text-sm font-medium text-gray-700">
                        Drag &amp; drop an image here, or click to browse
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        PNG, JPG, WebP supported
                      </p>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files?.[0])}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Title *
                  </span>
                  <input
                    value={form.title}
                    onChange={setField('title')}
                    placeholder="e.g. Weekend Mega Deal: Smart TV 55&quot;"
                    required
                    className={inputClass}
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Description
                  </span>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={setField('description')}
                    placeholder="Short promo copy..."
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Original Price (KES) *
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={form.originalPrice}
                    onChange={setField('originalPrice')}
                    required
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Sale Price (KES) *
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.salePrice}
                    onChange={setField('salePrice')}
                    required
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Discount (% off)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={form.discountPercent}
                    onChange={setField('discountPercent')}
                    className={inputClass}
                  />
                </label>

                <div
                  aria-live="polite"
                  className="flex items-center rounded-md bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-800 sm:col-span-2"
                >
                  {hasCalculatedDiscount
                    ? `${money(Number(form.originalPrice) - Number(form.salePrice))} off • -${calculatorDiscount}%`
                    : 'Enter a lower sale price or discount to calculate savings.'}
                </div>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Badge Text
                  </span>
                  <input
                    value={form.badgeText}
                    onChange={setField('badgeText')}
                    placeholder="⚡ FLASH SALE"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Highlight Style
                  </span>
                  <select
                    value={form.highlightStyle}
                    onChange={setField('highlightStyle')}
                    className={inputClass}
                  >
                    {STYLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Target URL (optional)
                  </span>
                  <input
                    value={form.targetUrl}
                    onChange={setField('targetUrl')}
                    placeholder="/products?categoryId=1 or https://..."
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Starts At
                  </span>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={setField('startsAt')}
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Ends At
                  </span>
                  <input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={setField('endsAt')}
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700">
                    Display Order
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={form.displayOrder}
                    onChange={setField('displayOrder')}
                    className={inputClass}
                  />
                </label>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={setField('active')}
                      className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      Active immediately
                    </span>
                  </label>
                </div>
              </div>

              {formError && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="rounded-md bg-orange-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-orange-400"
                >
                  {saveMutation.isPending
                    ? 'Saving...'
                    : editingSale
                      ? 'Save Changes'
                      : 'Create Flash Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
