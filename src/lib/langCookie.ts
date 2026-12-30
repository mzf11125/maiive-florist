import type { Language } from '../i18n/designer'

// One year, site wide, sent on top level navigations and safe on https.
export function languageCookie(lang: Language, secure: boolean): string {
  return `lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${secure ? '; Secure' : ''}`
}
