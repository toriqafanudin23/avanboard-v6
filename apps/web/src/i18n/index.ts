import { en } from './en';
import { id, type Messages } from './id';

export type Lang = 'id' | 'en';
export type { Messages };

const catalog: Record<Lang, Messages> = { id, en };

export function getMessages(lang: Lang): Messages {
  return catalog[lang];
}
