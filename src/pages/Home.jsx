import { Link } from 'react-router-dom'
import { ArrowRight, Clock3, Flame, Search, ShoppingBag, Tag } from 'lucide-react'
import FoodCard from '../components/FoodCard'
import { useMenuItems } from '../hooks/useMenuItems'
import { formatPrice } from '../data/menuItems'

const specialOffers = [
  {
    badge: '20% OFF',
    title: 'Student Lunch Combo',
    text: 'Pair any burger with a chilled drink between 12 PM and 3 PM.',
    cta: 'Browse Burgers',
    to: '/menu?category=Burgers',
    style: 'bg-orange-500 text-white',
    badgeStyle: 'bg-stone-900 text-amber-300',
    ctaStyle: 'text-white hover:text-amber-200',
  },
  {
    badge: 'BUNDLE',
    title: 'Study Night Pizza Tray',
    text: 'Freshly baked slices made for sharing during late lab sessions.',
    cta: 'Browse Pizza',
    to: '/menu?category=Pizza',
    style: 'bg-stone-900 text-white',
    badgeStyle: 'bg-amber-300 text-stone-900',
    ctaStyle: 'text-amber-300 hover:text-white',
  },
  {
    badge: 'SWEET DEAL',
    title: 'Dessert Add-On',
    text: 'Add a warm brownie to your meal for a quick break between classes.',
    cta: 'Browse Desserts',
    to: '/menu?category=Desserts',
    style: 'bg-amber-300 text-stone-900',
    badgeStyle: 'bg-stone-900 text-white',
    ctaStyle: 'text-stone-900 hover:text-orange-800',
  },
]

const steps = [
  {
    icon: Search,
    title: 'Browse the menu',
    text: 'Search by name, filter by category, and sort by price.',
  },
  {
    icon: ShoppingBag,
    title: 'Save a dish',
    text: 'Choose a quantity and keep it in a cart for this browser visit.',
  },
  {
    icon: Clock3,
    title: 'Checkout comes later',
    text: 'Payment, accounts, and order history are not connected yet.',
  },
]

export default function Home() {
  const { items: menuItems, categories, loading } = useMenuItems()
  const featured = menuItems.filter((item) => item.available && item.featured).slice(0, 3)
  const displayFeatured =
    featured.length > 0
      ? featured
      : menuItems.filter((item) => item.available).slice(0, 3)
  const foodCategories = categories.filter((category) => category !== 'All')

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-stone-900 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3 py-1 text-sm font-semibold text-stone-900">
              <Flame size={14} aria-hidden="true" />
              Fresh campus kitchen
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
              Find a meal between classes.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-stone-300">
              Look through today’s sample menu, open a dish, and add it to a
              temporary cart. This version stays in your browser.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                Explore menu
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                to="/orders"
                className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Order history
              </Link>
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-orange-500 to-amber-300 p-1 shadow-xl">
            <div className="rounded-[1.4rem] bg-stone-900 p-6">
              <p className="text-sm font-semibold text-amber-300">
                Tonight’s counter
              </p>
              <ul className="mt-4 space-y-3">
                {loading ? (
                  <li className="rounded-2xl bg-white/5 p-4 text-sm text-stone-400">
                    Loading today’s menu...
                  </li>
                ) : (
                  displayFeatured.map((item) => (
                    <li key={item.id}>
                      <Link
                        to={`/product/${item.id}`}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-white/5 p-2.5 transition hover:bg-white/10"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={item.image}
                            alt=""
                            className="h-12 w-12 rounded-xl object-cover"
                          />
                          <div>
                            <p className="font-semibold text-white">{item.name}</p>
                            <p className="text-xs text-stone-400">{item.category}</p>
                          </div>
                        </div>
                        <span className="rounded-full bg-amber-300 px-2.5 py-1 text-xs font-bold text-stone-900">
                          {formatPrice(item.price)}
                        </span>
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-stone-900">Popular categories</h2>
            <p className="mt-1 text-sm text-stone-600">
              Jump straight to what you are craving.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          {foodCategories.map((category) => {
            const count = menuItems.filter((item) => item.category === category).length
            return (
              <Link
                key={category}
                to={`/menu?category=${encodeURIComponent(category)}`}
                className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-800 transition hover:border-orange-500 hover:bg-orange-50 hover:text-orange-700"
              >
                <span>{category}</span>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                  {count}
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Featured Food Items */}
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-stone-900">Featured dishes</h2>
            <p className="mt-1 text-sm text-stone-600">
              Top picks ready to browse right now.
            </p>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:text-orange-800"
          >
            View all
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {loading ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl border border-stone-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {displayFeatured.map((item) => (
              <FoodCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Special Offers */}
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="flex items-center gap-2">
          <Tag size={20} className="text-orange-600" aria-hidden="true" />
          <h2 className="text-2xl font-bold text-stone-900">Special offers</h2>
        </div>
        <p className="mt-1 text-sm text-stone-600">
          Sample campus promos planned for the full ordering experience.
        </p>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {specialOffers.map((offer) => (
            <article
              key={offer.title}
              className={`flex flex-col justify-between rounded-2xl p-6 shadow-sm ${offer.style}`}
            >
              <div>
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold tracking-wide ${offer.badgeStyle}`}
                >
                  {offer.badge}
                </span>
                <h3 className="mt-4 text-xl font-bold">{offer.title}</h3>
                <p className="mt-2 text-sm leading-6 opacity-90">{offer.text}</p>
              </div>
              <Link
                to={offer.to}
                className={`mt-6 inline-flex items-center gap-1.5 text-sm font-semibold transition ${offer.ctaStyle}`}
              >
                {offer.cta}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-stone-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-5 px-4 py-12 md:grid-cols-3">
          {steps.map((step) => (
            <article key={step.title} className="rounded-2xl bg-stone-100 p-5">
              <step.icon className="text-orange-600" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold text-stone-900">{step.title}</h2>
              <p className="mt-2 text-sm leading-6 text-stone-600">{step.text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
