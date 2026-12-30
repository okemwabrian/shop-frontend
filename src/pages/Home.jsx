import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage, resolveMediaUrl } from '../api/client.js'
import { getCategories, getProducts } from '../api/shop.js'
import ErrorBox from '../components/ErrorBox.jsx'
import FlashSaleSection from '../components/FlashSaleSection.jsx'
import Loading from '../components/Loading.jsx'
import ProductCard from '../components/ProductCard.jsx'
import RecentlyViewed from '../components/RecentlyViewed.jsx'

export default function Home() {
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const promoProducts = products.filter((product) => product.stock !== 0).slice(0, 8)

  useEffect(() => {
    Promise.all([getCategories(), getProducts({ size: 8 })])
      .then(([categoryData, productPage]) => {
        setCategories(categoryData)
        setProducts(productPage.content)
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading />
  if (error) return <ErrorBox message={error} />

  return (
    <div className="space-y-10">
      <section className="rounded-xl bg-orange-600 p-8 text-white">
        <h1 className="text-3xl font-bold">Everything you need, delivered</h1>
        <p className="mt-2 max-w-xl text-orange-50">
          Phones, TVs, appliances, fashion, gaming and more at great prices.
        </p>
        <Link
          to="/products"
          className="mt-4 inline-block rounded-md bg-white px-5 py-2 font-semibold text-orange-600"
        >
          Shop now
        </Link>
      </section>

      <FlashSaleSection />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Shop by category</h2>
          <Link to="/products" className="text-sm text-orange-600">
            Browse all
          </Link>
        </div>
        {categories.length === 0 ? (
          <p className="text-gray-500">No categories yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-2">
            {categories.slice(0, 4).map((category) => {
              const categoryIds = [
                category.id,
                ...(category.children || []).map((child) => child.id),
              ]
              const categoryProduct = products.find((product) =>
                categoryIds.includes(product.categoryId),
              )
              const categoryImage = categoryProduct
                ? resolveMediaUrl(categoryProduct.imageUrl || categoryProduct.image)
                : ''

              return (
                <Link
                  key={category.id}
                  to={`/products?categoryId=${category.id}`}
                  className="group overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:border-orange-300 hover:shadow-md"
                >
                  <div className="flex min-h-36 items-center justify-center bg-orange-50 p-3">
                    {categoryImage ? (
                      <img
                        src={categoryImage}
                        alt=""
                        className="h-32 w-full object-contain transition group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-4xl font-bold text-orange-300">
                        {category.name.slice(0, 1)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <span className="font-semibold">{category.name}</span>
                    <span aria-hidden="true" className="text-orange-600">
                      &rarr;
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Deals and picks for you</h2>
          <Link to="/products" className="text-sm text-orange-600">
            See all deals
          </Link>
        </div>
        {promoProducts.length === 0 ? (
          <p className="text-gray-500">New deals are coming soon.</p>
        ) : (
          <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
            {promoProducts.map((product) => (
              <div key={product.id} className="w-56 shrink-0 snap-start sm:w-64">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Featured products</h2>
          <Link to="/products" className="text-sm text-orange-600">
            View all
          </Link>
        </div>
        {products.length === 0 ? (
          <p className="text-gray-500">No products yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
      <RecentlyViewed />
    </div>
  )
}
