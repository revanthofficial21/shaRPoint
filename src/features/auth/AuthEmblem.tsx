import type { LucideIcon } from 'lucide-react'

/**
 * The gradient emblem that heads every auth card.
 *
 * Shared so sign-up, sign-in, forgot and reset all open the same way — one of
 * them having it while the rest did not was the inconsistency.
 */
export function AuthEmblem({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="grid h-[68px] w-[68px] place-items-center rounded-full bg-gradient-to-br from-[#2f7bff] via-[#5b6bff] to-[#9b4dfa] text-white shadow-[0_0_0_6px_rgba(90,150,255,.10),0_0_38px_rgba(90,150,255,.55)]">
      <Icon className="h-7 w-7" aria-hidden="true" />
    </span>
  )
}
