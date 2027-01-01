import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Loader2, Search } from 'lucide-react'
import FoodCard from '../components/FoodCard'
import { useMenuItems } from '../hooks/useMenuItems'

export default function Menu() {
  const { items: menuItems, categories, loading, source } = useMenuItems()
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category') || 'All'
  const sort = searchParams.get('sort') || 'featured'
  const [query, setQuery] = useState('')

  const visibleItems = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = menuItems.filter((item) => {
      const matchesCategory = category === 'All' || item.category === category
      const matchesQuery =
        needle.length === 0 ||
        item.name.toLowerCase().includes(needle) ||
        item.description.toLowerCase().includes(needle)
      return matchesCategory && matchesQuery
    })

    const sorted = [...filtered]
    if (sort === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price)
    } else if (sort === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price)
    }
    return sorted
  }, [menuItems, category, query, sort])

  function updateParam(key, value, fallback) {
    const next = new URLSearchParams(searchParams)
    if (value === fallback) {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    setSearchParams(next)
  }

  const hasFilters = query.trim().length > 0 || category !== 'All' || sort !== 'featured'

  function clearFilters() {
    setQuery('')
    setSearchParams({})
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Menu</h1>
          <p className="mt-2 max-w-2xl text-stone-600">
            {source === 'supabase'
              ? 'Fresh dishes loaded directly from our kitchen menu.'
              : 'Browse dishes by searching, filtering, and sorting below.'}
          </p>
        </div>
        <p className="text-sm font-medium text-stone-500">
          {loading
            ? 'Loading dishes...'
            : `Showing ${visibleItems.length} of ${menuItems.length} dishes`}
        </p>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]">
        <label className="relative block">
          <span className="sr-only">Search dishes</span>
          <Search
            size={18}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or description"
            className="w-full rounded-2xl border border-stone-200 bg-white py-3 pr-4 pl-10 text-stone-900 outline-none focus:border-orange-500"
          />
        </label>
        <label className="block text-sm font-semibold text-stone-700">
          <span className="sr-only">Sort by price</span>
          <select
            value={sort}
            onChange={(event) => updateParam('sort', event.target.value, 'featured')}
            className="w-full rounded-2xl border border-stone-200 bg-white px-3 py-3 text-stone-900 outline-none focus:border-orange-500"
          >
            <option value="featured">Featured order</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Categories">
        {categories.map((item) => {
          const selected = item === category
          return (
            <button
              key={item}
              type="button"
              aria-pressed={selected}
              onClick={() => updateParam('category', item, 'All')}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                selected
                  ? 'bg-orange-500 text-white'
                  : 'bg-white text-stone-800 ring-1 ring-stone-200 hover:ring-orange-300'
              }`}
            >
              {item}
            </button>
          )
        })}
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="ml-auto rounded-full px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"
          >
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="mt-10 flex items-center justify-center py-12 text-stone-600">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
          Loading menu items...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-stone-200 bg-white p-8 text-center">
          <p className="font-semibold text-stone-900">No dishes match that search.</p>
          <p className="mt-1 text-sm text-stone-600">
            Try another keyword or reset your filters to view the full menu.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <FoodCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
