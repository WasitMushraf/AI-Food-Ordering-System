import { useEffect, useMemo, useState } from 'react'
import { fetchMenuItems } from '../services/menuService'

export function useMenuItems() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('loading')
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true

    async function load() {
      const result = await fetchMenuItems()
      if (!active) {
        return
      }
      setItems(result.items)
      setSource(result.source)
      setError(result.error)
      setLoading(false)
    }

    load()

    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(
    () => ['All', ...new Set(items.map((item) => item.category))],
    [items],
  )

  return { items, categories, loading, source, error }
}
