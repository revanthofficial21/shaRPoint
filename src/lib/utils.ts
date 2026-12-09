import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function initials(name: string | null | undefined) {
  if (!name) return '?'
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/**
 * Parses a timestamp, returning null when it cannot be read.
 *
 * A guard on `!value` alone is not enough: `new Date('nonsense')` is a real Date
 * object holding NaN, so it sails past the falsy check and `toLocaleDateString`
 * then prints "Invalid Date" into the interface. Every helper below goes through
 * here so a malformed value degrades to the same placeholder as a missing one.
 */
function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value: string | Date | null | undefined) {
  const date = toDate(value)
  if (!date) return '—'
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(value: string | Date | null | undefined) {
  const date = toDate(value)
  if (!date) return '—'
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function relativeTime(value: string | Date | null | undefined) {
  const date = toDate(value)
  if (!date) return ''
  const diff = Date.now() - date.getTime()
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return formatDate(value)
}

/** Turns a Supabase/Postgres error into something safe to show a user. */
export function toUserMessage(error: unknown): string {
  if (!error) return 'Something went wrong.'
  const message = error instanceof Error ? error.message : String(error)
  if (/duplicate key|unique constraint/i.test(message)) return 'That already exists.'
  if (/row-level security|permission denied/i.test(message))
    return 'You do not have permission to do that.'
  if (/JWT|not authenticated/i.test(message))
    return 'Your session has expired. Please sign in again.'
  if (/network|fetch/i.test(message)) return 'Network problem — please try again.'
  return message
}
