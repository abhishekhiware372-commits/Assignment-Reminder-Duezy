import { useCallback, useEffect, useRef, useState } from 'react'

interface CountdownState {
  remainingSeconds: number
  running: boolean
  endTimestamp: number | null
  sessionId: string
  sessionContext?: ManualFocusSession
  completionPending: boolean
  completedSessionIds: string[]
  pendingManualSessions: PendingManualSession[]
  manualSaveError: string | null
}

export interface ManualFocusSession {
  subjectId?: string
  assignmentId?: string
  durationMinutes: number
  mode: 'focus' | 'break'
}

interface PendingManualSession {
  sessionId: string
  session: ManualFocusSession
}

interface PersistentCountdown {
  remainingSeconds: number
  running: boolean
  reset: (seconds: number, startImmediately?: boolean) => void
  toggle: (sessionContext?: ManualFocusSession) => void
  getRemainingSeconds: () => number
  getSessionId: () => string
  getSessionContext: () => ManualFocusSession | undefined
  saveManualSession: (session: ManualFocusSession) => Promise<void>
  retryPendingManualSessions: () => Promise<void>
  pendingManualSaveCount: number
  manualSaveError: string | null
}

function makeSessionId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function readCountdown(key: string, initialSeconds: number): CountdownState {
  const fallback: CountdownState = {
    remainingSeconds: initialSeconds,
    running: false,
    endTimestamp: null,
    sessionId: makeSessionId(),
    sessionContext: undefined,
    completionPending: false,
    completedSessionIds: [],
    pendingManualSessions: [],
    manualSaveError: null,
  }

  try {
    const stored = localStorage.getItem(key)
    if (!stored) return fallback

    const parsed = JSON.parse(stored) as Partial<CountdownState>
    if (
      typeof parsed.remainingSeconds !== 'number' ||
      typeof parsed.running !== 'boolean' ||
      typeof parsed.sessionId !== 'string'
    ) {
      return fallback
    }

    const completedSessionIds = Array.isArray(parsed.completedSessionIds)
      ? parsed.completedSessionIds.filter((id): id is string => typeof id === 'string')
      : []
    const running = parsed.running && typeof parsed.endTimestamp === 'number'
    const remainingSeconds = running
      ? Math.max(0, Math.ceil((parsed.endTimestamp! - Date.now()) / 1000))
      : Math.max(0, Math.ceil(parsed.remainingSeconds))
    const expired = running && remainingSeconds === 0

    return {
      remainingSeconds,
      running: running && !expired,
      endTimestamp: running && !expired ? parsed.endTimestamp! : null,
      sessionId: parsed.sessionId,
      sessionContext: parsed.sessionContext &&
        typeof parsed.sessionContext.durationMinutes === 'number' &&
        (parsed.sessionContext.mode === 'focus' || parsed.sessionContext.mode === 'break')
        ? {
            assignmentId: typeof parsed.sessionContext.assignmentId === 'string' ? parsed.sessionContext.assignmentId : undefined,
            subjectId: typeof parsed.sessionContext.subjectId === 'string' ? parsed.sessionContext.subjectId : undefined,
            durationMinutes: parsed.sessionContext.durationMinutes,
            mode: parsed.sessionContext.mode,
          }
        : undefined,
      completionPending: Boolean(parsed.completionPending) || expired,
      completedSessionIds,
      pendingManualSessions: Array.isArray(parsed.pendingManualSessions)
        ? parsed.pendingManualSessions.filter((item): item is PendingManualSession =>
            Boolean(item) && typeof item === 'object' &&
            typeof item.sessionId === 'string' &&
            Boolean(item.session) && typeof item.session.durationMinutes === 'number' &&
            (item.session.mode === 'focus' || item.session.mode === 'break'),
          )
        : [],
      manualSaveError: typeof parsed.manualSaveError === 'string' ? parsed.manualSaveError : null,
    }
  } catch {
    return fallback
  }
}

