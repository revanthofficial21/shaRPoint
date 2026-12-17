import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { Mail } from 'lucide-react'
import { AuthField } from '@/features/auth/AuthField'

/**
 * The bug this guards: `AuthField` was a plain function component, so React
 * stripped `ref` from its props, `{...register('email')}` lost that ref, and the
 * input was never registered with react-hook-form. Every field submitted as
 * `undefined` — the form said "Required" over a filled box and nobody could sign
 * in. Forwarding the ref is what makes this pass.
 */
describe('AuthField + react-hook-form', () => {
  it('delivers what the user types to the submit handler', async () => {
    const onSubmit = vi.fn()
    function Form() {
      const { register, handleSubmit } = useForm<{ email: string }>()
      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <AuthField id="email" label="Email" icon={Mail} {...register('email')} />
          <button type="submit">Go</button>
        </form>
      )
    }
    render(<Form />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Go' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0]).toEqual({ email: 'a@b.com' })
  })
})
