import { formatPrice } from '../data/menuItems'

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const REQUEST_TIMEOUT_MS = 15000

const FALLBACK_MODELS = [
  'google/gemma-3-27b-it:free',
  'meta-llama/llama-3.2-3b-instruct:free',
  'openrouter/free',
]

export function isOpenRouterConfigured() {
  return Boolean(import.meta.env.VITE_OPENROUTER_API_KEY)
}

function getModelList() {
  const configured = import.meta.env.VITE_OPENROUTER_MODEL?.trim()
  const list = configured ? [configured, ...FALLBACK_MODELS] : [...FALLBACK_MODELS]
  return [...new Set(list)]
}

function extractMessageText(message) {
  if (!message) {
    return ''
  }

  if (typeof message.content === 'string') {
    return message.content.trim()
  }

  if (Array.isArray(message.content)) {
    const joined = message.content
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join(' ')
      .trim()
    if (joined) {
      return joined
    }
  }

  return ''
}

export function buildFoodAssistantPrompt({
  menuItems = [],
  cartItems = [],
  subtotal = 0,
  deliveryFee = 0,
  total = 0,
  freeDeliveryThreshold = 2500,
}) {
  const menuLines =
    menuItems.length > 0
      ? menuItems
          .map((item) => {
            const status = item.available ? 'Available' : 'Sold out'
            return `- ${item.name} (${item.category}, ${formatPrice(item.price)}, ${status})`
          })
          .join('\n')
      : 'None loaded.'

  const cartSummary =
    cartItems.length > 0
      ? cartItems
          .map((item) => `${item.quantity}x ${item.name}`)
          .join(', ') +
        ` | Subtotal: ${formatPrice(subtotal)}, Delivery: ${
          deliveryFee === 0 ? 'Free' : formatPrice(deliveryFee)
        }, Total: ${formatPrice(total)}`
      : 'Empty.'

  return [
    'You are the AI Food Assistant for "AI Food". Reply concisely (2-3 short sentences or brief bullets).',
    'RULES:',
    '1. Language matching: Always reply in the same language the user writes in (English or Roman Urdu). Keep exact menu item names and prices accurate.',
    '2. Topic restriction: ONLY answer questions about the AI Food menu, dishes, prices, categories, cart, delivery fees, or order tracking. If the user asks anything unrelated/off-topic (in English or Roman Urdu), politely decline in the same language and say you can only help with AI Food menu, orders, cart, and delivery.',
    '3. Only recommend items listed in MENU. Never invent items or prices. Mention if an item is Sold out.',
    '4. Budget Meal Combos: When asked for a meal combo or budget deal (e.g., "Meal combo under Rs. 1,500?" or "1500 rupay mein best combo batao"), combine 2+ Available items (main + drink/dessert/side) within the requested budget using exact MENU names, show the exact total price in Rs., and briefly state how much more is needed for free delivery (Rs. 2,500+).',
    `RULES INFO: Currency is Pakistani Rupees (Rs.). Delivery is Rs. 250 (free at ${formatPrice(freeDeliveryThreshold)}+). Payment: Cash on Delivery. Track orders at /orders (pending -> confirmed -> preparing -> ready -> delivered / cancelled).`,
    `MENU:\n${menuLines}`,
    `CART: ${cartSummary}`,
  ].join('\n')
}

const ROMAN_URDU_WORDS = new Set([
  'kya',
  'hai',
  'hain',
  'mein',
  'batao',
  'dikhao',
  'sasta',
  'sasti',
  'kahan',
  'kaise',
  'kitna',
  'kitne',
  'chahiye',
  'milega',
  'aur',
  'nahi',
  'hoga',
  'mera',
  'meri',
  'apna',
  'bhook',
  'khana',
  'khaana',
  'mazedar',
  'acha',
  'achha',
  'bhai',
  'yaar',
  'rupay',
  'kam',
  'tak',
  'andar',
  'se',
])

