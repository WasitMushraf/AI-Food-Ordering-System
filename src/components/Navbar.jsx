import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingCart,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'

const baseLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/menu', label: 'Menu' },
  { to: '/orders', label: 'Orders' },
]

function navClass({ isActive }) {
  return `rounded-full px-3 py-2 text-sm font-semibold transition ${
    isActive
      ? 'bg-orange-500 text-white'
      : 'text-stone-200 hover:bg-white/10 hover:text-white'
  }`
}

function mobileNavClass({ isActive }) {
  return `block w-full rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
    isActive
      ? 'bg-orange-500 text-white'
      : 'text-stone-200 hover:bg-white/10 hover:text-white'
  }`
}

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { itemCount } = useCart()
  const { user, profile, isAdmin, loading, signOut } = useAuth()
  const navigate = useNavigate()

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email || ''

  function closeMenu() {
    setOpen(false)
  }

  async function handleLogout() {
    await signOut()
    closeMenu()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-stone-900 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold" onClick={closeMenu}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500 text-white">
            <UtensilsCrossed size={18} aria-hidden="true" />
          </span>
          <span>AI Food</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {baseLinks.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
              {link.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} aria-hidden="true" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            to="/cart"
            className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-3 py-2 text-sm font-semibold text-stone-900 transition hover:bg-amber-200"
          >
            <ShoppingCart size={16} aria-hidden="true" />
            Cart
            <span className="rounded-full bg-stone-900 px-2 py-0.5 text-xs text-white">
              {itemCount}
            </span>
          </Link>

          {loading ? null : user ? (
            <>
              <span
                title={user.email}
                className="inline-flex max-w-[160px] items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-sm font-medium text-stone-100"
              >
                <User size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
                <span className="truncate">{displayName}</span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-2 text-sm font-semibold transition hover:bg-white/10"
              >
                <LogOut size={15} aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-full border border-white/20 px-3 py-2 text-sm font-semibold transition hover:bg-white/10"
            >
              Log in
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/cart"
            onClick={closeMenu}
            aria-label={`Cart, ${itemCount} items`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-amber-300 text-stone-900"
          >
            <ShoppingCart size={18} aria-hidden="true" />
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-stone-900 px-1 text-[11px] font-bold text-white ring-2 ring-stone-900">
              {itemCount}
            </span>
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((current) => !current)}
          >
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          className="space-y-2 border-t border-white/10 px-4 py-4 md:hidden"
          aria-label="Mobile"
        >
          {baseLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={mobileNavClass}
              onClick={closeMenu}
            >
              {link.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/admin" className={mobileNavClass} onClick={closeMenu}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} aria-hidden="true" />
                Admin
              </span>
            </NavLink>
          )}
          <Link
            to="/cart"
            onClick={closeMenu}
            className="flex items-center justify-between rounded-2xl bg-amber-300 px-3 py-2.5 text-sm font-semibold text-stone-900"
          >
            <span>Cart</span>
            <span className="rounded-full bg-stone-900 px-2 py-0.5 text-xs text-white">
              {itemCount}
            </span>
          </Link>

          {loading ? null : user ? (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-3 py-2.5 text-sm text-stone-100">
                <User size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
                <span className="truncate">{displayName}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 px-3 py-2.5 text-sm font-semibold transition hover:bg-white/10"
              >
                <LogOut size={15} aria-hidden="true" />
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={closeMenu}
              className="block rounded-2xl border border-white/15 px-3 py-2.5 text-center text-sm font-semibold transition hover:bg-white/10"
            >
              Log in
            </Link>
          )}
        </nav>
      )}
    </header>
  )
}
