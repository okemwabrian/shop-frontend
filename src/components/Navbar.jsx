import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import NotificationBell from './NotificationBell.jsx'
import SearchBox from './SearchBox.jsx'

const linkClass = ({ isActive }) =>
  isActive
    ? 'rounded-full bg-orange-50 px-3 py-2 font-semibold text-orange-700'
    : 'rounded-full px-3 py-2 text-gray-700 transition hover:bg-gray-50 hover:text-orange-600'

const badgeClass =
  'absolute -top-2 right-0 rounded-full bg-orange-600 px-1.5 text-xs text-white'
const menuItem = 'block w-full px-4 py-2 text-left text-sm hover:bg-gray-50'

export default function Navbar({ theme, onToggleTheme }) {
  const { user, logout } = useAuth()
  const { cart } = useCart()
  const [open, setOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const close = () => setOpen(false)
  const closeMobile = () => setMobileOpen(false)

  return (
    <header className="site-header sticky top-0 z-20 border-b border-gray-200 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:flex-nowrap sm:gap-3 sm:px-6">
        <Link to="/" aria-label="SokoChap home" className="shrink-0">
          <img
            src="/sokochap-logo.svg"
            alt="SokoChap"
            className="brand-logo h-10 w-auto sm:h-11"
          />
        </Link>
        <nav className="hidden gap-1 text-sm sm:flex">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/products" className={linkClass}>
            Shop
          </NavLink>
          <NavLink to="/help" className={linkClass}>
            Help
          </NavLink>
        </nav>
        <div className="hidden min-w-0 flex-1 sm:block">
          <SearchBox />
        </div>
        <Link
          to="/cart"
          className="relative ml-auto rounded-full px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-orange-700 sm:ml-0"
        >
          <span className="inline-flex items-center gap-1.5">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L22 8H6" />
              <circle cx="10" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
            </svg>
            Cart
          </span>
          {cart.totalItems > 0 && <span className={badgeClass}>{cart.totalItems}</span>}
        </Link>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="theme-toggle inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition hover:border-orange-300 hover:text-orange-600"
        >
          {theme === 'dark' ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M20.5 15.2A8.5 8.5 0 0 1 8.8 3.5 8.5 8.5 0 1 0 20.5 15.2Z" />
            </svg>
          )}
        </button>

        {user ? (
          <>
            <div className="hidden sm:block">
              <NotificationBell />
            </div>
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setOpen((current) => !current)}
                className="rounded-full px-3 py-2 text-sm font-semibold transition hover:bg-gray-50 hover:text-orange-700"
              >
                Hi, {(user.fullName || user.name || 'there').split(' ')[0]} &#9662;
              </button>
              {open && (
                <>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={close}
                    className="fixed inset-0 z-10 cursor-default"
                  />
                  <div className="absolute right-0 z-20 mt-2 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                    <Link to="/orders" onClick={close} className={menuItem}>
                      My orders
                    </Link>
                    <Link to="/wishlist" onClick={close} className={menuItem}>
                      Wishlist
                    </Link>
                    <Link to="/account" onClick={close} className={menuItem}>
                      My account
                    </Link>
                    <Link to="/support" onClick={close} className={menuItem}>
                      Support tickets
                    </Link>
                    {['ADMIN', 'SUPPORT'].includes(String(user.role || '').toUpperCase()) && (
                      <Link to="/admin" onClick={close} className={menuItem}>
                        Admin area
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        close()
                        logout()
                      }}
                      className={`${menuItem} text-red-600`}
                    >
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        ) : (
          <Link
            to="/login"
            className="hidden rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white sm:inline-flex"
          >
            Login
          </Link>
        )}

        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileOpen((current) => !current)}
          className="rounded-full border border-gray-300 p-2 text-gray-700 transition hover:border-orange-300 hover:text-orange-700 sm:hidden"
        >
          {mobileOpen ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>

        <div className="order-last min-w-0 basis-full sm:hidden">
          <SearchBox />
        </div>

        {mobileOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="order-last basis-full space-y-1 border-t border-gray-100 pt-3 sm:hidden"
          >
            <NavLink to="/" end onClick={closeMobile} className={({ isActive }) => `${menuItem} ${linkClass({ isActive })}`}>
              Home
            </NavLink>
            <NavLink to="/products" onClick={closeMobile} className={({ isActive }) => `${menuItem} ${linkClass({ isActive })}`}>
              Shop
            </NavLink>
            <NavLink to="/help" onClick={closeMobile} className={({ isActive }) => `${menuItem} ${linkClass({ isActive })}`}>
              Help
            </NavLink>
            {user ? (
              <>
                <div className="px-4 py-2">
                  <NotificationBell />
                </div>
                <Link to="/orders" onClick={closeMobile} className={menuItem}>My orders</Link>
                <Link to="/wishlist" onClick={closeMobile} className={menuItem}>Wishlist</Link>
                <Link to="/account" onClick={closeMobile} className={menuItem}>My account</Link>
                <Link to="/support" onClick={closeMobile} className={menuItem}>Support tickets</Link>
                {['ADMIN', 'SUPPORT'].includes(String(user.role || '').toUpperCase()) && (
                  <Link to="/admin" onClick={closeMobile} className={menuItem}>Admin area</Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    closeMobile()
                    logout()
                  }}
                  className={`${menuItem} text-left text-red-600`}
                >
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" onClick={closeMobile} className={menuItem}>
                Login
              </Link>
            )}
          </nav>
        )}
      </div>
    </header>
  )
}
