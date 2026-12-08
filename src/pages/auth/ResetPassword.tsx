import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LockKeyhole, Loader2, Mail } from 'lucide-react'
import { motion } from 'framer-motion'
import AuthPage from './AuthPage'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

type RecoveryStatus = 'checking' | 'ready' | 'invalid'

export default function ResetPassword() {
  const navigate = useNavigate()
  const { session, passwordRecovery } = useAuth()

  const [recoveryStatus, setRecoveryStatus] = useState<RecoveryStatus>('checking')
  const [linkError, setLinkError] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Fallback form to request another reset link when expired/invalid
  const [resendEmail, setResendEmail] = useState('')
  const [resending, setResending] = useState(false)
  const [resendMessage, setResendMessage] = useState('')
  const [resendError, setResendError] = useState('')

  const exchangeAttemptedRef = useRef(false)

  useEffect(() => {
    if (session || passwordRecovery) {
      setRecoveryStatus('ready')
      setLinkError('')
      return
    }

    if (!supabase) {
      setRecoveryStatus('invalid')
      setLinkError('Supabase is not configured.')
      return
    }

    const client = supabase
    let active = true

    async function verifyRecoveryCallback() {
      const searchParams = new URLSearchParams(window.location.search)
      const hashParams = new URLSearchParams(
        window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash,
      )

      const urlError =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error')

      if (urlError) {
        if (!active) return
        setLinkError(urlError.replace(/\+/g, ' '))
        setRecoveryStatus('invalid')
        return
      }

      // 1. Check if Supabase detectSessionInUrl already established the session
      const { data: initialData, error: initialError } = await client.auth.getSession()
      if (!active) return
      if (initialData.session) {
        setRecoveryStatus('ready')
        return
      }
      if (initialError) {
        setLinkError(initialError.message)
        setRecoveryStatus('invalid')
        return
      }

      // 2. PKCE callback (?code=...)
      const code = searchParams.get('code')
      if (code && !exchangeAttemptedRef.current) {
        exchangeAttemptedRef.current = true
        const { data: exchangeData, error: exchangeError } = await client.auth.exchangeCodeForSession(code)
        if (!active) return
        if (exchangeError || !exchangeData.session) {
          setLinkError(
            exchangeError?.message ||
              'This password reset link has expired or was opened in a different browser.',
          )
          setRecoveryStatus('invalid')
          return
        }
        window.history.replaceState({}, document.title, window.location.pathname)
        setRecoveryStatus('ready')
        return
      }

      // 3. Token hash recovery callback (?token_hash=...&type=recovery)
      const tokenHash = searchParams.get('token_hash')
      const queryType = searchParams.get('type')
      if (tokenHash && queryType === 'recovery' && !exchangeAttemptedRef.current) {
        exchangeAttemptedRef.current = true
        const { data: otpData, error: otpError } = await client.auth.verifyOtp({
          token_hash: tokenHash,
          type: 'recovery',
        })
        if (!active) return
        if (otpError || !otpData.session) {
          setLinkError(otpError?.message || 'This password reset link is invalid or has expired.')
          setRecoveryStatus('invalid')
          return
        }
        window.history.replaceState({}, document.title, window.location.pathname)
        setRecoveryStatus('ready')
        return
      }

      // 4. Implicit hash callback (#access_token=...&refresh_token=...&type=recovery)
      const accessToken = hashParams.get('access_token')
      const refreshToken = hashParams.get('refresh_token')
      const hashType = hashParams.get('type')
      if (accessToken && refreshToken && (!hashType || hashType === 'recovery') && !exchangeAttemptedRef.current) {
        exchangeAttemptedRef.current = true
        const { data: setData, error: setError } = await client.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        if (!active) return
        if (setError || !setData.session) {
          setLinkError(setError?.message || 'This password reset link is invalid or has expired.')
          setRecoveryStatus('invalid')
          return
        }
        window.history.replaceState({}, document.title, window.location.pathname)
        setRecoveryStatus('ready')
        return
      }

      // No valid recovery session or callback tokens found
      setLinkError('Your password reset link is missing, invalid, or has expired. Please request a new one.')
      setRecoveryStatus('invalid')
    }

    void verifyRecoveryCallback()

    return () => {
      active = false
    }
  }, [session, passwordRecovery])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }
    if (!supabase) {
      setError('Supabase is not configured.')
      return
    }

    setSubmitting(true)
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      if (!sessionData.session) {
        setRecoveryStatus('invalid')
        setLinkError('Your recovery session has expired. Please request a new password reset email.')
        return
      }

      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError

      setSuccess('Your password was updated. Redirecting to sign in…')
      await supabase.auth.signOut()
      window.setTimeout(() => navigate('/signin', { replace: true }), 1200)
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Unable to update your password.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRequestNewLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setResendError('')
    setResendMessage('')

    const cleanEmail = resendEmail.trim()
    if (!cleanEmail) {
      setResendError('Enter your email address to receive a new reset link.')
      return
    }
    if (!supabase) {
      setResendError('Supabase is not configured.')
      return
    }

    setResending(true)
    try {
      const { error: resetReqError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (resetReqError) throw resetReqError
      setResendMessage('A new password reset link has been sent to your email.')
    } catch (err) {
      setResendError(err instanceof Error ? err.message : 'Unable to send reset email.')
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthPage
      title="Choose a new password."
      description="Set a new password for your Duezy account."
      footer={
        <Link
          to="/signin"
          className="font-semibold text-[var(--duezy-accent-strong)] transition hover:opacity-80"
        >
          Back to sign in
        </Link>
      }
    >
      {recoveryStatus === 'checking' ? (
        <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--duezy-accent-strong)]" />
          <p className="text-sm text-[var(--duezy-muted)]">Verifying your recovery link…</p>
        </div>
      ) : recoveryStatus === 'invalid' ? (
        <div className="space-y-4">
          <p
            role="alert"
            className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-200"
          >
            {linkError || 'This password reset link is invalid or has expired.'}
          </p>

          <form onSubmit={handleRequestNewLink} className="space-y-3 pt-1">
            <label
              className="block text-sm font-medium text-[var(--duezy-heading)]"
              htmlFor="resend-reset-email"
            >
              Request another reset email
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />
              <input
                id="resend-reset-email"
                type="email"
                autoComplete="email"
                required
                value={resendEmail}
                onChange={(event) => setResendEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] py-3.5 pl-11 pr-4 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]"
              />
            </div>

            {resendError && (
              <p role="alert" className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-200">
                {resendError}
              </p>
            )}
            {resendMessage && (
              <p role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-200">
                {resendMessage}
              </p>
            )}

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              disabled={resending}
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--duezy-heading)] py-3.5 text-sm font-semibold text-[var(--duezy-bg)] shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resending ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Sending reset link…
                </>
              ) : (
                'Send new reset link'
              )}
            </motion.button>
          </form>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-[var(--duezy-heading)]" htmlFor="reset-password">
            New password
          </label>
          <div className="relative">
            <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] py-3.5 pl-11 pr-4 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]"
            />
          </div>
          <label className="block text-sm font-medium text-[var(--duezy-heading)]" htmlFor="reset-confirm">
            Confirm new password
          </label>
          <input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Re-enter your password"
            className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] px-4 py-3.5 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]"
          />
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
                Updating…
              </>
            ) : (
              'Update password'
            )}
          </motion.button>
        </form>
      )}
    </AuthPage>
  )
}
