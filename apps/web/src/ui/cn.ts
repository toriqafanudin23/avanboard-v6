import { twMerge } from 'tailwind-merge';

/** Gabung kelas Tailwind; kelas belakangan menang atas yang bertentangan. */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return twMerge(parts.filter(Boolean).join(' '));
}
