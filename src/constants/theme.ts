import { PastelTone, Priority, AssignmentStatus } from '../types/duezy'

export interface PastelToken {
  label: string
  hex: string
  deepHex: string
  surfaceLight: string
  surfaceDark: string
  gradient: string
  softBg: string
  border: string
  text: string
  glow: string
}

export const PASTEL_TOKENS: Record<PastelTone, PastelToken> = {
  mauve: {
    label: 'Dusty Mauve',
    hex: '#D9B8C7',
    deepHex: '#B68A9F',
    surfaceLight: '#F3E5EC',
    surfaceDark: '#3B2C33',
    gradient: 'linear-gradient(145deg, #EAD1DD 0%, #D9B8C7 58%, #C99FB3 100%)',
    softBg: 'bg-[#D9B8C7]/25 dark:bg-[#D9B8C7]/15',
    border: 'border-[#D9B8C7]/60 dark:border-[#D9B8C7]/30',
    text: 'text-[#6A4557] dark:text-[#E7CAD7]',
    glow: 'rgba(217, 184, 199, 0.45)',
  },
  sage: {
    label: 'Sage Green',
    hex: '#B8C9B2',
    deepHex: '#8FA588',
    surfaceLight: '#E7EFE4',
    surfaceDark: '#2A3429',
    gradient: 'linear-gradient(145deg, #D1DEC9 0%, #B8C9B2 58%, #9EB596 100%)',
    softBg: 'bg-[#B8C9B2]/28 dark:bg-[#B8C9B2]/15',
    border: 'border-[#B8C9B2]/65 dark:border-[#B8C9B2]/30',
    text: 'text-[#44573F] dark:text-[#CBE0C5]',
    glow: 'rgba(184, 201, 178, 0.45)',
  },
  apricot: {
    label: 'Soft Apricot',
    hex: '#E8C49A',
    deepHex: '#C79B6B',
    surfaceLight: '#F8EBDC',
    surfaceDark: '#3B3023',
    gradient: 'linear-gradient(145deg, #F3D9BA 0%, #E8C49A 58%, #DAB07E 100%)',
    softBg: 'bg-[#E8C49A]/28 dark:bg-[#E8C49A]/15',
    border: 'border-[#E8C49A]/65 dark:border-[#E8C49A]/30',
    text: 'text-[#6B4E2D] dark:text-[#F0D2AE]',
    glow: 'rgba(232, 196, 154, 0.45)',
  },
  lavender: {
    label: 'Lavender',
    hex: '#C8B7E2',
    deepHex: '#9C87BF',
    surfaceLight: '#ECE6F7',
    surfaceDark: '#302A3C',
    gradient: 'linear-gradient(145deg, #DDD1F0 0%, #C8B7E2 58%, #B29DD3 100%)',
    softBg: 'bg-[#C8B7E2]/28 dark:bg-[#C8B7E2]/15',
    border: 'border-[#C8B7E2]/65 dark:border-[#C8B7E2]/30',
    text: 'text-[#4E3E69] dark:text-[#DCD0F2]',
    glow: 'rgba(200, 183, 226, 0.45)',
  },
  rose: {
    label: 'Muted Rose',
    hex: '#D9A7A0',
    deepHex: '#B67B73',
    surfaceLight: '#F5E3E0',
    surfaceDark: '#3C2A28',
    gradient: 'linear-gradient(145deg, #EBC5C0 0%, #D9A7A0 58%, #C98E86 100%)',
    softBg: 'bg-[#D9A7A0]/28 dark:bg-[#D9A7A0]/15',
    border: 'border-[#D9A7A0]/65 dark:border-[#D9A7A0]/30',
    text: 'text-[#6E3E39] dark:text-[#E9BEB8]',
    glow: 'rgba(217, 167, 160, 0.45)',
  },
}

export const PRIORITY_META: Record<
  Priority,
  { label: string; tone: PastelTone; weight: number }
> = {
  low: { label: 'Low', tone: 'sage', weight: 1 },
  medium: { label: 'Medium', tone: 'apricot', weight: 2 },
  high: { label: 'High', tone: 'lavender', weight: 3 },
  urgent: { label: 'Urgent', tone: 'rose', weight: 4 },
}

export const STATUS_META: Record<
  AssignmentStatus,
  { label: string; tone: PastelTone }
> = {
  not_started: { label: 'Not Started', tone: 'apricot' },
  in_progress: { label: 'In Progress', tone: 'lavender' },
  completed: { label: 'Completed', tone: 'sage' },
}

export const PASTEL_TONE_LIST: PastelTone[] = ['mauve', 'sage', 'apricot', 'lavender', 'rose']
