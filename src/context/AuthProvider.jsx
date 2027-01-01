import { useCallback, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { AuthContext } from './authContext'

async function fetchUserProfile(userId) {
  if (!supabase || !userId) {
    return null
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, address, role')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('Failed to load user profile:', error.message)
    return null
  }

  return data
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  const user = session?.user ?? null
  const isAdmin = profile?.role === 'admin'

  // Check initial session and listen for future auth changes (login, logout, refresh)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return undefined
    }

    let active = true

    async function loadInitialSession() {
      const { data, error } = await supabase.auth.getSession()

      if (!active) {
        return
      }

      if (error) {
        console.error('Failed to get auth session:', error.message)
        setLoading(false)
        return
      }

      const initialSession = data.session ?? null
      setSession(initialSession)

      if (initialSession?.user) {
        const userProfile = await fetchUserProfile(initialSession.user.id)
        if (active) {
          setProfile(userProfile)
        }
      }

      if (active) {
        setLoading(false)
      }
    }

    loadInitialSession()

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!active) {
          return
        }
        setSession(nextSession ?? null)
        if (!nextSession?.user) {
          setProfile(null)
        }
      },
    )

    return () => {
      active = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  // Keep profile in sync whenever the logged-in user changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id) {
      return undefined
    }

    let active = true

    async function syncProfile() {
      const userProfile = await fetchUserProfile(user.id)
      if (active) {
        setProfile(userProfile)
      }
    }

    syncProfile()

    return () => {
      active = false
    }
  }, [user?.id])

  const signUp = useCallback(async (fullName, email, password) => {
    if (!supabase) {
      return {
        data: null,
        error: new Error(
          'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.',
        ),
      }
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    })

    return { data, error }
  }, [])

  const signIn = useCallback(async (email, password) => {
    if (!supabase) {
      return {
        data: null,
        error: new Error(
          'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.',
        ),
      }
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    return { data, error }
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) {
      return { error: null }
    }

    const { error } = await supabase.auth.signOut()
    if (!error) {
      setSession(null)
      setProfile(null)
    }
    return { error }
  }, [])

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      isAdmin,
      loading,
      signUp,
      signIn,
      signOut,
    }),
    [session, user, profile, isAdmin, loading, signUp, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
