import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Loader2,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { useMenuItems } from '../hooks/useMenuItems'
import { formatPrice } from '../data/menuItems'
import {
  buildFoodAssistantPrompt,
  isOpenRouterConfigured,
  sendChatMessage,
} from '../services/aiService'

const QUICK_SUGGESTIONS = [
  { label: 'Meal combo under Rs. 1,500?', featured: true },
  { label: 'Best under Rs. 1,000?' },
  { label: 'Show burgers' },
  { label: 'How do I track my order?' },
  { label: 'Free delivery rules?' },
]

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi! I'm your AI Food Assistant. Ask me about our menu, budget meal combos, prices, delivery fees, or what's in your cart.",
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function findMentionedMenuItems(text, menuItems) {
  if (!text || !Array.isArray(menuItems) || menuItems.length === 0) {
    return []
  }

  const matched = []
  for (const item of menuItems) {
    if (!item?.available || !item?.name) {
      continue
    }
    const pattern = new RegExp(`\\b${escapeRegExp(item.name)}\\b`, 'i')
    if (pattern.test(text)) {
      matched.push(item)
    }
    if (matched.length >= 4) {
      break
    }
  }
  return matched
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([WELCOME_MESSAGE])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [addedKeys, setAddedKeys] = useState({})
  const bottomRef = useRef(null)
  const inputRef = useRef(null)
  const timersRef = useRef([])

  const { items: menuItems } = useMenuItems()
  const {
    items: cartItems,
    addToCart,
    subtotal,
    deliveryFee,
    total,
    freeDeliveryThreshold,
  } = useCart()

  const configured = isOpenRouterConfigured()

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id)
      }
      timersRef.current = []
    }
  }, [])

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, sending, open])

  useEffect(() => {
    if (open) {
      inputRef.current?.focus()
    }
  }, [open])

  function handleQuickAdd(messageId, item) {
    addToCart(item, 1)
    const key = `${messageId}:${item.id}`
    setAddedKeys((curr) => ({ ...curr, [key]: true }))

    const timerId = window.setTimeout(() => {
      setAddedKeys((curr) => {
        const next = { ...curr }
        delete next[key]
        return next
      })
    }, 1600)
    timersRef.current.push(timerId)
  }

  async function submitMessage(rawText) {
    const text = rawText.trim()
    if (!text || sending) {
      return
    }

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    }

    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    setInput('')
    setSending(true)

    const systemPrompt = buildFoodAssistantPrompt({
      menuItems,
      cartItems,
      subtotal,
      deliveryFee,
      total,
      freeDeliveryThreshold,
    })

    // Send recent conversation history (excluding the static welcome message)
    const apiMessages = nextHistory
      .filter((msg) => msg.id !== 'welcome' && !msg.isError)
      .slice(-10)

    const result = await sendChatMessage({
      messages: apiMessages,
      systemPrompt,
      menuItems,
      cartItems,
      freeDeliveryThreshold,
    })

    setSending(false)

    if (result.error) {
      setMessages((curr) => [
        ...curr,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: result.error,
          isError: true,
        },
      ])
      return
    }

    setMessages((curr) => [
      ...curr,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: result.reply,
      },
    ])
  }

  function handleFormSubmit(event) {
    event.preventDefault()
    submitMessage(input)
  }

  function handleClear() {
    setMessages([WELCOME_MESSAGE])
    setInput('')
    setAddedKeys({})
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {open && (
        <section
          aria-label="AI Food Assistant chat"
          className="flex h-[32rem] max-h-[80vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl sm:w-96"
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-3 bg-stone-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500 text-white">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold leading-tight">AI Food Assistant</h2>
                <p className="text-[11px] text-stone-300">
                  {configured
                    ? 'Menu & cart aware'
                    : 'Add OpenRouter key in .env'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                title="Clear chat"
                aria-label="Clear chat"
                className="rounded-full p-2 text-stone-300 transition hover:bg-white/10 hover:text-white"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="rounded-full p-2 text-stone-300 transition hover:bg-white/10 hover:text-white"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-stone-50 px-4 py-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user'
              const showQuickAdd =
                !isUser && !msg.isError && msg.id !== 'welcome'
              const mentionedItems = showQuickAdd
                ? findMentionedMenuItems(msg.content, menuItems)
                : []

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                      isUser
                        ? 'rounded-br-sm bg-orange-500 text-white'
                        : msg.isError
                          ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-700'
                          : 'rounded-bl-sm border border-stone-200 bg-white text-stone-800'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* One-click Add to Cart actions for mentioned menu items */}
                  {mentionedItems.length > 0 && (
                    <div className="mt-2 flex max-w-[92%] flex-wrap gap-1.5">
                      {mentionedItems.map((item) => {
                        const key = `${msg.id}:${item.id}`
                        const isAdded = Boolean(addedKeys[key])
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleQuickAdd(msg.id, item)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs transition active:scale-95 ${
                              isAdded
                                ? 'bg-green-600 text-white'
                                : 'border border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-500 hover:text-white'
                            }`}
                          >
                            {isAdded ? (
                              <>
                                <Check size={12} aria-hidden="true" />
                                Added!
                              </>
                            ) : (
                              <>
                                <Plus size={12} aria-hidden="true" />
                                Add {item.name} ({formatPrice(item.price)})
                              </>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-600 shadow-xs">
                  <Loader2
                    size={14}
                    className="animate-spin text-orange-500"
                    aria-hidden="true"
                  />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Suggestions */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-stone-100 bg-white px-3 py-2">
            {QUICK_SUGGESTIONS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={sending}
                onClick={() => submitMessage(chip.label)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                  chip.featured
                    ? 'border border-orange-500 bg-orange-500 text-white hover:bg-orange-600'
                    : 'border border-amber-300 bg-amber-50 text-stone-800 hover:bg-amber-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleFormSubmit}
            className="flex items-center gap-2 border-t border-stone-200 bg-white p-3"
          >
            <label htmlFor="chat-widget-input" className="sr-only">
              Ask the AI Food Assistant
            </label>
            <input
              id="chat-widget-input"
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about dishes, combos, delivery..."
              disabled={sending}
              className="flex-1 rounded-full border border-stone-300 bg-stone-50 px-4 py-2 text-sm text-stone-900 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-200 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              <Send size={15} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={open ? 'Close AI Food Assistant' : 'Open AI Food Assistant'}
        className="inline-flex h-14 items-center gap-2 rounded-full bg-stone-900 px-4 text-sm font-semibold text-white shadow-xl ring-2 ring-orange-500 transition hover:bg-stone-800 active:scale-95"
      >
        {open ? (
          <X size={20} className="text-amber-300" aria-hidden="true" />
        ) : (
          <>
            <MessageCircle size={20} className="text-amber-300" aria-hidden="true" />
            <span className="hidden sm:inline">Ask AI</span>
          </>
        )}
      </button>
    </div>
  )
}
