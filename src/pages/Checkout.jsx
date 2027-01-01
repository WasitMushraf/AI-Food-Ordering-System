import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Loader2,
  MapPin,
  ShoppingBag,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { fetchProductUuidLookup, isUuid } from '../services/menuService'
import { formatPrice } from '../data/menuItems'

function CheckoutForm({ user, profile, onOrderCreated }) {
  const { items, itemCount, subtotal, deliveryFee, total, clearCart } = useCart()

  const defaultName =
    profile?.full_name || user?.user_metadata?.full_name || ''

  const [fullName, setFullName] = useState(defaultName)
  const [phone, setPhone] = useState(profile?.phone || '')
  const [address, setAddress] = useState(profile?.address || '')
  const [city, setCity] = useState('')
  const [notes, setNotes] = useState('')
  const [paymentMethod] = useState('Cash on Delivery')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!isSupabaseConfigured || !supabase) {
      setError(
        'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.',
      )
      return
    }

    const trimmedName = fullName.trim()
    const trimmedPhone = phone.trim()
    const trimmedAddress = address.trim()
    const trimmedCity = city.trim()
    const trimmedNotes = notes.trim()

    if (trimmedName.length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (trimmedPhone.length < 7) {
      setError('Please enter a valid phone number.')
      return
    }
    if (trimmedAddress.length < 5) {
      setError('Please enter your full delivery address.')
      return
    }
    if (trimmedCity.length < 2) {
      setError('Please enter your city.')
      return
    }
    if (items.length === 0) {
      setError('Your cart is empty.')
      return
    }

    setSubmitting(true)

    try {
      // Combine address fields to fit the orders.delivery_address column
      const fullDeliveryAddress = `${trimmedAddress}, ${trimmedCity}`

      // Store contact, payment method, breakdown, and customer notes cleanly
      const noteParts = [
        `Customer: ${trimmedName}`,
        `Phone: ${trimmedPhone}`,
        `Payment: ${paymentMethod}`,
        `Subtotal: ${formatPrice(subtotal)} | Delivery: ${
          deliveryFee === 0 ? 'Free' : formatPrice(deliveryFee)
        }`,
      ]
      if (trimmedNotes) {
        noteParts.push(`Notes: ${trimmedNotes}`)
      }

      // 1. Insert the new order
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          status: 'pending',
          total_amount: Number(total.toFixed(2)),
          delivery_address: fullDeliveryAddress,
          notes: noteParts.join('\n'),
        })
        .select('id, status, total_amount, delivery_address, created_at')
        .single()

      if (orderError || !orderData) {
        throw new Error(orderError?.message || 'Could not create your order.')
      }

      // 2. Resolve real product UUIDs so order_items foreign key never fails
      const needsLookup = items.some((item) => !isUuid(item.id))
      const lookup = needsLookup
        ? await fetchProductUuidLookup()
        : { bySlug: new Map(), byName: new Map() }

      const orderItemsPayload = items.map((item) => {
        let productId = null
        if (isUuid(item.id)) {
          productId = item.id
        } else {
          const slugKey = (item.slug || item.id || '').toLowerCase()
          const nameKey = (item.name || '').toLowerCase()
          productId =
            lookup.bySlug.get(slugKey) || lookup.byName.get(nameKey) || null
        }

        return {
          order_id: orderData.id,
          product_id: productId,
          product_name: item.name,
          unit_price: Number(item.price.toFixed(2)),
          quantity: item.quantity,
        }
      })

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsPayload)

      if (itemsError) {
        throw new Error(
          `Order ${orderData.id} was created, but saving its items failed: ${itemsError.message}`,
        )
      }

      // 3. Clear cart and notify parent to show confirmation screen
      clearCart()
      onOrderCreated({
        id: orderData.id,
        total: Number(orderData.total_amount),
        itemCount,
        deliveryAddress: fullDeliveryAddress,
        paymentMethod,
      })
    } catch (err) {
      setError(err.message || 'Something went wrong while placing your order.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link
        to="/cart"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-800"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to cart
      </Link>

      <h1 className="mt-3 text-3xl font-bold text-stone-900">Checkout</h1>
      <p className="mt-1 text-sm text-stone-600">
        Enter your delivery details to place your order.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]"
      >
        {/* Delivery Details */}
        <section className="space-y-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-4">
            <MapPin size={20} className="text-orange-600" aria-hidden="true" />
            <h2 className="text-xl font-bold text-stone-900">Delivery Details</h2>
          </div>

          {!isSupabaseConfigured && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-stone-800"
            >
              Supabase credentials are missing. Orders cannot be submitted until{' '}
              <code>.env</code> is configured.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-stone-700">
              Full Name *
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Alex Johnson"
                autoComplete="name"
                required
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              />
            </label>

            <label className="block text-sm font-semibold text-stone-700">
              Phone Number *
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+1 555 123 4567"
                autoComplete="tel"
                required
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-stone-700">
            Delivery Address *
            <input
              type="text"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Hostel Block B, Room 204 or Street Address"
              autoComplete="street-address"
              required
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </label>

          <label className="block text-sm font-semibold text-stone-700">
            City *
            <input
              type="text"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              placeholder="Your city"
              autoComplete="address-level2"
              required
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </label>

          <label className="block text-sm font-semibold text-stone-700">
            Delivery Notes (optional)
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Gate code, extra napkins, call upon arrival..."
              className="mt-1.5 w-full resize-none rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </label>

          <div className="border-t border-stone-100 pt-5">
            <h3 className="text-sm font-semibold text-stone-900">Payment Method</h3>
            <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-orange-500 bg-orange-50 p-4">
              <input
                type="radio"
                name="paymentMethod"
                value="Cash on Delivery"
                checked
                readOnly
                className="h-4 w-4 accent-orange-500"
              />
              <Banknote size={20} className="shrink-0 text-orange-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-stone-900">Cash on Delivery</p>
                <p className="text-xs text-stone-600">
                  Pay in cash when your order arrives. (MVP payment option)
                </p>
              </div>
            </label>
          </div>
        </section>

        {/* Order Summary Sidebar */}
        <aside className="h-fit rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-stone-900">Order Summary</h2>

          <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3 text-sm last:border-b-0"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-stone-900">{item.name}</p>
                  <p className="text-xs text-stone-500">
                    Qty {item.quantity} × {formatPrice(item.price)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-stone-900">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-3 border-t border-stone-200 pt-4 text-sm">
            <div className="flex items-center justify-between text-stone-600">
              <dt>
                Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})
              </dt>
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

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            )}
            {submitting ? 'Placing order...' : `Place Order (${formatPrice(total)})`}
          </button>

          <p className="mt-3 text-center text-xs text-stone-500">
            By placing your order, you agree to pay {formatPrice(total)} on delivery.
          </p>
        </aside>
      </form>
    </div>
  )
}

