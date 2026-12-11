import type { ComponentProps, ReactNode } from 'react'
import { twMerge } from 'tailwind-merge'

export const fieldStyle =
  'min-h-12 w-full min-w-0 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground'

export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={twMerge(fieldStyle, className)} {...props} />
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={twMerge(fieldStyle, className)} {...props} />
}
