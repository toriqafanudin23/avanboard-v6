import type { ComponentProps } from 'react';
import { cn } from './cn';

/** Kolom isian satu baris: tinggi = ukuran kontrol, fokus terlihat. */
export function TextInput({ className, ...rest }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-btn w-full rounded-btn border border-grid bg-paper px-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 coarse:h-14',
        className,
      )}
      {...rest}
    />
  );
}
