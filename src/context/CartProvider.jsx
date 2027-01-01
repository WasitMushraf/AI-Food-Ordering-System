import { useCallback, useEffect, useMemo, useState } from 'react'
import { CartContext } from './cartContext'

const CART_STORAGE_KEY = 'ai_food_cart_v2'
export const FREE_DELIVERY_THRESHOLD = 2500
export const STANDARD_DELIVERY_FEE = 250

function loadInitialCart() {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        Number.isFinite(Number(item.price)) &&
        Number.isFinite(Number(item.quantity)) &&
        Number(item.quantity) > 0,
    )
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart)

  // Save cart to localStorage whenever items change
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage errors (e.g. private mode or full quota)
    }
  }, [items])

  const addToCart = useCallback((product, quantity = 1) => {
    const qty = Math.floor(Number(quantity))
    if (!product || product.available === false || !Number.isFinite(qty) || qty < 1) {
      return
    }

    setItems((current) => {
      const existing = current.find((item) => item.id === product.id)
      if (!existing) {
        return [
          ...current,
          {
            id: product.id,
            slug: product.slug || '',
            name: product.name,
            price: Number(product.price),
            image: product.image || product.image_url || '',
            category: product.category || '',
            quantity: Math.min(99, qty),
          },
        ]
      }

      return current.map((item) =>
        item.id === product.id
          ? { ...item, quantity: Math.min(99, item.quantity + qty) }
          : item,
      )
    })
  }, [])

  const removeFromCart = useCallback((productId) => {
    setItems((current) => current.filter((item) => item.id !== productId))
  }, [])

  const updateQuantity = useCallback((productId, quantity) => {
    const qty = Math.floor(Number(quantity))
    if (!Number.isFinite(qty) || qty <= 0) {
      setItems((current) => current.filter((item) => item.id !== productId))
      return
    }

    setItems((current) =>
      current.map((item) =>
        item.id === productId ? { ...item, quantity: Math.min(99, qty) } : item,
      ),
    )
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  )

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  )

  const deliveryFee = useMemo(() => {
    if (items.length === 0 || subtotal >= FREE_DELIVERY_THRESHOLD) {
      return 0
    }
    return STANDARD_DELIVERY_FEE
  }, [items.length, subtotal])

  const total = subtotal + deliveryFee

  const value = useMemo(
    () => ({
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      itemCount,
      subtotal,
      deliveryFee,
      total,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    }),
    [
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      itemCount,
      subtotal,
      deliveryFee,
      total,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