export default function Checkout() {
  const { user, profile, loading: authLoading } = useAuth()
  const { items } = useCart()
  const [confirmedOrder, setConfirmedOrder] = useState(null)

  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-stone-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
        Checking your session...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
            <CheckCircle2 size={34} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-3xl font-bold text-stone-900">
            Order placed successfully!
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
            Thank you for ordering with AI Food. Your order has been received and is
            currently <strong>pending</strong> confirmation.
          </p>

          <div className="mt-6 rounded-2xl bg-stone-50 p-5 text-left text-sm ring-1 ring-stone-200">
            <dl className="space-y-2">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-stone-500">Order ID</dt>
                <dd className="font-mono text-xs font-semibold text-stone-900">
                  {confirmedOrder.id}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-stone-500">Items</dt>
                <dd className="font-semibold text-stone-900">
                  {confirmedOrder.itemCount}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-stone-500">Total ({confirmedOrder.paymentMethod})</dt>
                <dd className="font-bold text-orange-600">
                  {formatPrice(confirmedOrder.total)}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-stone-500">Deliver to</dt>
                <dd className="font-medium text-stone-900">
                  {confirmedOrder.deliveryAddress}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/orders"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              View my orders
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link
              to="/menu"
              className="rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
            >
              Back to menu
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-300 text-stone-900">
            <ShoppingBag size={26} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-3xl font-bold text-stone-900">
            Your cart is empty
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
            Add some items from the menu before proceeding to checkout.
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
    <CheckoutForm
      key={user.id}
      user={user}
      profile={profile}
      onOrderCreated={setConfirmedOrder}
    />
  )
}
