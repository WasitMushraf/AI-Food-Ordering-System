import { Link } from 'react-router-dom'
import { UtensilsCrossed } from 'lucide-react'

const currentYear = new Date().getFullYear()

const links = [
  { to: '/', label: 'Home' },
  { to: '/menu', label: 'Menu' },
  { to: '/cart', label: 'Cart' },
  { to: '/checkout', label: 'Checkout' },
  { to: '/orders', label: 'Orders' },
  { to: '/login', label: 'Log in' },
  { to: '/signup', label: 'Sign up' },
  { to: '/admin', label: 'Admin' },
]

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-stone-900 text-stone-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white">
              <UtensilsCrossed size={16} aria-hidden="true" />
            </span>
            <span className="text-lg">AI Food</span>
          </Link>
          <p className="mt-3 text-sm leading-6">
            AI-Powered Food Ordering &amp; Restaurant Management System. Browse
            dishes now while accounts, checkout, and database features come in
            upcoming phases.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-300">
            Quick Links
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {links.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-300">
            Project Note
          </p>
          <p className="mt-3 text-sm leading-6">
            Menu items shown here are sample data stored in React. Cart items
            stay in browser memory until you refresh, and no backend or database
            is connected yet.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-stone-400 sm:flex-row">
          <p>© {currentYear} AI Food Ordering System (University MVP)</p>
          <p>Built with React, Vite &amp; Tailwind CSS</p>
        </div>
      </div>
    </footer>
  )
}
