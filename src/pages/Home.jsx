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
  const [marqueePaused, setMarqueePaused] = useState(false)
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
      <section className="home-hero rounded-3xl p-7 text-white sm:p-10">
        <div className="relative z-10">
          <p className="mb-3 inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-orange-50">
            YOUR EVERYDAY MARKETPLACE
          </p>
          <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            Everything you need, delivered
          </h1>
          <p className="mt-3 max-w-xl leading-6 text-orange-50">
            Phones, TVs, appliances, fashion, gaming and more at great prices.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-bold text-orange-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-orange-50"
          >
            Shop now <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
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
          <div className="flex items-center gap-3">
            {promoProducts.length > 0 && (
              <button
                type="button"
                aria-controls="home-deals-track"
                aria-label={
                  marqueePaused ? 'Resume moving deals' : 'Pause moving deals'
                }
                aria-pressed={marqueePaused}
                onClick={() => setMarqueePaused((paused) => !paused)}
                className="text-sm font-semibold text-orange-600 hover:text-orange-700"
              >
                {marqueePaused ? 'Play' : 'Pause'}
              </button>
            )}
            <Link to="/products" className="text-sm text-orange-600">
              See all deals
            </Link>
          </div>
        </div>
        {promoProducts.length === 0 ? (
          <p className="text-gray-500">New deals are coming soon.</p>
        ) : (
          <div className={`product-marquee ${marqueePaused ? 'is-paused' : ''}`}>
            <div id="home-deals-track" className="product-marquee-track">
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  className="product-marquee-group"
                  aria-hidden={copy === 1}
                  inert={copy === 1}
                >
                  {promoProducts.map((product) => (
                    <div key={product.id} className="w-56 shrink-0 sm:w-64">
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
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