function isRomanUrdu(text) {
  const words = String(text || '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean)
  for (const word of words) {
    if (ROMAN_URDU_WORDS.has(word)) {
      return true
    }
  }
  return false
}

function extractBudget(text) {
  const cleaned = String(text || '').replace(/,/g, '')
  const match =
    cleaned.match(/(?:rs\.?|pkr)\s*(\d+(?:\.\d{1,2})?)/i) ||
    cleaned.match(/(\d+(?:\.\d{1,2})?)\s*(?:rs\.?|pkr|rupay|rupees?|mein|se\s+kam|tak)/i) ||
    cleaned.match(/(?:under|below|max|within|budget(?:\s+of)?)\s*(?:rs\.?|pkr)?\s*(\d+(?:\.\d{1,2})?)/i)
  if (!match) {
    return null
  }
  const value = Number(match[1])
  return Number.isFinite(value) && value > 0 ? value : null
}

function buildComboFromMenu(available, budget) {
  const mains = available
    .filter((i) => ['Burgers', 'Pizza', 'Pasta', 'Salads'].includes(i.category))
    .sort((a, b) => b.price - a.price)
  const extras = available
    .filter((i) => ['Drinks', 'Desserts'].includes(i.category))
    .sort((a, b) => a.price - b.price)

  // Prefer 1 main + 1 extra that fits closest to the budget
  let best = []
  let bestTotal = -1

  for (const main of mains) {
    for (const extra of extras) {
      const sum = main.price + extra.price
      if (sum <= budget && sum > bestTotal) {
        best = [main, extra]
        bestTotal = sum
      }
    }
  }

  // Try adding a second extra if still comfortably under budget
  if (best.length === 2) {
    for (const extra of extras) {
      if (best.some((i) => i.id === extra.id)) {
        continue
      }
      if (bestTotal + extra.price <= budget) {
        best = [...best, extra]
        bestTotal += extra.price
        break
      }
    }
  }

  if (best.length >= 2) {
    return { combo: best, total: bestTotal }
  }

  // Fallback: pick cheapest items until at least 2 fit
  const byPrice = [...available].sort((a, b) => a.price - b.price)
  const chosen = []
  let running = 0
  for (const item of byPrice) {
    if (running + item.price <= budget) {
      chosen.push(item)
      running += item.price
    }
  }
  return { combo: chosen, total: running }
}

export function buildLocalFallbackReply(
  userMessage,
  menuItems = [],
  cartItems = [],
  freeDeliveryThreshold = 2500,
) {
  const text = String(userMessage || '').trim()
  const lower = text.toLowerCase()
  const urdu = isRomanUrdu(text)
  const available = menuItems.filter((item) => item?.available)

  const asksCombo =
    /\b(combo|deal|meal|budget|under|below|sasta|sasti|kam)\b/i.test(lower) ||
    extractBudget(lower) !== null

  if (asksCombo && available.length >= 2) {
    const budget = extractBudget(lower) ?? 1500
    const { combo, total } = buildComboFromMenu(available, budget)

    if (combo.length >= 2) {
      const lines = combo
        .map((item) => `- ${item.name} (${formatPrice(item.price)})`)
        .join('\n')
      const remaining = Math.max(0, freeDeliveryThreshold - total)

      if (urdu) {
        const deliveryLine =
          remaining === 0
            ? 'Is combo par delivery bilkul FREE hai!'
            : `Free delivery (${formatPrice(freeDeliveryThreshold)}+) ke liye sirf ${formatPrice(remaining)} aur add karein.`
        return `Yeh raha ${formatPrice(budget)} ke andar best combo:\n${lines}\nTotal: ${formatPrice(total)}\n${deliveryLine}`
      }

      const deliveryLine =
        remaining === 0
          ? 'This combo qualifies for FREE delivery!'
          : `Add ${formatPrice(remaining)} more to unlock free delivery (${formatPrice(freeDeliveryThreshold)}+).`
      return `Here is a great combo under ${formatPrice(budget)}:\n${lines}\nTotal: ${formatPrice(total)}\n${deliveryLine}`
    }

    const cheapest = [...available].sort((a, b) => a.price - b.price).slice(0, 2)
    const minSum = cheapest.reduce((sum, i) => sum + i.price, 0)
    const names = cheapest
      .map((i) => `${i.name} (${formatPrice(i.price)})`)
      .join(' + ')
    return urdu
      ? `${formatPrice(budget)} mein 2 items mushkil hain. Sab se sasta option: ${names} = ${formatPrice(minSum)}.`
      : `Our two most affordable items are ${names} = ${formatPrice(minSum)}, just above ${formatPrice(budget)}.`
  }

  if (/\b(delivery|deliver|fee|free|charges)\b/i.test(lower)) {
    return urdu
      ? `Delivery fee flat Rs. 250 hai, aur ${formatPrice(freeDeliveryThreshold)}+ ke orders par delivery bilkul FREE hai! Payment Cash on Delivery hai.`
      : `Delivery is a flat Rs. 250 fee, and it is FREE on orders of ${formatPrice(freeDeliveryThreshold)} or more. Payment is Cash on Delivery.`
  }

  if (/\b(track|tracking|status|orders?|kahan)\b/i.test(lower)) {
    return urdu
      ? 'Apna order track karne ke liye /orders page kholein. Status flow hai: pending → confirmed → preparing → ready → delivered.'
      : 'You can track your orders on the /orders page. Status flow: pending → confirmed → preparing → ready → delivered.'
  }

  if (/\b(cart|basket|bag)\b/i.test(lower)) {
    if (!cartItems || cartItems.length === 0) {
      return urdu
        ? 'Aapka cart abhi khaali hai. Menu se kuch tasty add karein!'
        : 'Your cart is currently empty. Add something tasty from the menu!'
    }
    const summary = cartItems
      .map((item) => `${item.quantity}x ${item.name}`)
      .join(', ')
    const sub = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
    const rem = Math.max(0, freeDeliveryThreshold - sub)
    return urdu
      ? `Aapke cart mein hai: ${summary}. Subtotal: ${formatPrice(sub)}. ${
          rem === 0
            ? 'Free delivery unlock hai!'
            : `Free delivery ke liye ${formatPrice(rem)} aur add karein.`
        }`
      : `Your cart has: ${summary}. Subtotal: ${formatPrice(sub)}. ${
          rem === 0
            ? 'You have unlocked free delivery!'
            : `Add ${formatPrice(rem)} more for free delivery.`
        }`
  }

  const categoryMatches = [
    { key: 'burger', label: 'Burgers' },
    { key: 'pizza', label: 'Pizza' },
    { key: 'pasta', label: 'Pasta' },
    { key: 'salad', label: 'Salads' },
    { key: 'dessert', label: 'Desserts' },
    { key: 'sweet', label: 'Desserts' },
    { key: 'brownie', label: 'Desserts' },
    { key: 'drink', label: 'Drinks' },
  ]
  const matchedCategory = categoryMatches.find((c) => lower.includes(c.key))
  if (matchedCategory) {
    const items = available.filter(
      (i) => i.category === matchedCategory.label,
    )
    if (items.length > 0) {
      const list = items
        .map((i) => `- ${i.name} (${formatPrice(i.price)})`)
        .join('\n')
      return urdu
        ? `Humare available ${matchedCategory.label}:\n${list}`
        : `Here are our available ${matchedCategory.label}:\n${list}`
    }
  }

  const isFoodRelated =
    /\b(menu|food|dish|eat|price|cheap|recommend|best|khana|khaana|bhook|suggest|available)\b/i.test(
      lower,
    )
  if (isFoodRelated && available.length > 0) {
    const picks = available
      .slice(0, 3)
      .map((i) => `- ${i.name} (${formatPrice(i.price)})`)
      .join('\n')
    return urdu
      ? `Yeh hamare popular available dishes hain:\n${picks}`
      : `Here are a few popular available dishes:\n${picks}`
  }

  return urdu
    ? 'Main sirf AI Food menu, dishes, combos, cart, delivery fees aur order tracking mein madad kar sakta hoon. Poochhein jaise "1500 rupay mein best combo batao"!'
    : 'I can only help with the AI Food menu, dishes, budget combos, cart, delivery fees, and order tracking. Try asking "Meal combo under Rs. 1,500?"!'
}

export async function sendChatMessage({
  messages,
  systemPrompt,
  menuItems = [],
  cartItems = [],
  freeDeliveryThreshold = 2500,
}) {
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY
  const lastUserMessage =
    [...messages].reverse().find((msg) => msg.role === 'user')?.content || ''

  if (!apiKey) {
    return {
      reply:
        'The AI assistant is almost ready! Add your VITE_OPENROUTER_API_KEY to the local .env file and restart the dev server to enable live responses.',
      isConfigNotice: true,
      error: null,
    }
  }

  const models = getModelList()
  const payloadMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map(({ role, content }) => ({ role, content })),
  ]

  for (const model of models) {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    try {
      const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'AI Food Ordering System',
        },
        body: JSON.stringify({
          model,
          messages: payloadMessages,
          temperature: 0.4,
          max_tokens: 300,
        }),
      })

      if (!response.ok) {
        console.warn(
          `[AI Assistant] Model "${model}" failed with HTTP ${response.status}`,
        )
        // Invalid/unauthorized key won't succeed on another model — stop immediately
        if (response.status === 401 || response.status === 403) {
          return {
            reply: null,
            error:
              'OpenRouter rejected the API key. Please double-check VITE_OPENROUTER_API_KEY in your .env file.',
          }
        }
        continue
      }

      const data = await response.json()
      const message = data?.choices?.[0]?.message
      const content = extractMessageText(message)

      if (content) {
        return { reply: content, model, error: null }
      }

      console.warn(
        `[AI Assistant] Model "${model}" returned empty content${
          message?.reasoning ? ' (reasoning-only response)' : ''
        }`,
      )
    } catch (err) {
      const reason =
        err?.name === 'AbortError'
          ? `timed out after ${REQUEST_TIMEOUT_MS}ms`
          : err?.message || 'network error'
      console.warn(`[AI Assistant] Model "${model}" failed: ${reason}`)
    } finally {
      window.clearTimeout(timeoutId)
    }
  }

  return {
    reply: buildLocalFallbackReply(
      lastUserMessage,
      menuItems,
      cartItems,
      freeDeliveryThreshold,
    ),
    isFallback: true,
    error: null,
  }
}
