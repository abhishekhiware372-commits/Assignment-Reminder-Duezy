import duezyEmblemNew from '../../assets/duezy-emblem-new.png'
import duezyLogoNew from '../../assets/duezy-logo-new.png'

export interface BrandLogoProps {
  variant?: 'emblem' | 'horizontal' | 'full'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  surface?: 'auto' | 'light' | 'dark'
  showSubtitle?: boolean
  subtitle?: string
  className?: string
}

const EMBLEM_SIZES = {
  xs: 'w-7 h-7 rounded-lg',
  sm: 'w-8 h-8 rounded-xl',
  md: 'w-9 h-9 rounded-xl',
  lg: 'w-12 h-12 rounded-2xl',
  xl: 'w-16 h-16 rounded-2xl',
} as const

const WORDMARK_SIZES = {
  xs: 'text-base',
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
  xl: 'text-3xl',
} as const

const FULL_SIZES = {
  xs: 'w-20',
  sm: 'w-24',
  md: 'w-28',
  lg: 'w-36',
  xl: 'w-44',
} as const

export function BrandLogo({
  variant = 'horizontal',
  size = 'md',
  surface = 'auto',
  showSubtitle = false,
  subtitle = 'Calm Academic Studio',
  className = '',
}: BrandLogoProps) {
  const wordmarkTone =
    surface === 'dark'
      ? 'text-white'
      : surface === 'light'
        ? 'text-[#242424]'
        : 'text-[var(--duezy-heading)]'

  const subtitleTone =
    surface === 'dark'
      ? 'text-slate-400'
      : surface === 'light'
        ? 'text-[#6E6C66]'
        : 'text-[var(--duezy-muted)]'

  if (variant === 'full') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl bg-[#050A16] p-2 border border-black/10 dark:border-white/10 shadow-[0_10px_28px_-10px_rgba(37,99,235,0.38)] ${className}`}
      >
        <img
          src={duezyLogoNew}
          alt="Duezy"
          draggable={false}
          decoding="async"
          className={`${FULL_SIZES[size]} h-auto aspect-square object-contain rounded-xl select-none`}
        />
      </div>
    )
  }

  const emblemBox = (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-[#050A16] border border-black/10 dark:border-white/12 shadow-[0_6px_18px_-6px_rgba(37,99,235,0.4)] ${EMBLEM_SIZES[size]}`}
    >
      <img
        src={duezyEmblemNew}
        alt={variant === 'emblem' ? 'Duezy' : ''}
        draggable={false}
        decoding="async"
        className="w-full h-full object-contain scale-[1.06] select-none"
      />
    </span>
  )

  if (variant === 'emblem') {
    return <span className={`inline-flex items-center ${className}`}>{emblemBox}</span>
  }

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {emblemBox}
      <span className="flex flex-col text-left">
        <span
          className={`font-sans font-bold tracking-tight leading-none ${WORDMARK_SIZES[size]} ${wordmarkTone}`}
        >
          Duezy
        </span>
        {showSubtitle && (
          <span className={`text-[11px] font-medium mt-0.5 leading-none ${subtitleTone}`}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  )
}
