
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Mail, LockKeyhole } from 'lucide-react'
import { motion } from 'framer-motion'
import AuthPage from './AuthPage'
import { BrandLoader } from '../../components/brand/BrandLoader'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

export default function SignIn() {
  const { signIn, user, loading: authLoading, error: sessionRestoreError, retrySessionRestore } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const deletionState = location.state as { accountDeleted?: boolean; storageCleanupComplete?: boolean; localStateCleared?: boolean } | null

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState(() => deletionState?.accountDeleted
    ? deletionState.storageCleanupComplete === false || deletionState.localStateCleared === false
      ? 'Your account was deleted. Some stored files or local data could not be fully cleared.'
      : 'Your Duezy account was permanently deleted.'
    : '')

  useEffect(() => {
    if (deletionState?.accountDeleted) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [deletionState?.accountDeleted, location.pathname, navigate])

  if (authLoading) {
    return <BrandLoader message="Checking session..." />
  }

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)

    try {
      await signIn(email.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleForgotPassword() {
    setError('')
    setMessage('')

    if (!email.trim()) {
      setError('Enter your email address first.')
      return
    }

    if (!supabase) {
      setError('Supabase is not configured.')
      return
    }

    setSubmitting(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        },
      )

      if (error) throw error

      setMessage('If an account exists for this email, a password reset link will be sent.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPage
      title="Welcome back."
      description="Sign in to continue planning, learning and making progress."
      footer={
        <>
          Don't have an account?{' '}
          <Link
            to="/signup"
            className="font-semibold text-[var(--duezy-accent-strong)] transition hover:opacity-80"
          >
            Create account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {sessionRestoreError && (
          <div role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-200">
            <p>{sessionRestoreError}</p>
            <button type="button" onClick={() => void retrySessionRestore()} className="mt-2 font-semibold underline underline-offset-2">Retry session restore</button>
          </div>
        )}
        <div>
          <label htmlFor="signin-email" className="mb-2 block text-sm font-medium text-[var(--duezy-heading)]">
            Email address
          </label>

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] py-3.5 pl-11 pr-4 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]"
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="signin-password" className="text-sm font-medium text-[var(--duezy-heading)]">
              Password
            </label>

            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={submitting}
              className="text-xs font-medium text-[var(--duezy-accent-strong)] transition hover:opacity-80 disabled:opacity-50"
            >
              Forgot password?
            </button>
          </div>

          <div className="relative">
            <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />

            <input
              id="signin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] py-3.5 pl-11 pr-12 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]"
            />

            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--duezy-muted)] transition hover:text-[var(--duezy-heading)]"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-200">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="rounded-lg border border-[var(--duezy-accent)] bg-[var(--duezy-accent-soft)] p-3 text-sm text-[var(--duezy-heading)]">
            {message}
          </p>
        )}

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          disabled={submitting}
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--duezy-heading)] py-3.5 text-sm font-semibold text-[var(--duezy-bg)] shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Please wait...
            </>
          ) : (
            'Sign in to Duezy'
          )}
        </motion.button>
      </form>
    </AuthPage>
  )
}
