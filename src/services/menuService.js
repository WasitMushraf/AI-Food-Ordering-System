import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { menuItems as fallbackMenuItems } from '../data/menuItems'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value)
}

function normalizeSupabaseProduct(row) {
  return {
    id: row.id,
    slug: row.slug || row.id,
    name: row.name,
    category: row.categories?.name || 'Other',
    price: Number(row.price),
    available: Boolean(row.is_available),
    featured: Boolean(row.is_featured),
    description: row.description || '',
    image: row.image_url || '',
  }
}

function normalizeFallbackProduct(item) {
  return {
    ...item,
    slug: item.slug || item.id,
  }
}

export async function fetchMenuItems() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      items: fallbackMenuItems.map(normalizeFallbackProduct),
      source: 'fallback',
      error: null,
    }
  }

  const { data, error } = await supabase
    .from('products')
    .select(
      'id, slug, name, description, price, image_url, is_available, is_featured, categories ( name, slug )',
    )
    .order('created_at', { ascending: true })

  if (error || !data || data.length === 0) {
    if (error) {
      console.warn('Could not load products from Supabase, using fallback menu:', error.message)
    }
    return {
      items: fallbackMenuItems.map(normalizeFallbackProduct),
      source: 'fallback',
      error: error?.message || null,
    }
  }

  return {
    items: data.map(normalizeSupabaseProduct),
    source: 'supabase',
    error: null,
  }
}

export async function fetchProductUuidLookup() {
  if (!isSupabaseConfigured || !supabase) {
    return { bySlug: new Map(), byName: new Map() }
  }

  const { data, error } = await supabase.from('products').select('id, slug, name')
  if (error || !data) {
    return { bySlug: new Map(), byName: new Map() }
  }

  const bySlug = new Map()
  const byName = new Map()
  for (const row of data) {
    if (row.slug) {
      bySlug.set(row.slug.toLowerCase(), row.id)
    }
    if (row.name) {
      byName.set(row.name.toLowerCase(), row.id)
    }
  }
  return { bySlug, byName }
}
