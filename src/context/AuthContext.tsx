
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'

import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  error: string | null
  retrySessionRestore: () => Promise<void>
  passwordRecovery: boolean
  signUp: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ user: User | null; session: Session | null }>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const authRevision = useRef(0)

  useEffect(() => {
    if (!supabase) {
      setError('Supabase is not configured. Check the application environment settings.')
      setLoading(false)
      return
    }

    let active = true
    let authEventReceived = false

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      authRevision.current += 1
      authEventReceived = true
      setError(null)
      setSession(session)
      setUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true)
        if (window.location.pathname !== '/reset-password') {
          navigate('/reset-password', { replace: true })
        }
      } else if (event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setPasswordRecovery(false)
      }
      setLoading(false)
    })

    // Use getSession as a fallback, but don't let its result overwrite a newer
    // sign-in/sign-out event that arrives while the request is in flight.
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active || authEventReceived) return
      if (error) {
        console.error('Session error:', error)
        setError(`Could not restore your session: ${error.message}`)
        setLoading(false)
        return
      }
      setSession(data.session)
      setUser(data.session?.user ?? null)
      setLoading(false)
    }).catch((error: unknown) => {
      if (!active || authEventReceived) return
      console.error('Session restoration error:', error)
      setError(error instanceof Error ? error.message : 'Could not restore your session. Check your connection and try again.')
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [navigate])

  const retrySessionRestore = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured. Check the application environment settings.')
      return
    }
    setLoading(true)
    setError(null)
    const revision = authRevision.current
    try {
      const { data, error: restoreError } = await supabase.auth.getSession()
      if (restoreError) throw restoreError
      if (revision !== authRevision.current) return
      setSession(data.session)
      setUser(data.session?.user ?? null)
    } catch (restoreError) {
      if (revision !== authRevision.current) return
      console.error('Session retry failed:', restoreError)
      setError(restoreError instanceof Error ? restoreError.message : 'Could not restore your session. Check your connection and try again.')
    } finally {
      if (revision === authRevision.current) setLoading(false)
    }
  }, [])

  async function signUp(
    name: string,
    email: string,
    password: string
  ) {
    if (!supabase) throw new Error('Supabase is not configured.')

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          display_name: name,
          role: 'student',
          status: 'active',
        },
      },
    })

    if (error) throw error
    return { user: data.user ?? null, session: data.session ?? null }
  }

  async function signIn(email: string, password: string) {
    if (!supabase) throw new Error('Supabase is not configured.')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) throw error
  }

  async function signOut() {
    if (!supabase) throw new Error('Supabase is not configured.')

    const { error } = await supabase.auth.signOut()

    if (error) throw error
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        error,
        retrySessionRestore,
        passwordRecovery,
        signUp,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
