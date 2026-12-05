import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LockKeyhole, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'
import AuthPage from './AuthPage'
import { supabase } from '../../lib/supabase'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSuccess('')
    if (password.length < 8) { setError('Your password must contain at least 8 characters.'); return }
    if (password !== confirmPassword) { setError('Your passwords do not match.'); return }
    if (!supabase) { setError('Supabase is not configured.'); return }
    setSubmitting(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      setSuccess('Your password was updated. You can sign in with it now.')
      await supabase.auth.signOut()
      window.setTimeout(() => navigate('/signin', { replace: true }), 1200)
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Unable to update your password.')
    } finally { setSubmitting(false) }
  }

  return <AuthPage title="Choose a new password." description="Set a new password for your Duezy account." footer={<Link to="/signin" className="font-semibold text-[var(--duezy-accent-strong)] transition hover:opacity-80">Back to sign in</Link>}>
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block text-sm font-medium text-[var(--duezy-heading)]" htmlFor="reset-password">New password</label>
      <div className="relative">
        <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--duezy-muted)]" />
        <input id="reset-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] py-3.5 pl-11 pr-4 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]" />
      </div>
      <label className="block text-sm font-medium text-[var(--duezy-heading)]" htmlFor="reset-confirm">Confirm new password</label>
      <input id="reset-confirm" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" className="w-full rounded-xl border border-[var(--duezy-border)] bg-[var(--duezy-surface-soft)] px-4 py-3.5 text-sm text-[var(--duezy-text)] outline-none transition placeholder:text-[var(--duezy-muted)]/70 focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)]" />
      {error && <p role="alert" className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-200">{error}</p>}
      {success && <p role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-200">{success}</p>}
      <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} disabled={submitting} type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--duezy-heading)] py-3.5 text-sm font-semibold text-[var(--duezy-bg)] shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
        {submitting ? <><Loader2 size={17} className="animate-spin" />Updating…</> : 'Update password'}
      </motion.button>
    </form>
  </AuthPage>
}
