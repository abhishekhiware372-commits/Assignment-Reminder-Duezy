
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Mail, LockKeyhole, UserRound } from 'lucide-react'
import { motion } from 'framer-motion'
import AuthPage from './AuthPage'
import { BrandLoader } from '../../components/brand/BrandLoader'
import { useAuth } from '../../context/AuthContext'

export default function SignUp() {
  const { signUp, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  if (authLoading) {
    return <BrandLoader message="Checking session..." />
  }

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (name.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      const { session } = await signUp(name.trim(), email.trim(), password)

      if (session) {
        navigate('/', { replace: true })
        return
      }

      setSuccess(
        'Your student account has been created. Please check your email to confirm your address, then sign in.',
      )

      setTimeout(() => {
        navigate('/signin', { replace: true })
      }, 2500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create your account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPage
      title="Create your space."
      description="A better way to organise your studies starts here."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/signin"
            className="font-semibold text-[var(--duezy-accent-strong)] transition hover:opacity-80"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="signup-name" className="mb-2 block text-sm font-medium text-[var(--duezy-heading)]">
            Full name
          </label>

          <div className="relative">
            <UserRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] py-3.5 pl-11 pr-4 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="mb-2 block text-sm font-medium text-[var(--duezy-heading)]">
            Email address
          </label>

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />
            <input
              id="signup-email"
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
          <label htmlFor="signup-password" className="mb-2 block text-sm font-medium text-[var(--duezy-heading)]">
            Password
          </label>

          <div className="relative">
            <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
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

        <div>
          <label htmlFor="signup-confirm" className="mb-2 block text-sm font-medium text-[var(--duezy-heading)]">
            Confirm password
          </label>

          <div className="relative">
            <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />
            <input
              id="signup-confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] py-3.5 pl-11 pr-4 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-200">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-200">
            {success}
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
              Creating account...
            </>
          ) : (
            'Create my account'
          )}
        </motion.button>

        <p className="text-center text-xs leading-5 text-[var(--duezy-muted)]">
          By creating an account, you agree to use Duezy responsibly and keep your login details secure.
        </p>
      </form>
    </AuthPage>
  )
}
