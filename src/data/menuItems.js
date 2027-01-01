export const menuItems = [
  {
    id: 'classic-smash-burger',
    name: 'Classic Smash Burger',
    category: 'Burgers',
    price: 950,
    available: true,
    description:
      'A thin smashed beef patty with melted cheddar, pickles, and a soft potato bun. Served with a small side of fries.',
    image:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'crispy-chicken-sandwich',
    name: 'Crispy Chicken Sandwich',
    category: 'Burgers',
    price: 875,
    available: true,
    description:
      'Buttermilk chicken with a crunchy crust, cool slaw, and a mild honey glaze on a toasted bun.',
    image:
      'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'garden-margherita',
    name: 'Garden Margherita',
    category: 'Pizza',
    price: 1100,
    available: true,
    description:
      'A personal pizza with tomato sauce, fresh mozzarella, and basil. Baked until the crust is spotted and crisp.',
    image:
      'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'pepperoni-slice-tray',
    name: 'Pepperoni Slice Tray',
    category: 'Pizza',
    price: 1250,
    available: true,
    description:
      'Four pepperoni slices with a little extra cheese. Easy to share or keep for a late study night.',
    image:
      'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'tomato-basil-pasta',
    name: 'Tomato Basil Pasta',
    category: 'Pasta',
    price: 1025,
    available: true,
    description:
      'Short pasta in a slow tomato sauce with garlic, basil, and a spoon of olive oil. Vegetarian.',
    image:
      'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'market-greens',
    name: 'Market Greens',
    category: 'Salads',
    price: 750,
    available: true,
    description:
      'Crisp greens, cucumber, tomato, and toasted seeds with a lemon dressing. A lighter plate between classes.',
    image:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'warm-brownie',
    name: 'Warm Brownie',
    category: 'Desserts',
    price: 450,
    available: true,
    description:
      'A small chocolate brownie with a soft center. Best eaten while it is still warm.',
    image:
      'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'citrus-cooler',
    name: 'Citrus Cooler',
    category: 'Drinks',
    price: 325,
    available: true,
    description:
      'Orange and lemon over ice, lightly sweetened. No caffeine.',
    image:
      'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'mango-lassi',
    name: 'Mango Lassi',
    category: 'Drinks',
    price: 375,
    available: false,
    description:
      'A thick mango yogurt drink. Sold out today, so it cannot be added to the cart.',
    image:
      'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=1200&q=80',
  },
]

export const categories = [
  'All',
  ...new Set(menuItems.map((item) => item.category)),
]

export function getMenuItem(id) {
  return menuItems.find((item) => item.id === id)
}

export function formatPrice(price) {
  const value = Number(price) || 0
  const hasDecimals = Math.abs(value - Math.round(value)) > 0.001
  return `Rs. ${value.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`
}
