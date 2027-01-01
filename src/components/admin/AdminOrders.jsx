import { useState } from 'react'
import { Clock3, Loader2, MapPin, Package } from 'lucide-react'
import { formatPrice } from '../../data/menuItems'

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
]

const STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-800 ring-amber-300',
  confirmed: 'bg-blue-100 text-blue-800 ring-blue-300',
  preparing: 'bg-orange-100 text-orange-800 ring-orange-300',
  ready: 'bg-indigo-100 text-indigo-800 ring-indigo-300',
  delivered: 'bg-green-100 text-green-800 ring-green-300',
  cancelled: 'bg-red-100 text-red-800 ring-red-300',
}

function formatStatus(status) {
  return String(status || 'pending')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function formatDate(isoString) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(isoString))
  } catch {
    return isoString
  }
}

export default function AdminOrders({ orders, onUpdateStatus }) {
  const [filter, setFilter] = useState('all')
  const [updatingId, setUpdatingId] = useState(null)

  const filteredOrders =
    filter === 'all'
      ? orders
      : orders.filter((order) => order.status === filter)

  async function handleStatusChange(orderId, nextStatus) {
    setUpdatingId(orderId)
    await onUpdateStatus(orderId, nextStatus)
    setUpdatingId(null)
  }

  return (
    <div className="space-y-5">
      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter orders by status">
        {['all', ...ORDER_STATUSES].map((status) => {
          const active = filter === status
          const count =
            status === 'all'
              ? orders.length
              : orders.filter((o) => o.status === status).length

          return (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-orange-500 text-white'
                  : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:ring-orange-300'
              }`}
            >
              <span>{status === 'all' ? 'All' : formatStatus(status)}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center">
          <Package size={28} className="mx-auto text-stone-400" aria-hidden="true" />
          <p className="mt-3 font-semibold text-stone-900">
            No {filter === 'all' ? '' : `${formatStatus(filter).toLowerCase()} `}orders found
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Orders placed by customers will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const badgeStyle =
              STATUS_STYLES[order.status] ||
              'bg-stone-100 text-stone-800 ring-stone-300'
            const orderItems = order.order_items || []
            const isUpdating = updatingId === order.id

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-stone-50 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      title={order.id}
                      className="font-mono text-sm font-bold text-stone-900"
                    >
                      #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                      <Clock3 size={13} aria-hidden="true" />
                      {formatDate(order.created_at)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${badgeStyle}`}
                    >
                      {formatStatus(order.status)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`status-${order.id}`}
                      className="text-xs font-semibold text-stone-600"
                    >
                      Status:
                    </label>
                    <select
                      id={`status-${order.id}`}
                      value={order.status}
                      disabled={isUpdating}
                      onChange={(event) =>
                        handleStatusChange(order.id, event.target.value)
                      }
                      className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 outline-none focus:border-orange-500 disabled:opacity-60"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {formatStatus(status)}
                        </option>
                      ))}
                    </select>
                    {isUpdating && (
                      <Loader2
                        size={15}
                        className="animate-spin text-orange-500"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>

                <div className="grid gap-5 p-5 md:grid-cols-[1fr_280px]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Items ({orderItems.reduce((sum, i) => sum + i.quantity, 0)})
                    </p>
                    <ul className="mt-2 divide-y divide-stone-100 text-sm">
                      {orderItems.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <span className="text-stone-800">
                            <strong className="font-semibold">{item.quantity}×</strong>{' '}
                            {item.product_name}
                          </span>
                          <span className="font-medium text-stone-900">
                            {formatPrice(Number(item.unit_price) * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-2.5 text-sm font-bold text-stone-900">
                      <span>Order Total</span>
                      <span className="text-orange-600">
                        {formatPrice(Number(order.total_amount))}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-stone-50 p-3.5 text-xs leading-5 text-stone-600 ring-1 ring-stone-200/70">
                    <div className="flex items-start gap-1.5 font-semibold text-stone-800">
                      <MapPin
                        size={14}
                        className="mt-0.5 shrink-0 text-orange-600"
                        aria-hidden="true"
                      />
                      <span>{order.delivery_address || 'No address provided'}</span>
                    </div>
                    {order.notes && (
                      <p className="mt-2 whitespace-pre-line border-t border-stone-200 pt-2 text-stone-600">
                        {order.notes}
                      </p>
                    )}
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
