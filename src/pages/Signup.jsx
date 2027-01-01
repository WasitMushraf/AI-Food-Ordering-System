import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Loader2, UserPlus } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured } from '../lib/supabase'

export default function Signup() {
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).')
      return
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    const { data, error: signUpError } = await signUp(
      trimmedName,
      trimmedEmail,
      password,
    )
    setSubmitting(false)

    if (signUpError) {
      setError(signUpError.message || 'Unable to create account. Please try again.')
      return
    }

    // If email confirmation is disabled in Supabase, user is signed in immediately
    if (data?.session) {
      navigate('/')
      return
    }

    setSuccess(
      'Account created! Please check your email inbox to confirm your account, then log in.',
    )
    setFullName('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
        <div className="bg-stone-900 px-6 py-7 text-white sm:px-8">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-amber-300 text-stone-900">
            <UserPlus size={18} aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">Create your account</h1>
          <p className="mt-1 text-sm text-stone-300">
            Sign up as a customer to save orders and speed up checkout.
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

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p>{success}</p>
                <Link
                  to="/login"
                  className="mt-2 inline-block font-semibold text-green-900 underline"
                >
                  Go to login
                </Link>
              </div>
            </div>
          )}

          <label className="block text-sm font-semibold text-stone-700">
            Full name
            <input
              type="text"
              name="fullName"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Alex Johnson"
              autoComplete="name"
              required
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </label>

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
              placeholder="At least 6 characters"
              autoComplete="new-password"
              minLength={6}
              required
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-normal text-stone-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </label>

          <label className="block text-sm font-semibold text-stone-700">
            Confirm password
            <input
              type="password"
              name="confirmPassword"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              minLength={6}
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
            {submitting ? 'Creating account...' : 'Sign up'}
          </button>

          <p className="pt-2 text-center text-sm text-stone-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-orange-700 hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
