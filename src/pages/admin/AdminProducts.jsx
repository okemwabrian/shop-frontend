import { useEffect, useRef, useState } from 'react'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { errorMessage, resolveMediaUrl } from '../../api/client.js'
import {
  createProduct,
  deleteProduct,
  getAdminFlashSales,
  updateProduct,
} from '../../api/admin.js'
import { getCategories, getProducts } from '../../api/shop.js'
import ErrorBox from '../../components/ErrorBox.jsx'
import Loading from '../../components/Loading.jsx'
import Pagination from '../../components/Pagination.jsx'
import { money } from '../../utils/format.js'

const inputClass =
  'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none'
const MAX_PRODUCT_IMAGES = 15
const blank = {
  name: '',
  description: '',
  price: '',
  stock: '',
  brand: '',
  imageUrl: '',
  categoryId: '',
}

function productImageEntries(product) {
  const entries = []
  const add = (entry) => {
    const url =
      typeof entry === 'string'
        ? entry
        : entry?.imageUrl || entry?.url || entry?.src
    if (url && !entries.some((image) => image.url === url)) {
      entries.push({ id: `saved-${entries.length}-${url}`, url })
    }
  }

  add(product.imageUrl || product.image || product.primaryImageUrl)
  const additional = product.images || product.imageUrls || []
  if (Array.isArray(additional)) additional.forEach(add)
  return entries.slice(0, MAX_PRODUCT_IMAGES)
}

