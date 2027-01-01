import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ShoppingCart } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { formatPrice } from '../data/menuItems'

export default function FoodCard({ item }) {
  const { addToCart } = useCart()
  const [added, setAdded] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  function handleAddToCart() {
    if (!item.available) {
      return
    }
    addToCart(item, 1)
    setAdded(true)
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
    }
    timerRef.current = window.setTimeout(() => {
      setAdded(false)
    }, 1500)
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md">
      <Link to={`/product/${item.id}`} className="flex flex-1 flex-col">
        <div className="relative h-44 w-full overflow-hidden bg-stone-200">
          <img
            src={item.image}
            alt=""
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
              item.available ? '' : 'opacity-70 grayscale'
            }`}
          />
          <span className="absolute top-3 left-3 rounded-full bg-stone-900/85 px-2.5 py-1 text-xs font-semibold text-white">
            {item.category}
          </span>
          {!item.available && (
            <span className="absolute top-3 right-3 rounded-full bg-stone-900 px-2.5 py-1 text-xs font-semibold text-amber-300">
              Sold out
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-semibold text-stone-900 group-hover:text-orange-600">
              {item.name}
            </h3>
            <span className="shrink-0 rounded-full bg-amber-300 px-2.5 py-1 text-sm font-semibold text-stone-900">
              {formatPrice(item.price)}
            </span>
          </div>
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-stone-600">
            {item.description}
          </p>
        </div>
      </Link>

      <div className="flex items-center justify-between gap-3 border-t border-stone-100 px-4 py-3">
        <span
          className={`text-xs font-semibold ${
            item.available ? 'text-orange-700' : 'text-stone-500'
          }`}
        >
          {item.available ? 'Available' : 'Sold out'}
        </span>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!item.available}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 ${
            added
              ? 'bg-green-600 text-white'
              : 'bg-orange-500 text-white hover:bg-orange-600'
          }`}
        >
          {added ? (
            <>
              <Check size={14} aria-hidden="true" />
              Added!
            </>
          ) : (
            <>
              <ShoppingCart size={14} aria-hidden="true" />
              {item.available ? 'Add to Cart' : 'Unavailable'}
            </>
          )}
        </button>
      </div>
    </article>
  )
}
