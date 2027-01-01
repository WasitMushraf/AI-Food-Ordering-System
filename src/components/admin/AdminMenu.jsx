import { useState } from 'react'
import { Loader2, Pencil, Plus, Trash2, UtensilsCrossed, X } from 'lucide-react'
import { formatPrice } from '../../data/menuItems'

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function emptyForm(defaultCategoryId = '') {
  return {
    name: '',
    description: '',
    price: '',
    category_id: defaultCategoryId,
    image_url: '',
    is_available: true,
    is_featured: false,
  }
}

export default function AdminMenu({
  products,
  categories,
  onSaveProduct,
  onToggleAvailability,
  onDeleteProduct,
}) {
  const defaultCategoryId = categories[0]?.id || ''
  const [formOpen, setFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form, setForm] = useState(() => emptyForm(defaultCategoryId))
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  function openAddForm() {
    setEditingProduct(null)
    setForm(emptyForm(defaultCategoryId))
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(product) {
    setEditingProduct(product)
    setForm({
      name: product.name || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      category_id: product.category_id || defaultCategoryId,
      image_url: product.image_url || '',
      is_available: Boolean(product.is_available),
      is_featured: Boolean(product.is_featured),
    })
    setFormError('')
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingProduct(null)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const name = form.name.trim()
    const price = Number(form.price)

    if (name.length < 2) {
      setFormError('Dish name must be at least 2 characters.')
      return
    }
    if (!form.category_id) {
      setFormError('Please select a category.')
      return
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Please enter a valid price (0 or greater).')
      return
    }

    const baseSlug = editingProduct?.slug || slugify(name) || `dish-${Date.now()}`
    const payload = {
      name,
      slug: editingProduct ? editingProduct.slug : baseSlug,
      description: form.description.trim(),
      price: Number(price.toFixed(2)),
      category_id: form.category_id,
      image_url: form.image_url.trim(),
      is_available: Boolean(form.is_available),
      is_featured: Boolean(form.is_featured),
    }

    setSaving(true)
    const ok = await onSaveProduct(payload, editingProduct?.id || null)
    setSaving(false)

    if (ok) {
      closeForm()
    }
  }

  async function handleToggle(product) {
    setTogglingId(product.id)
    await onToggleAvailability(product.id, !product.is_available)
    setTogglingId(null)
  }

  async function handleDelete(productId) {
    setDeletingId(productId)
    await onDeleteProduct(productId)
    setDeletingId(null)
    setConfirmDeleteId(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600">
          {products.length} {products.length === 1 ? 'dish' : 'dishes'} in your menu
          database.
        </p>
        {!formOpen && (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            <Plus size={16} aria-hidden="true" />
            Add new dish
          </button>
        )}
      </div>

      {/* Add / Edit Dish Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <h3 className="text-lg font-bold text-stone-900">
              {editingProduct ? `Edit: ${editingProduct.name}` : 'Add a New Dish'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close form"
              className="rounded-full p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
            >
              <X size={18} />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-stone-700">
              Dish Name *
              <input
                type="text"
                value={form.name}
                onChange={(event) =>
                  setForm((curr) => ({ ...curr, name: event.target.value }))
                }
                placeholder="Spicy Paneer Wrap"
                required
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-normal text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              />
            </label>

            <label className="block text-sm font-semibold text-stone-700">
              Category *
              <select
                value={form.category_id}
                onChange={(event) =>
                  setForm((curr) => ({ ...curr, category_id: event.target.value }))
                }
                required
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              >
                {categories.length === 0 && (
                  <option value="">No categories available</option>
                )}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-semibold text-stone-700">
              Price (PKR) *
              <input
                type="number"
                min="0"
                step="1"
                value={form.price}
                onChange={(event) =>
                  setForm((curr) => ({ ...curr, price: event.target.value }))
                }
                placeholder="950"
                required
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-normal text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              />
            </label>

            <label className="block text-sm font-semibold text-stone-700">
              Image URL
              <input
                type="url"
                value={form.image_url}
                onChange={(event) =>
                  setForm((curr) => ({ ...curr, image_url: event.target.value }))
                }
                placeholder="https://images.unsplash.com/..."
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 font-normal text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              />
            </label>
          </div>

          <label className="mt-4 block text-sm font-semibold text-stone-700">
            Description
            <textarea
              rows={3}
              value={form.description}
              onChange={(event) =>
                setForm((curr) => ({ ...curr, description: event.target.value }))
              }
              placeholder="Short description shown on the menu card and product page..."
              className="mt-1.5 w-full resize-none rounded-xl border border-stone-300 px-3.5 py-2.5 font-normal text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </label>

          <div className="mt-4 flex flex-wrap items-center gap-6">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-stone-800">
              <input
                type="checkbox"
                checked={form.is_available}
                onChange={(event) =>
                  setForm((curr) => ({
                    ...curr,
                    is_available: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-orange-500"
              />
              Available for ordering
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-stone-800">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(event) =>
                  setForm((curr) => ({
                    ...curr,
                    is_featured: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-amber-500"
              />
              Featured on homepage
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
            >
              {saving && (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              )}
              {saving
                ? 'Saving...'
                : editingProduct
                  ? 'Save changes'
                  : 'Create dish'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Products List */}
      {products.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center">
          <UtensilsCrossed
            size={28}
            className="mx-auto text-stone-400"
            aria-hidden="true"
          />
          <p className="mt-3 font-semibold text-stone-900">No products yet</p>
          <p className="mt-1 text-sm text-stone-500">
            Click &ldquo;Add new dish&rdquo; to create your first menu item.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const isToggling = togglingId === product.id
            const isConfirming = confirmDeleteId === product.id
            const isDeleting = deletingId === product.id

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
              >
                <div className="relative h-36 w-full bg-stone-200">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className={`h-full w-full object-cover ${
                        product.is_available ? '' : 'opacity-60 grayscale'
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-stone-400">
                      <UtensilsCrossed size={24} aria-hidden="true" />
                    </div>
                  )}
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-stone-900/85 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {product.categories?.name || 'Uncategorized'}
                  </span>
                  {product.is_featured && (
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-stone-900">
                      Featured
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-stone-900">{product.name}</h3>
                    <span className="shrink-0 text-sm font-bold text-orange-600">
                      {formatPrice(Number(product.price))}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-5 text-stone-600">
                    {product.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                    <button
                      type="button"
                      disabled={isToggling}
                      onClick={() => handleToggle(product)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition disabled:opacity-60 ${
                        product.is_available
                          ? 'bg-green-100 text-green-800 hover:bg-green-200'
                          : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                      }`}
                    >
                      {isToggling && (
                        <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                      )}
                      {product.is_available ? 'Available' : 'Sold Out'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDelete(product.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditForm(product)}
                            aria-label={`Edit ${product.name}`}
                            className="rounded-full p-1.5 text-stone-500 transition hover:bg-orange-50 hover:text-orange-600"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            aria-label={`Delete ${product.name}`}
                            className="rounded-full p-1.5 text-stone-500 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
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