export default function AdminProducts() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [form, setForm] = useState({ ...blank })
  const [imageSource, setImageSource] = useState('upload')
  const [imageEntries, setImageEntries] = useState([])
  const imageEntriesRef = useRef([])
  const [primaryImageId, setPrimaryImageId] = useState('')
  const [imageUrlDraft, setImageUrlDraft] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    return () => {
      imageEntriesRef.current.forEach((image) => {
        if (image.file) URL.revokeObjectURL(image.previewUrl)
      })
    }
  }, [])

  function replaceImageEntries(entries) {
    const retainedIds = new Set(entries.map((image) => image.id))
    imageEntriesRef.current.forEach((image) => {
      if (image.file && !retainedIds.has(image.id)) {
        URL.revokeObjectURL(image.previewUrl)
      }
    })
    imageEntriesRef.current = entries
    setImageEntries(entries)
  }

  const products = useQuery({
    queryKey: ['admin-products', q, page],
    queryFn: () => getProducts({ q: q || undefined, page, size: 10 }),
    placeholderData: keepPreviousData,
  })
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  })
  const flashSales = useQuery({
    queryKey: ['admin-flash-sales'],
    queryFn: getAdminFlashSales,
  })

  async function refreshProducts() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
      queryClient.invalidateQueries({ queryKey: ['products'] }),
      queryClient.invalidateQueries({ queryKey: ['stat'] }),
    ])
  }

  const save = useMutation({
    mutationFn: ({ id, formData }) =>
      id ? updateProduct(id, formData) : createProduct(formData),
    onSuccess: async (_result, { id }) => {
      toast.success(id ? 'Product updated' : 'Product created')
      closeForm()
      await refreshProducts()
    },
    onError: (error, { id }) => {
      const action = id ? 'update' : 'create'
      const message = `Could not ${action} product: ${errorMessage(error)}`
      setFormError(message)
      toast.error(message)
    },
  })
  const remove = useMutation({
    mutationFn: deleteProduct,
    onSuccess: async () => {
      toast.success('Product removed from the shop')
      setDeleteTarget(null)
      await refreshProducts()
    },
    onError: (error) =>
      toast.error(`Could not remove product: ${errorMessage(error)}`),
  })

  function openForm(product) {
    setEditing(product || {})
    setForm(
      product
        ? {
            name: product.name,
            description: product.description || '',
            price: String(product.price ?? ''),
            stock: String(product.stock ?? ''),
            brand: product.brand || '',
            imageUrl: product.imageUrl || product.image || '',
            categoryId: String(product.categoryId ?? ''),
          }
        : { ...blank },
    )
    const entries = product ? productImageEntries(product) : []
    replaceImageEntries(entries)
    setPrimaryImageId(entries[0]?.id || '')
    setImageUrlDraft('')
    setImageSource('upload')
    setFormError('')
  }

  function submit(event) {
    event.preventDefault()
    setFormError('')
    const formData = new FormData()
    formData.append('name', form.name.trim())
    formData.append('description', form.description)
    formData.append('price', String(Number(form.price)))
    formData.append('stock', String(Number(form.stock)))
    formData.append('brand', form.brand.trim())
    formData.append('categoryId', String(Number(form.categoryId)))
    const primaryImage =
      imageEntries.find((image) => image.id === primaryImageId) || imageEntries[0]
    const primaryIndex = Math.max(
      0,
      imageEntries.findIndex((image) => image.id === primaryImage?.id),
    )
    formData.append('imageUrl', primaryImage?.url || '')
    imageEntries
      .filter((image) => image.url)
      .forEach((image) => formData.append('imageUrls', image.url))
    formData.append('primaryImageIndex', String(primaryIndex))
    imageEntries
      .filter((image) => image.file && image.id !== primaryImage?.id)
      .forEach((image) => formData.append('images', image.file))
    if (primaryImage?.file) {
      formData.append('image', primaryImage.file)
    }
    save.mutate({ id: editing?.id, formData })
  }

  function closeForm() {
    setEditing(null)
    setForm({ ...blank })
    replaceImageEntries([])
    setPrimaryImageId('')
    setImageUrlDraft('')
    setImageSource('upload')
    setFormError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleFileSelect(files) {
    const selectedFiles = Array.from(files || [])
    if (selectedFiles.length === 0) return
    const validFiles = selectedFiles.filter((file) => file.type.startsWith('image/'))
    if (validFiles.length !== selectedFiles.length) {
      setFormError('Please select valid image files only.')
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
    const available = MAX_PRODUCT_IMAGES - imageEntriesRef.current.length
    if (available <= 0) {
      setFormError(`A product can have up to ${MAX_PRODUCT_IMAGES} images.`)
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    const accepted = validFiles.slice(0, available).map((file) => ({
      id: `upload-${crypto.randomUUID()}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }))
    const next = [...imageEntriesRef.current, ...accepted]
    replaceImageEntries(next)
    if (!primaryImageId && accepted[0]) setPrimaryImageId(accepted[0].id)
    if (validFiles.length > available) {
      setFormError(`Only ${available} more image${available === 1 ? '' : 's'} can be added (maximum ${MAX_PRODUCT_IMAGES}).`)
    } else if (validFiles.length === selectedFiles.length) {
      setFormError('')
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function addImageUrls() {
    const urls = imageUrlDraft
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean)
    if (!urls.length) return
    const invalid = urls.filter(
      (url) => !/^https?:\/\//i.test(url) && !url.startsWith('/uploads/'),
    )
    if (invalid.length) {
      setFormError('Enter image URLs beginning with https:// or /uploads/.')
      return
    }
    const existing = new Set(
      imageEntriesRef.current.map((image) => image.url).filter(Boolean),
    )
    const uniqueUrls = urls.filter((url) => {
      if (existing.has(url)) return false
      existing.add(url)
      return true
    })
    const available = MAX_PRODUCT_IMAGES - imageEntriesRef.current.length
    if (uniqueUrls.length > available) {
      setFormError(`Only ${available} more image${available === 1 ? '' : 's'} can be added (maximum ${MAX_PRODUCT_IMAGES}).`)
    } else {
      setFormError('')
    }
    const added = uniqueUrls.slice(0, Math.max(0, available)).map((url) => ({
      id: `url-${crypto.randomUUID()}`,
      url,
    }))
    const next = [...imageEntriesRef.current, ...added]
    replaceImageEntries(next)
    if (!primaryImageId && added[0]) setPrimaryImageId(added[0].id)
    setImageUrlDraft('')
  }

  function removeImage(id) {
    const next = imageEntriesRef.current.filter((image) => image.id !== id)
    replaceImageEntries(next)
    if (primaryImageId === id) setPrimaryImageId(next[0]?.id || '')
    setFormError('')
  }

  function setPrimary(id) {
    setPrimaryImageId(id)
    setFormError('')
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    handleFileSelect(event.dataTransfer?.files)
  }

  function setField(key) {
    return (event) => {
      setFormError('')
      setForm((current) => ({ ...current, [key]: event.target.value }))
    }
  }

  const data = products.data
  const flashSaleList = Array.isArray(flashSales.data)
    ? flashSales.data
    : flashSales.data?.content || []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Products</h1>
        <div className="flex gap-2">
          <input
            value={q}
            onChange={(event) => {
              setQ(event.target.value)
              setPage(0)
            }}
            placeholder="Search products..."
            aria-label="Search products"
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => openForm(null)}
            className="rounded-md bg-orange-600 px-4 py-2 text-sm font-semibold text-white"
          >
            New product
          </button>
        </div>
      </div>

      {editing !== null && (
        <form
          onSubmit={submit}
          className="grid gap-3 rounded-lg border border-orange-200 bg-white p-4 sm:grid-cols-2"
        >
          <h2 className="font-semibold sm:col-span-2">
            {editing.id ? `Edit: ${editing.name}` : 'New product'}
          </h2>
          <label className="sr-only" htmlFor="admin-product-name">Name</label>
          <input
            id="admin-product-name"
            value={form.name}
            onChange={setField('name')}
            placeholder="Name"
            required
            className={inputClass}
          />
          <label className="sr-only" htmlFor="admin-product-brand">Brand</label>
          <input
            id="admin-product-brand"
            value={form.brand}
            onChange={setField('brand')}
            placeholder="Brand"
            className={inputClass}
          />
          <label className="sr-only" htmlFor="admin-product-price">Price (KES)</label>
          <input
            id="admin-product-price"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={setField('price')}
            placeholder="Price (KES)"
            required
            className={inputClass}
          />
          <label className="sr-only" htmlFor="admin-product-stock">Stock</label>
          <input
            id="admin-product-stock"
            type="number"
            min="0"
            step="1"
            value={form.stock}
            onChange={setField('stock')}
            placeholder="Stock"
            required
            className={inputClass}
          />
          <label className="sr-only" htmlFor="admin-product-category">Category</label>
          <select
            id="admin-product-category"
            value={form.categoryId}
            onChange={setField('categoryId')}
            required
            className={inputClass}
          >
            <option value="">Choose a category</option>
            {(categories.data || []).map((category) => (
              <optgroup key={category.id} label={category.name}>
                <option value={category.id}>{category.name} (main)</option>
                {(category.children || []).map((child) => (
                  <option key={child.id} value={child.id}>
                    {child.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <section className="space-y-3 rounded-lg border border-gray-200 p-3 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-gray-800">Product images</h3>
              <span className="text-xs font-semibold text-gray-600">
                {imageEntries.length} / {MAX_PRODUCT_IMAGES} images
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={imageSource === 'upload'}
                onClick={() => {
                  setImageSource('upload')
                }}
                className={`rounded-md px-3 py-2 text-sm ${
                  imageSource === 'upload'
                    ? 'bg-orange-600 text-white'
                    : 'border border-gray-300 text-gray-700'
                }`}
              >
                Upload image
              </button>
              <button
                type="button"
                aria-pressed={imageSource === 'url'}
                onClick={() => {
                  setImageSource('url')
                }}
                className={`rounded-md px-3 py-2 text-sm ${
                  imageSource === 'url'
                    ? 'bg-orange-600 text-white'
                    : 'border border-gray-300 text-gray-700'
                }`}
              >
                Image URL
              </button>
            </div>
            {imageSource === 'upload' ? (
              <div
                onDragOver={(event) => {
                  event.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-lg border-2 border-dashed p-4 text-center ${
                  isDragging
                    ? 'border-orange-500 bg-orange-50'
                    : 'border-gray-300 bg-gray-50'
                }`}
              >
                <p className="py-3 text-sm text-gray-500">
                  Drop multiple images here or choose files to upload.
                </p>
                <label
                  htmlFor="admin-product-image-file"
                  className="mt-2 inline-block cursor-pointer text-sm font-medium text-orange-600 hover:text-orange-700"
                >
                  Browse images
                </label>
                <input
                  ref={fileInputRef}
                  id="admin-product-image-file"
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(event) =>
                    handleFileSelect(event.target.files)
                  }
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label htmlFor="admin-product-image-url" className="sr-only">
                  Paste image URLs, one per line
                </label>
                <textarea
                  id="admin-product-image-url"
                  value={imageUrlDraft}
                  onChange={(event) => setImageUrlDraft(event.target.value)}
                  placeholder={'Paste image URLs, one per line\nhttps://... or /uploads/...'}
                  rows={3}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={addImageUrls}
                  disabled={imageEntries.length >= MAX_PRODUCT_IMAGES}
                  className="rounded-md border border-orange-300 px-3 py-1.5 text-sm font-medium text-orange-700 disabled:opacity-50"
                >
                  Add image URLs
                </button>
              </div>
            )}
            {imageEntries.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {imageEntries.map((image, index) => {
                  const src = image.file
                    ? image.previewUrl
                    : resolveMediaUrl(image.url, '')
                  const isPrimary = image.id === primaryImageId
                  return (
                    <div
                      key={image.id}
                      className={`relative rounded-md border p-2 ${
                        isPrimary ? 'border-orange-500 ring-1 ring-orange-400' : 'border-gray-200'
                      }`}
                    >
                      <img
                        src={src}
                        alt={`Product image ${index + 1}`}
                        className="h-24 w-full rounded bg-gray-50 object-contain"
                      />
                      {isPrimary && (
                        <span className="absolute left-2 top-2 rounded bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Primary
                        </span>
                      )}
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => setPrimary(image.id)}
                          disabled={isPrimary}
                          className="text-xs font-medium text-orange-700 disabled:cursor-default disabled:opacity-50"
                        >
                          {isPrimary ? 'Main image' : 'Set primary'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(image.id)}
                          aria-label={`Remove image ${index + 1}`}
                          className="text-xs text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No product images added.</p>
            )}
          </section>
          <label className="sr-only" htmlFor="admin-product-description">Description</label>
          <textarea
            id="admin-product-description"
            value={form.description}
            onChange={setField('description')}
            rows={3}
            placeholder="Description"
            maxLength={2000}
            className={`${inputClass} sm:col-span-2`}
          />
          {categories.isError && (
            <div className="sm:col-span-2">
              <ErrorBox message={errorMessage(categories.error)} />
            </div>
          )}
          {formError && (
            <div className="sm:col-span-2">
              <ErrorBox message={formError} />
            </div>
          )}
          <div className="flex gap-3 sm:col-span-2">
            <button
              type="submit"
              disabled={save.isPending}
              className="rounded-md bg-orange-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {save.isPending ? 'Saving...' : 'Save product'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="text-sm text-gray-600"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {products.isError && <ErrorBox message={errorMessage(products.error)} />}
      {flashSales.isError && (
        <ErrorBox message={errorMessage(flashSales.error)} />
      )}
      {products.isPending && <Loading />}
      {data && (
        <div
          className={`overflow-x-auto rounded-lg border border-gray-200 bg-white ${
            products.isPlaceholderData ? 'opacity-60' : ''
          }`}
        >
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Category</th>
                <th className="p-3">Price</th>
                <th className="p-3">Stock</th>
                <th className="p-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {data.content.map((product) => (
                <tr key={product.id} className="border-t border-gray-100">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      {resolveMediaUrl(product.imageUrl || product.image) ? (
                        <img
                          src={resolveMediaUrl(
                            product.imageUrl || product.image,
                          )}
                          alt=""
                          className="h-12 w-12 shrink-0 rounded-md border border-gray-200 bg-gray-50 object-contain"
                        />
                      ) : (
                        <div
                          role="img"
                          aria-label="No product image"
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-[10px] text-gray-400"
                        >
                          No image
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium">{product.name}</p>
                        <p className="text-xs text-gray-500">{product.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">{product.categoryName}</td>
                  <td className="p-3">{money(product.price)}</td>
                  <td
                    className={`p-3 ${
                      product.stock === 0 ? 'font-semibold text-red-600' : ''
                    }`}
                  >
                    {product.stock}
                  </td>
                  <td className="space-x-3 p-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/admin/flash-sales', {
                          state: {
                            flashSaleProduct: product,
                            existingFlashSale: flashSaleList.find(
                              (sale) =>
                                String(sale.productId) === String(product.id),
                            ),
                          },
                        })
                      }
                      disabled={!flashSales.isSuccess}
                      className="text-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Flash sale
                    </button>
                    <button
                      type="button"
                      onClick={() => openForm(product)}
                      className="text-orange-600"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      disabled={remove.isPending}
                      className="text-red-600 disabled:opacity-60"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.content.length === 0 && (
            <p className="p-6 text-center text-gray-500">No products found.</p>
          )}
        </div>
      )}
      {data && (
        <Pagination
          page={page}
          totalPages={data.totalPages}
          onChange={setPage}
        />
      )}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !remove.isPending) {
              setDeleteTarget(null)
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            aria-describedby="delete-product-description"
            className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
          >
            <h2 id="delete-product-title" className="text-lg font-semibold">
              Remove product?
            </h2>
            <p
              id="delete-product-description"
              className="mt-2 text-sm text-gray-600"
            >
              Remove {deleteTarget.name} from the shop? This action cannot be
              undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => setDeleteTarget(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => remove.mutate(deleteTarget.id)}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {remove.isPending ? 'Removing...' : 'Remove product'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
