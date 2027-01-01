import { Link } from 'react-router-dom'
import {
  ArrowRight,
  LogIn,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { formatPrice } from '../data/menuItems'

export default function Cart() {
  const { user } = useAuth()
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    freeDeliveryThreshold,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart()

  const remainingForFreeDelivery = Math.max(0, freeDeliveryThreshold - subtotal)

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-300 text-stone-900">
            <ShoppingBag size={26} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-3xl font-bold text-stone-900">Your cart is empty</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
            Looks like you have not added any dishes yet. Explore the menu to find
            something delicious.
          </p>
          <Link
            to="/menu"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            Browse menu
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Your Cart</h1>
          <p className="mt-1 text-sm text-stone-600">
            {itemCount} {itemCount === 1 ? 'item' : 'items'} saved in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 size={15} aria-hidden="true" />
          Clear cart
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Cart Items List */}
        <section className="space-y-4" aria-label="Cart items">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <Link to={`/product/${item.id}`} className="shrink-0">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-24 w-full rounded-xl bg-stone-200 object-cover sm:w-28"
                  />
                ) : (
                  <div className="flex h-24 w-full items-center justify-center rounded-xl bg-stone-200 text-stone-500 sm:w-28">
                    <ShoppingBag size={24} aria-hidden="true" />
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col gap-1">
                {item.category && (
                  <span className="w-fit rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                    {item.category}
                  </span>
                )}
                <Link
                  to={`/product/${item.id}`}
                  className="text-lg font-semibold text-stone-900 hover:text-orange-600"
                >
                  {item.name}
                </Link>
                <p className="text-sm text-stone-500">
                  {formatPrice(item.price)} each
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-3">
                <div className="inline-flex items-center rounded-full bg-stone-100 ring-1 ring-stone-200">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    aria-label={`Decrease quantity of ${item.name}`}
                    className="px-3 py-1.5 text-stone-700 transition hover:text-orange-600"
                  >
                    <Minus size={15} />
                  </button>
                  <span className="min-w-8 text-center text-sm font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    aria-label={`Increase quantity of ${item.name}`}
                    className="px-3 py-1.5 text-stone-700 transition hover:text-orange-600"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <div className="flex items-center gap-4">
                  <p className="text-base font-bold text-stone-900">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-full p-2 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* Order Summary Card */}
        <aside className="h-fit rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-stone-900">Order Summary</h2>

          <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-amber-50 p-3 text-xs text-stone-700 ring-1 ring-amber-200">
            <Truck size={16} className="mt-0.5 shrink-0 text-orange-600" aria-hidden="true" />
            {deliveryFee === 0 ? (
              <p>
                <strong>Free delivery unlocked!</strong> Your order qualifies for free
                campus delivery.
              </p>
            ) : (
              <p>
                Add <strong>{formatPrice(remainingForFreeDelivery)}</strong> more to get{' '}
                <strong>free delivery</strong> (orders {formatPrice(freeDeliveryThreshold)}+).
              </p>
            )}
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between text-stone-600">
              <dt>Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})</dt>
              <dd className="font-semibold text-stone-900">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between text-stone-600">
              <dt>Delivery fee</dt>
              <dd className="font-semibold text-stone-900">
                {deliveryFee === 0 ? (
                  <span className="text-green-700">Free</span>
                ) : (
                  formatPrice(deliveryFee)
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-stone-200 pt-3 text-base font-bold text-stone-900">
              <dt>Total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>

          {user ? (
            <Link
              to="/checkout"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              Proceed to Checkout
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <div className="mt-6 space-y-3">
              <div className="rounded-2xl bg-stone-900 p-4 text-xs text-stone-200">
                Please log in to place your order and track delivery status.
              </div>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                <LogIn size={16} aria-hidden="true" />
                Log in to Checkout
              </Link>
              <Link
                to="/checkout"
                className="block text-center text-xs font-semibold text-stone-500 underline hover:text-stone-800"
              >
                Continue to checkout preview
              </Link>
            </div>
          )}

          <Link
            to="/menu"
            className="mt-4 block text-center text-sm font-semibold text-orange-700 hover:underline"
          >
            Continue browsing menu
          </Link>
        </aside>
      </div>
    </div>
  )
}
