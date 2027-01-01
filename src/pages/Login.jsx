import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, LogIn, UtensilsCrossed } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured } from '../lib/supabase'

export default function Login() {
  const { user, profile, isAdmin, loading: authLoading, signIn, signOut } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }

    setSubmitting(true)
    const { error: signInError } = await signIn(trimmedEmail, password)
    setSubmitting(false)

    if (signInError) {
      setError(signInError.message || 'Unable to log in. Please try again.')
      return
    }

    navigate('/')
  }

  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-20 text-stone-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" aria-hidden="true" />
        Checking your session...
      </div>
    )
  }

  if (user) {
    const displayName = profile?.full_name || user.user_metadata?.full_name || user.email
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-300 text-stone-900">
            <UtensilsCrossed size={22} aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-stone-900">
            You are already logged in
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Signed in as <strong className="text-stone-900">{displayName}</strong>
            {profile?.role ? ` (${profile.role})` : ''}.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/menu"
              className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              Browse menu
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
              >
                Admin dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={signOut}
              className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
        <div className="bg-stone-900 px-6 py-7 text-white sm:px-8">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-white">
            <LogIn size={18} aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">Welcome back</h1>
          <p className="mt-1 text-sm text-stone-300">
            Log in to your AI Food account to place and track orders.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6 sm:p-8">
          {!isSupabaseConfigured && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-stone-800"
            >
              Supabase credentials are missing. Copy <code>.env.example</code> to{' '}
              <code>.env</code>, add your URL and anon key, and restart the dev server.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <label className="block text-sm font-semibold text-stone-700">
            Email
            <input
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </label>

          <label className="block text-sm font-semibold text-stone-700">
            Password
            <input
              type="password"
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            )}
            {submitting ? 'Logging in...' : 'Log in'}
          </button>

          <p className="pt-2 text-center text-sm text-stone-600">
            New here?{' '}
            <Link to="/signup" className="font-semibold text-orange-700 hover:underline">
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
