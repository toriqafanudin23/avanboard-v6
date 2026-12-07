import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from './cn';

// Pola komponen v6: varian lewat cva, hanya kelas utilitas dan token.
export const buttonStyles = cva(
  'inline-flex h-btn items-center justify-center gap-2 rounded-btn px-4 font-medium transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 coarse:h-14 motion-reduce:transition-none',
  {
    variants: {
      tone: {
        primary: 'bg-accent text-accent-fg hover:bg-accent/90',
        ghost: 'bg-transparent text-ink hover:bg-ink/10',
        danger: 'bg-danger text-accent-fg hover:bg-danger/90',
      },
    },
    defaultVariants: { tone: 'primary' },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonStyles> {}

export function Button({ className, tone, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={cn(buttonStyles({ tone }), className)} {...rest} />;
}
