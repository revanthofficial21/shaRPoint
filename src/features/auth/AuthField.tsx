import type { InputHTMLAttributes, ReactNode } from 'react'
import { forwardRef } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/**
 * The reference's field style: a bordered box holding a small label above the
 * input, with a leading icon and an optional trailing control.
 *
 * The label is a real `<label for>`, not a placeholder — the hint underneath is
 * the placeholder, so the field keeps its name once someone starts typing.
 *
 * `forwardRef` is load-bearing, not tidiness. React strips `ref` from the props
 * of a plain function component, so `{...register('email')}` lost its ref, the
 * input was never registered with react-hook-form, and every field submitted as
 * `undefined` — the form showed "Required" over a filled box and would not sign
 * anyone in.
 */
export const AuthField = forwardRef<
  HTMLInputElement,
  {
    id: string
    label: string
    hint?: string
    icon: LucideIcon
    trailing?: ReactNode
  } & InputHTMLAttributes<HTMLInputElement>
>(function AuthField({ id, label, hint, icon: Icon, trailing, ...input }, ref) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 transition-colors focus-within:border-sky-400/60 focus-within:ring-1 focus-within:ring-sky-400/30">
      <Icon className="h-[18px] w-[18px] shrink-0 text-slate-200" aria-hidden="true" />

      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-[12.5px] font-semibold leading-tight text-white">
          {label}
        </label>
        <input
          ref={ref}
          id={id}
          className="mt-0.5 w-full border-0 bg-transparent p-0 text-[13.5px] text-white placeholder:text-slate-400 focus:outline-none focus:ring-0"
          placeholder={hint}
          {...input}
        />
      </div>

      {trailing}
    </div>
  )
})

/** Eye toggle used by both password fields. */
export function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  const Icon = shown ? EyeOff : Eye
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Hide password' : 'Show password'}
      className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:text-white"
    >
      <Icon className="h-4 w-4" />
    </button>
  )
}
