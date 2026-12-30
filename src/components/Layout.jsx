import { useLayoutEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import ChatWidget from './ChatWidget.jsx'
import Footer from './Footer.jsx'
import Navbar from './Navbar.jsx'
import ScrollToTop from './ScrollToTop.jsx'
import WhatsAppButton from './WhatsAppButton.jsx'

function initialTheme() {
  const savedTheme = localStorage.getItem('sokochap-theme')
  if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export default function Layout() {
  const [theme, setTheme] = useState(initialTheme)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('sokochap-theme', theme)
  }, [theme])

  return (
    <div className="app-shell flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <ScrollToTop />
      <Toaster position="top-right" />
      <Navbar
        theme={theme}
        onToggleTheme={() =>
          setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
        }
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
      <Footer />
      <WhatsAppButton />
      <ChatWidget />
    </div>
  )
}
