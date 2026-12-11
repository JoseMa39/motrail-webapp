import type { ComponentProps } from 'react'
import { Slot } from 'radix-ui'
import { cva } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

const buttonVariants = cva(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold text-sm',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:opacity-90',
        outline: 'border border-border bg-card hover:bg-background',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
)

export function Button({
  asChild = false,
  variant,
  className,
  ...props
}: ComponentProps<'button'> & {
  asChild?: boolean
  variant?: 'primary' | 'outline'
}) {
  const Component = asChild ? Slot.Root : 'button'
  return (
    <Component
      className={twMerge(buttonVariants({ variant }), className)}
      {...props}
    />
  )
}

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={twMerge(
        'rounded-xl border border-border bg-card shadow-sm',
        className,
      )}
      {...props}
    />
  )
}

export function Badge({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-semibold',
          className,
        ),
      )}
      {...props}
    />
  )
}
