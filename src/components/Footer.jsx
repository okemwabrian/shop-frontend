import { Link } from 'react-router-dom'

const heading = 'mb-3 text-sm font-bold uppercase tracking-wider text-gray-900'
const link = 'block py-1 text-sm text-gray-500 transition hover:translate-x-0.5 hover:text-orange-600'
const currentYear = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="site-footer mt-12 border-t border-orange-100 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <img
            src="/sokochap-logo.svg"
            alt="SokoChap"
            className="brand-logo h-11 w-auto"
          />
          <p className="mt-3 max-w-xs text-sm leading-6 text-gray-500">
            Your market, delivered ChapChap. Find everyday essentials and great
            deals from one easy place.
          </p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
            <span className="h-2 w-2 rounded-full bg-orange-500" />
            Shop local. Shop smart.
          </span>
        </div>
        <div>
          <p className={heading}>Shop</p>
          <Link to="/" className={link}>Home</Link>
          <Link to="/products" className={link}>All products</Link>
          <Link to="/orders" className={link}>My orders</Link>
        </div>
        <div>
          <p className={heading}>Your account</p>
          <Link to="/account" className={link}>My account</Link>
          <Link to="/wishlist" className={link}>Wishlist</Link>
          <Link to="/cart" className={link}>Shopping cart</Link>
        </div>
        <div>
          <p className={heading}>Help and legal</p>
          <Link to="/help" className={link}>Help centre</Link>
          <Link to="/support" className={link}>Support tickets</Link>
          <Link to="/privacy" className={link}>Privacy policy</Link>
          <Link to="/terms" className={link}>Terms and conditions</Link>
        </div>
      </div>
      <div className="border-t border-gray-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-gray-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>&copy; {currentYear} SokoChap. All rights reserved.</p>
          <p>Made for easier shopping in Kenya.</p>
        </div>
      </div>
    </footer>
  )
}
