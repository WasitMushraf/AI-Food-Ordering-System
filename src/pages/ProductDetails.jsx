import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Loader2, Minus, Plus, ShoppingCart } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { useMenuItems } from '../hooks/useMenuItems'
import { formatPrice } from '../data/menuItems'

function ProductDetailsContent({ item }) {
  const { addToCart } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [notice, setNotice] = useState('')
  const timerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  function changeQuantity(next) {
    setQuantity(Math.min(10, Math.max(1, next)))
    setNotice('')
  }

  function handleAdd() {
    if (!item.available) {
      return
    }
    addToCart(item, quantity)
    setAdded(true)
    setNotice(
      `Added ${quantity} ${quantity === 1 ? 'item' : 'items'} of ${item.name} to your cart.`,
    )
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
    }
    timerRef.current = window.setTimeout(() => {
      setAdded(false)
    }, 1800)
  }

  const subtotal = item.price * quantity

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-2">
      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-stone-200 shadow-sm">
        <img
          src={item.image}
          alt={item.name}
          className={`h-80 w-full object-cover sm:h-[28rem] ${
            item.available ? '' : 'opacity-75 grayscale'
          }`}
        />
      </div>

      <div className="flex flex-col justify-center">
        <Link
          to="/menu"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-800"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to the menu
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            {item.category}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              item.available
                ? 'bg-amber-300 text-stone-900'
                : 'bg-stone-200 text-stone-600'
            }`}
          >
            {item.available ? 'Available now' : 'Sold out'}
          </span>
        </div>

        <h1 className="mt-3 text-4xl font-bold text-stone-900">{item.name}</h1>
        <p className="mt-4 text-base leading-7 text-stone-600">{item.description}</p>
        <p className="mt-6 text-3xl font-bold text-stone-900">{formatPrice(item.price)}</p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <span className="text-sm font-semibold text-stone-700">Quantity</span>
          <div className="inline-flex items-center rounded-full bg-white ring-1 ring-stone-200">
            <button
              type="button"
              className="px-3 py-2 text-stone-700 transition hover:text-orange-600 disabled:opacity-40"
              onClick={() => changeQuantity(quantity - 1)}
              aria-label="Decrease quantity"
              disabled={!item.available || quantity <= 1}
            >
              <Minus size={16} />
            </button>
            <span className="min-w-8 text-center font-semibold" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              className="px-3 py-2 text-stone-700 transition hover:text-orange-600 disabled:opacity-40"
              onClick={() => changeQuantity(quantity + 1)}
              aria-label="Increase quantity"
              disabled={!item.available || quantity >= 10}
            >
              <Plus size={16} />
            </button>
          </div>
          {item.available && (
            <span className="text-sm font-medium text-stone-600">
              Subtotal:{' '}
              <strong className="text-stone-900">{formatPrice(subtotal)}</strong>
            </span>
          )}
        </div>

        <div className="mt-6">
          <button
            type="button"
            onClick={handleAdd}
            disabled={!item.available}
            className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-stone-300 ${
              added
                ? 'bg-green-600 hover:bg-green-600'
                : 'bg-orange-500 hover:bg-orange-600'
            }`}
          >
            {added ? (
              <>
                <Check size={16} aria-hidden="true" />
                Added to cart!
              </>
            ) : (
              <>
                <ShoppingCart size={16} aria-hidden="true" />
                {item.available ? 'Add to cart' : 'Currently sold out'}
              </>
            )}
          </button>
          <p className="mt-2 text-xs text-stone-500">
            Your cart is saved automatically in your browser.
          </p>
        </div>

        {notice && (
          <p
            className="mt-4 rounded-2xl border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-stone-800"
            role="status"
          >
            {notice}{' '}
            <Link to="/cart" className="font-semibold text-orange-700 underline">
              View cart
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}

export default function ProductDetails() {
  const { id } = useParams()
  const { items, loading } = useMenuItems()
  const item = items.find((entry) => entry.id === id || entry.slug === id)

  if (loading) {
    return (
      <div className="mx-auto flex max-w-3xl items-center justify-center px-4 py-20 text-stone-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
        Loading dish details...
      </div>
    )
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-3xl font-bold text-stone-900">Dish not found</h1>
        <p className="mt-3 text-stone-600">
          That item is not on the sample menu.
        </p>
        <Link
          to="/menu"
          className="mt-6 inline-flex items-center gap-1.5 font-semibold text-orange-700 hover:text-orange-800"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to the menu
        </Link>
      </div>
    )
  }

  return <ProductDetailsContent key={item.id} item={item} />
}