export function usePersistentCountdown(
  storageKey: string,
  initialSeconds: number,
  onComplete: (sessionId: string, sessionContext?: ManualFocusSession) => void | Promise<void>,
  onManualSave: (sessionId: string, session: ManualFocusSession) => void | Promise<void> = async () => {},
): PersistentCountdown {
  const [state, setState] = useState<CountdownState>(() =>
    readCountdown(storageKey, initialSeconds),
  )
  const stateRef = useRef(state)
  const onCompleteRef = useRef(onComplete)
  const onManualSaveRef = useRef(onManualSave)
  const completionInFlightRef = useRef<string | null>(null)
  const manualSavesInFlightRef = useRef(new Set<string>())
  onCompleteRef.current = onComplete
  onManualSaveRef.current = onManualSave

  const save = useCallback((next: CountdownState) => {
    stateRef.current = next
    setState(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // The in-memory timer continues to work when browser storage is unavailable.
    }
  }, [storageKey])

  const syncWithClock = useCallback(() => {
    const current = stateRef.current
    if (!current.running || current.endTimestamp === null) return

    const remainingSeconds = Math.max(
      0,
      Math.ceil((current.endTimestamp - Date.now()) / 1000),
    )
    if (remainingSeconds === 0) {
      save({
        ...current,
        remainingSeconds: 0,
        running: false,
        endTimestamp: null,
        completionPending: true,
      })
    } else if (remainingSeconds !== current.remainingSeconds) {
      save({ ...current, remainingSeconds })
    }
  }, [save])

  const attemptPendingCompletion = useCallback(() => {
    const current = stateRef.current
    if (!current.completionPending || completionInFlightRef.current === current.sessionId) return
    if (current.completedSessionIds.includes(current.sessionId)) {
      save({ ...current, completionPending: false })
      return
    }

    const sessionId = current.sessionId
    completionInFlightRef.current = sessionId
    Promise.resolve(onCompleteRef.current(sessionId, current.sessionContext)).then(() => {
      const latest = stateRef.current
      if (latest.sessionId !== sessionId) return
      save({
        ...latest,
        completionPending: false,
        completedSessionIds: [...latest.completedSessionIds, sessionId].slice(-100),
      })
    }).catch((error: unknown) => {
      // Leave the completion pending for retry on a later online/visible event.
      console.error('[Duezy] Focus completion save failed; it will retry:', error)
    }).finally(() => {
      if (completionInFlightRef.current === sessionId) completionInFlightRef.current = null
    })
  }, [save])

  const savePendingManualSession = useCallback(async (pending: PendingManualSession) => {
    if (manualSavesInFlightRef.current.has(pending.sessionId)) return
    manualSavesInFlightRef.current.add(pending.sessionId)
    try {
      await onManualSaveRef.current(pending.sessionId, pending.session)
      const latest = stateRef.current
      save({
        ...latest,
        pendingManualSessions: latest.pendingManualSessions.filter((item) => item.sessionId !== pending.sessionId),
        manualSaveError: latest.pendingManualSessions.length > 1 ? latest.manualSaveError : null,
      })
    } catch (error) {
      const latest = stateRef.current
      save({ ...latest, manualSaveError: error instanceof Error ? error.message : 'Could not save the session.' })
      throw error
    } finally {
      manualSavesInFlightRef.current.delete(pending.sessionId)
    }
  }, [save])

  const retryPendingManualSessions = useCallback(async () => {
    for (const pending of [...stateRef.current.pendingManualSessions]) {
      try {
        await savePendingManualSession(pending)
      } catch {
        // Keep the failed item persisted; a future online/visible event or
        // the explicit Retry button can attempt it again with the same key.
        return
      }
    }
  }, [savePendingManualSession])

  const saveManualSession = useCallback((session: ManualFocusSession) => {
    const current = stateRef.current
    const sessionId = `stopped-${current.sessionId}`
    const pending: PendingManualSession = { sessionId, session }
    const existing = current.pendingManualSessions.find((item) => item.sessionId === sessionId)
    if (!existing) {
      save({
        ...current,
        pendingManualSessions: [...current.pendingManualSessions, pending],
        manualSaveError: null,
      })
    }
    return savePendingManualSession(existing ?? pending)
  }, [save, savePendingManualSession])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') syncWithClock()
    }
    const handleFocus = () => syncWithClock()
    const handlePageShow = () => syncWithClock()
    const retryCompletion = () => {
      if (document.visibilityState === 'visible') {
        attemptPendingCompletion()
        void retryPendingManualSessions()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleFocus)
    window.addEventListener('pageshow', handlePageShow)
    window.addEventListener('online', retryCompletion)
    document.addEventListener('visibilitychange', retryCompletion)
    window.addEventListener('focus', retryCompletion)
    window.addEventListener('pageshow', retryCompletion)
    syncWithClock()
    attemptPendingCompletion()
    void retryPendingManualSessions()

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('pageshow', handlePageShow)
      window.removeEventListener('online', retryCompletion)
      document.removeEventListener('visibilitychange', retryCompletion)
      window.removeEventListener('focus', retryCompletion)
      window.removeEventListener('pageshow', retryCompletion)
    }
  }, [attemptPendingCompletion, retryPendingManualSessions, syncWithClock])

  useEffect(() => {
    if (!state.running) return
    const interval = window.setInterval(syncWithClock, 1000)
    return () => window.clearInterval(interval)
  }, [state.running, syncWithClock])

  useEffect(() => {
    if (state.completionPending) attemptPendingCompletion()
  }, [state.completionPending, state.sessionId, attemptPendingCompletion])

  const reset = useCallback((seconds: number, startImmediately = false) => {
    const remainingSeconds = Math.max(0, Math.ceil(seconds))
    const now = Date.now()
    save({
      ...stateRef.current,
      remainingSeconds,
      running: startImmediately && remainingSeconds > 0,
      endTimestamp: startImmediately && remainingSeconds > 0 ? now + remainingSeconds * 1000 : null,
      sessionId: makeSessionId(),
      sessionContext: undefined,
      completionPending: false,
    })
  }, [save])

  const toggle = useCallback((sessionContext?: ManualFocusSession) => {
    const current = stateRef.current
    if (current.running && current.endTimestamp !== null) {
      const remainingSeconds = Math.max(
        0,
        Math.ceil((current.endTimestamp - Date.now()) / 1000),
      )
      save({
        ...current,
        remainingSeconds,
        running: false,
        endTimestamp: null,
        completionPending: remainingSeconds === 0,
      })
      return
    }

    if (current.remainingSeconds <= 0) return
    const endTimestamp = Date.now() + current.remainingSeconds * 1000
    save({
      ...current,
      running: true,
      endTimestamp,
      completionPending: false,
      // Capture task/session details once; pause and resume retain the snapshot.
      sessionContext: current.sessionContext ?? sessionContext,
    })
  }, [save])

  const getRemainingSeconds = useCallback(() => {
    const current = stateRef.current
    if (!current.running || current.endTimestamp === null) return current.remainingSeconds
    return Math.max(0, Math.ceil((current.endTimestamp - Date.now()) / 1000))
  }, [])

  const getSessionId = useCallback(() => stateRef.current.sessionId, [])
  const getSessionContext = useCallback(() => stateRef.current.sessionContext, [])

  return {
    remainingSeconds: state.remainingSeconds,
    running: state.running,
    reset,
    toggle,
    getRemainingSeconds,
    getSessionId,
    getSessionContext,
    saveManualSession,
    retryPendingManualSessions,
    pendingManualSaveCount: state.pendingManualSessions.length,
    manualSaveError: state.manualSaveError,
  }
}
