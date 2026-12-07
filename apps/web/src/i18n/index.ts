import { en } from './en';
import { id, type Messages } from './id';

export type Lang = 'id' | 'en';
export type { Messages };

const catalog: Record<Lang, Messages> = { id, en };

export function getMessages(lang: Lang): Messages {
  return catalog[lang];
}

/** Bahasa dari peramban: en jika pengguna memakai Inggris, selain itu id (bahasa utama). */
export function detectLang(): Lang {
  if (typeof navigator === 'undefined') return 'id';
  return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'id';
}
