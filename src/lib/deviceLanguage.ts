export type DeviceSignals = {
  path: string
  langCookie: string | null
  languages: readonly string[]
  timeZone: string | null
  search?: string
  hash?: string
}

export function readLangCookie(cookieText: string): string | null {
  const parts = cookieText.split(';')
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim()
    if (part.slice(0, 5) === 'lang=') {
      return part.slice(5).trim().toLowerCase() || null
    }
  }
  return null
}

// Self-contained so its compiled source can be embedded verbatim in the head script.
export function deviceLanguageTarget(signals: DeviceSignals): string | null {
  const suffix = (signals.search ?? '') + (signals.hash ?? '')
  // Only the English root, never /id/, so the redirect cannot loop.
  if (signals.path !== '/') return null
  const cookie = signals.langCookie
  if (cookie !== null && cookie !== '') {
    return cookie === 'id' ? '/id/' + suffix : null
  }
  const zones = [
    'Asia/Jakarta',
    'Asia/Pontianak',
    'Asia/Makassar',
    'Asia/Ujung_Pandang',
    'Asia/Jayapura',
  ]
  const isIndonesian = (tag: string) => {
    const lower = tag.toLowerCase()
    return lower === 'id' || lower.indexOf('id-') === 0 || lower === 'in' || lower.indexOf('in-') === 0
  }
  let deviceIsIndonesian = false
  for (let i = 0; i < signals.languages.length; i++) {
    if (isIndonesian(signals.languages[i])) {
      deviceIsIndonesian = true
      break
    }
  }
  if (!deviceIsIndonesian && signals.timeZone && zones.indexOf(signals.timeZone) >= 0) {
    deviceIsIndonesian = true
  }
  return deviceIsIndonesian ? '/id/' + suffix : null
}

// Built from the exact same compiled functions that the unit tests call.
export function inlineDeviceRedirect(): string {
  return `<script>try{(function(){var s={path:location.pathname,langCookie:(${readLangCookie.toString()})(document.cookie),languages:navigator.languages||[],timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||null,search:location.search,hash:location.hash};var to=(${deviceLanguageTarget.toString()})(s);if(to)location.replace(to)})()}catch(e){}</script>`
}
