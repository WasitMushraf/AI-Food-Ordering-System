import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  Check,
  ChefHat,
  Clock3,
  Loader2,
  LogIn,
  MapPin,
  Package,
  PackageCheck,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { formatPrice } from '../data/menuItems'

const ORDER_STEPS = [
  { key: 'pending', label: 'Pending', icon: Clock3 },
  { key: 'confirmed', label: 'Confirmed', icon: Check },
  { key: 'preparing', label: 'Preparing', icon: ChefHat },
  { key: 'ready', label: 'Ready', icon: BellRing },
  { key: 'delivered', label: 'Delivered', icon: PackageCheck },
]

function OrderStatusStepper({ status }) {
  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-2 border-b border-red-100 bg-red-50 px-5 py-3 text-xs font-semibold text-red-700 sm:px-6">
        <XCircle size={15} className="shrink-0" aria-hidden="true" />
        <span>This order was cancelled.</span>
      </div>
    )
  }

  const normalized = status === 'out_for_delivery' ? 'ready' : status
  const activeIndex = Math.max(
    0,
    ORDER_STEPS.findIndex((step) => step.key === normalized),
  )

  return (
    <div
      className="border-b border-stone-100 bg-white px-4 py-4 sm:px-6"
      aria-label={`Order progress: ${ORDER_STEPS[activeIndex]?.label || status}`}
    >
      <ol className="flex items-center justify-between">
        {ORDER_STEPS.map((step, index) => {
          const Icon = step.icon
          const isCompleted = index < activeIndex
          const isCurrent = index === activeIndex
          const isLast = index === ORDER_STEPS.length - 1

          return (
            <li
              key={step.key}
              className="relative flex flex-1 flex-col items-center"
            >
              {/* Connecting line to next step */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute top-4 left-1/2 h-0.5 w-full ${
                    isCompleted ? 'bg-orange-500' : 'bg-stone-200'
                  }`}
                />
              )}

              {/* Step circle */}
              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs transition ${
                  isCompleted
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : isCurrent
                      ? 'border-orange-500 bg-stone-900 text-amber-300 ring-4 ring-orange-100'
                      : 'border-stone-200 bg-stone-100 text-stone-400'
                }`}
              >
                {isCompleted ? (
                  <Check size={14} strokeWidth={3} aria-hidden="true" />
                ) : (
                  <Icon size={14} aria-hidden="true" />
                )}
              </span>

              {/* Step label */}
              <span
                className={`mt-1.5 text-center text-[10px] font-semibold sm:text-xs ${
                  isCurrent
                    ? 'text-stone-900'
                    : isCompleted
                      ? 'text-orange-700'
                      : 'text-stone-400'
                }`}
              >
                {step.label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-800 ring-amber-300',
  confirmed: 'bg-blue-100 text-blue-800 ring-blue-300',
  preparing: 'bg-orange-100 text-orange-800 ring-orange-300',
  ready: 'bg-indigo-100 text-indigo-800 ring-indigo-300',
  out_for_delivery: 'bg-purple-100 text-purple-800 ring-purple-300',
  delivered: 'bg-green-100 text-green-800 ring-green-300',
  cancelled: 'bg-red-100 text-red-800 ring-red-300',
}

function formatStatus(status) {
  return String(status || 'pending')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function formatOrderDate(isoString) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(isoString))
  } catch {
    return isoString
  }
}

export default function Orders() {
  const { user, loading: authLoading } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOrders = useCallback(async () => {
    if (!user || !isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    const { data, error: fetchError } = await supabase
      .from('orders')
      .select(
        'id, status, total_amount, delivery_address, notes, created_at, order_items ( id, product_id, product_name, unit_price, quantity )',
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(fetchError.message || 'Could not load your orders.')
      setOrders([])
    } else {
      setOrders(data || [])
    }

    setLoading(false)
  }, [user])

  useEffect(() => {
    if (authLoading) {
      return
    }
    const timer = window.setTimeout(() => {
      loadOrders()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [authLoading, loadOrders])

  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-stone-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
        Checking your session...
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-stone-900 text-amber-300">
            <LogIn size={24} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-3xl font-bold text-stone-900">
            Log in to view your orders
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
            Sign in to your account to track active deliveries and review your past
            orders.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              <LogIn size={16} aria-hidden="true" />
              Log in
            </Link>
            <Link
              to="/signup"
              className="rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Your Orders</h1>
          <p className="mt-1 text-sm text-stone-600">
            Track your recent orders and view past receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-orange-400 hover:text-orange-700 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? 'animate-spin' : ''}
            aria-hidden="true"
          />
          Refresh
        </button>
      </div>

      {!isSupabaseConfigured && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-stone-800"
        >
          Supabase credentials are missing. Configure your <code>.env</code> file to
          load orders.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-12 flex items-center justify-center py-12 text-stone-600">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
          Loading your orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-300 text-stone-900">
            <Package size={26} aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-2xl font-bold text-stone-900">No orders yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
            Once you place an order from checkout, it will show up right here.
          </p>
          <Link
            to="/menu"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            Browse menu
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => {
            const badgeStyle =
              STATUS_STYLES[order.status] ||
              'bg-stone-100 text-stone-800 ring-stone-300'
            const orderItems = order.order_items || []

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-stone-50 px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Order ID
                    </p>
                    <p
                      title={order.id}
                      className="font-mono text-sm font-bold text-stone-900"
                    >
                      #{order.id.slice(0, 8).toUpperCase()}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-stone-600">
                    <Clock3 size={14} aria-hidden="true" />
                    <span>{formatOrderDate(order.created_at)}</span>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${badgeStyle}`}
                  >
                    {formatStatus(order.status)}
                  </span>
                </div>

                {/* Live visual order status stepper */}
                <OrderStatusStepper status={order.status} />

                <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[1fr_240px]">
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Items
                    </h2>
                    <ul className="mt-2.5 divide-y divide-stone-100 text-sm">
                      {orderItems.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-2"
                        >
                          <span className="text-stone-800">
                            <strong className="font-semibold">
                              {item.quantity}×
                            </strong>{' '}
                            {item.product_name}
                          </span>
                          <span className="font-medium text-stone-900">
                            {formatPrice(Number(item.unit_price) * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col justify-between gap-4 rounded-2xl bg-stone-50 p-4 text-sm ring-1 ring-stone-200/70">
                    <div className="space-y-2">
                      {order.delivery_address && (
                        <div className="flex items-start gap-2 text-stone-700">
                          <MapPin
                            size={15}
                            className="mt-0.5 shrink-0 text-orange-600"
                            aria-hidden="true"
                          />
                          <span>{order.delivery_address}</span>
                        </div>
                      )}
                      {order.notes && (
                        <p className="whitespace-pre-line border-t border-stone-200 pt-2 text-xs leading-5 text-stone-500">
                          {order.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-stone-200 pt-3">
                      <span className="font-semibold text-stone-600">Total</span>
                      <span className="text-lg font-bold text-stone-900">
                        {formatPrice(Number(order.total_amount))}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
