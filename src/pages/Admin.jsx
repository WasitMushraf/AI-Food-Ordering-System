import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  Banknote,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  Package,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { formatPrice } from '../data/menuItems'
import AdminOrders from '../components/admin/AdminOrders'
import AdminMenu from '../components/admin/AdminMenu'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
]

export default function Admin() {
  const { user, profile, isAdmin, loading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')

  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const showSuccess = useCallback((message) => {
    setFeedback(message)
    setError('')
  }, [])

  const loadDashboardData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user || !isAdmin) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    const [ordersRes, productsRes, categoriesRes] = await Promise.all([
      supabase
        .from('orders')
        .select(
          'id, user_id, status, total_amount, delivery_address, notes, created_at, order_items ( id, product_id, product_name, unit_price, quantity )',
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('products')
        .select(
          'id, category_id, slug, name, description, price, image_url, is_available, is_featured, created_at, categories ( id, name, slug )',
        )
        .order('created_at', { ascending: true }),
      supabase
        .from('categories')
        .select('id, name, slug, display_order')
        .order('display_order', { ascending: true }),
    ])

    const errors = []
    if (ordersRes.error) {
      errors.push(`Orders: ${ordersRes.error.message}`)
    } else {
      setOrders(ordersRes.data || [])
    }

    if (productsRes.error) {
      errors.push(`Products: ${productsRes.error.message}`)
    } else {
      setProducts(productsRes.data || [])
    }

    if (categoriesRes.error) {
      errors.push(`Categories: ${categoriesRes.error.message}`)
    } else {
      setCategories(categoriesRes.data || [])
    }

    if (errors.length > 0) {
      setError(errors.join(' | '))
    }

    setLoading(false)
  }, [user, isAdmin])

  useEffect(() => {
    if (authLoading || !user || !isAdmin) {
      return
    }
    const timer = window.setTimeout(() => {
      loadDashboardData()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [authLoading, user, isAdmin, loadDashboardData])

  const stats = useMemo(() => {
    const totalOrders = orders.length
    const pendingOrders = orders.filter((o) => o.status === 'pending').length
    const totalRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total_amount), 0)
    const availableProducts = products.filter((p) => p.is_available).length

    return {
      totalOrders,
      pendingOrders,
      totalRevenue,
      totalProducts: products.length,
      availableProducts,
    }
  }, [orders, products])

  async function handleUpdateOrderStatus(orderId, nextStatus) {
    setError('')
    setFeedback('')

    const { error: updateError } = await supabase
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', orderId)

    if (updateError) {
      setError(`Failed to update order status: ${updateError.message}`)
      return false
    }

    setOrders((current) =>
      current.map((order) =>
        order.id === orderId ? { ...order, status: nextStatus } : order,
      ),
    )
    showSuccess(
      `Order #${orderId.slice(0, 8).toUpperCase()} updated to "${nextStatus}".`,
    )
    return true
  }

  async function handleSaveProduct(payload, productId) {
    setError('')
    setFeedback('')

    if (productId) {
      const { error: updateError } = await supabase
        .from('products')
        .update(payload)
        .eq('id', productId)

      if (updateError) {
        setError(`Failed to update dish: ${updateError.message}`)
        return false
      }
      showSuccess(`Updated "${payload.name}" successfully.`)
    } else {
      const { error: insertError } = await supabase
        .from('products')
        .insert(payload)

      if (insertError) {
        setError(`Failed to add dish: ${insertError.message}`)
        return false
      }
      showSuccess(`Added "${payload.name}" to the menu.`)
    }

    await loadDashboardData()
    return true
  }

  async function handleToggleAvailability(productId, isAvailable) {
    setError('')
    setFeedback('')

    const { error: updateError } = await supabase
      .from('products')
      .update({ is_available: isAvailable })
      .eq('id', productId)

    if (updateError) {
      setError(`Failed to update availability: ${updateError.message}`)
      return false
    }

    setProducts((current) =>
      current.map((p) =>
        p.id === productId ? { ...p, is_available: isAvailable } : p,
      ),
    )
    showSuccess(
      `Product marked as ${isAvailable ? 'Available' : 'Sold Out'}.`,
    )
    return true
  }

  async function handleDeleteProduct(productId) {
    setError('')
    setFeedback('')

    const target = products.find((p) => p.id === productId)
    const { error: deleteError } = await supabase
      .from('products')
      .delete()
      .eq('id', productId)

    if (deleteError) {
      setError(`Failed to delete dish: ${deleteError.message}`)
      return false
    }

    setProducts((current) => current.filter((p) => p.id !== productId))
    showSuccess(`Deleted "${target?.name || 'dish'}" from the menu.`)
    return true
  }

  // Wait for auth session and profile check before deciding access
  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-stone-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
        Checking permissions...
      </div>
    )
  }

  // 1. Not logged in -> redirect to /login
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Wait briefly if user exists but profile row hasn't finished loading yet
  if (!profile) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-stone-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
        Loading profile permissions...
      </div>
    )
  }

  // 2. Logged in but NOT admin -> Access Denied
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <ShieldAlert size={28} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-3xl font-bold text-stone-900">Access Denied</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">
            This dashboard is restricted to restaurant administrators. Your current
            account role is <strong>{profile.role}</strong>.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Admin Header */}
      <section className="bg-stone-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-white">
                <ShieldCheck size={22} aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">Admin Dashboard</h1>
                <p className="text-sm text-stone-300">
                  Manage incoming orders and update the restaurant menu.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadDashboardData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>

          {/* Tab Navigation */}
          <div
            className="mt-6 flex flex-wrap gap-2"
            role="tablist"
            aria-label="Admin sections"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-amber-300 text-stone-900'
                      : 'bg-white/10 text-stone-200 hover:bg-white/20'
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className="mb-6 flex items-center gap-2 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            <CheckCircle2 size={17} className="shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20 text-stone-600">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
            Loading dashboard data...
          </div>
        ) : activeTab === 'overview' ? (
          <div className="space-y-8">
            {/* KPI Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-sm font-semibold">Total Orders</span>
                  <ClipboardList size={18} className="text-orange-500" aria-hidden="true" />
                </div>
                <p className="mt-3 text-3xl font-bold text-stone-900">
                  {stats.totalOrders}
                </p>
              </article>

              <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-sm font-semibold">Pending Orders</span>
                  <Package size={18} className="text-amber-500" aria-hidden="true" />
                </div>
                <p className="mt-3 text-3xl font-bold text-stone-900">
                  {stats.pendingOrders}
                </p>
              </article>

              <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-sm font-semibold">Total Revenue</span>
                  <Banknote size={18} className="text-green-600" aria-hidden="true" />
                </div>
                <p className="mt-3 text-3xl font-bold text-stone-900">
                  {formatPrice(stats.totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-stone-500">Excludes cancelled orders</p>
              </article>

              <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-sm font-semibold">Menu Products</span>
                  <UtensilsCrossed size={18} className="text-stone-700" aria-hidden="true" />
                </div>
                <p className="mt-3 text-3xl font-bold text-stone-900">
                  {stats.totalProducts}
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  {stats.availableProducts} available right now
                </p>
              </article>
            </div>

            {/* Quick Recent Orders */}
            <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-stone-900">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-sm font-semibold text-orange-700 hover:underline"
                >
                  Manage all orders →
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="mt-4 text-sm text-stone-500">No orders placed yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
                      <tr>
                        <th className="py-2.5 pr-4">Order</th>
                        <th className="py-2.5 pr-4">Address</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {orders.slice(0, 5).map((order) => (
                        <tr key={order.id}>
                          <td className="py-3 pr-4 font-mono text-xs font-bold text-stone-900">
                            #{order.id.slice(0, 8).toUpperCase()}
                          </td>
                          <td className="max-w-[260px] truncate py-3 pr-4 text-stone-600">
                            {order.delivery_address || '—'}
                          </td>
                          <td className="py-3 pr-4 capitalize text-stone-800">
                            {order.status}
                          </td>
                          <td className="py-3 text-right font-semibold text-stone-900">
                            {formatPrice(Number(order.total_amount))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : activeTab === 'orders' ? (
          <AdminOrders
            orders={orders}
            onUpdateStatus={handleUpdateOrderStatus}
          />
        ) : (
          <AdminMenu
            products={products}
            categories={categories}
            onSaveProduct={handleSaveProduct}
            onToggleAvailability={handleToggleAvailability}
            onDeleteProduct={handleDeleteProduct}
          />
        )}
      </div>
    </div>
  )
}
