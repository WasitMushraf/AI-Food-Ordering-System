import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../data/menuItems'
import { useCart } from '../hooks/useCart'

export default function PlaceholderPage({ title, message, showCart = false, form }) {
  const { items, itemCount, total } = useCart()
  const [note, setNote] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setNote('Nothing was sent. This form is only a placeholder.')
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-stone-900">{title}</h1>
      <p className="mt-3 leading-7 text-stone-600">{message}</p>

      {showCart && (
        <div className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <p className="font-semibold text-stone-900">
            {itemCount === 0
              ? 'The cart is empty.'
              : `${itemCount} item${itemCount === 1 ? '' : 's'} in your cart.`}
          </p>
          {items.length > 0 && (
            <ul className="mt-4 space-y-2 text-sm text-stone-700">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span>{formatPrice(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
          )}
          {items.length > 0 && (
            <p className="mt-4 font-semibold text-stone-900">Total {formatPrice(total)}</p>
          )}
        </div>
      )}

      {form && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <label className="block text-sm font-semibold text-stone-700">
            Email
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-normal outline-none focus:border-orange-500"
            />
          </label>
          <label className="block text-sm font-semibold text-stone-700">
            Password
            <input
              type="password"
              name="password"
              required
              minLength={8}
              autoComplete={form === 'signup' ? 'new-password' : 'current-password'}
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-normal outline-none focus:border-orange-500"
            />
          </label>
          <button
            type="submit"
            className="rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600"
          >
            {form === 'signup' ? 'Create account' : 'Log in'}
          </button>
          {note && (
            <p className="text-sm text-stone-700" role="status">
              {note}
            </p>
          )}
          <p className="text-sm text-stone-600">
            {form === 'signup' ? (
              <Link to="/login" className="font-semibold text-orange-700">
                Go to the login screen
              </Link>
            ) : (
              <Link to="/signup" className="font-semibold text-orange-700">
                Go to the sign-up screen
              </Link>
            )}
          </p>
        </form>
      )}
    </div>
  )
}
