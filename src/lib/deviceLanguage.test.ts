import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { deviceLanguageTarget, inlineDeviceRedirect, readLangCookie } from './deviceLanguage'

const signals = (over: Partial<Parameters<typeof deviceLanguageTarget>[0]> = {}) => ({
  path: '/',
  langCookie: null,
  languages: ['en-US', 'en'],
  timeZone: 'America/New_York',
  ...over,
})

describe('device language cookie reader', () => {
  it('reads only the lang cookie, case insensitively', () => {
    expect(readLangCookie('lang=id')).toBe('id')
    expect(readLangCookie('other=1; lang=EN; last=2')).toBe('en')
    expect(readLangCookie('lang=ID; lang=en')).toBe('id')
    expect(readLangCookie('other=1')).toBeNull()
    expect(readLangCookie('lang=')).toBeNull()
    expect(readLangCookie('')).toBeNull()
  })
})

describe('device language rule', () => {
  it('redirects device language pidgin, id or in variants', () => {
    for (const lang of ['id', 'id-ID', 'id-ID-u-co-id', 'in', 'in-ID']) {
      expect(deviceLanguageTarget(signals({ languages: [lang, 'en-US'] }))).toBe('/id/')
    }
    expect(deviceLanguageTarget(signals({ languages: ['en-US', 'id-ID'] }))).toBe('/id/')
  })

  it('redirects the five Indonesian time zones', () => {
    for (const timeZone of [
      'Asia/Jakarta',
      'Asia/Pontianak',
      'Asia/Makassar',
      'Asia/Ujung_Pandang',
      'Asia/Jayapura',
    ]) {
      expect(deviceLanguageTarget(signals({ timeZone }))).toBe('/id/')
    }
  })

  it('leaves English devices, Singapore and search robots on English', () => {
    expect(deviceLanguageTarget(signals())).toBeNull()
    expect(deviceLanguageTarget(signals({ timeZone: 'Asia/Singapore' }))).toBeNull()
    expect(deviceLanguageTarget(signals({ languages: ['en-GB', 'en'], timeZone: 'Europe/London' }))).toBeNull()
    expect(deviceLanguageTarget(signals({ languages: [], timeZone: null }))).toBeNull()
  })

  it('never overrides an explicit cookie, and sends lang=id to Indonesian', () => {
    expect(deviceLanguageTarget(signals({ langCookie: 'en', languages: ['id-ID'], timeZone: 'Asia/Jakarta' }))).toBeNull()
    expect(deviceLanguageTarget(signals({ langCookie: 'other', languages: ['id-ID'], timeZone: 'Asia/Jakarta' }))).toBeNull()
    expect(deviceLanguageTarget(signals({ langCookie: 'id' }))).toBe('/id/')
  })

  it('keeps the query string and hash', () => {
    expect(deviceLanguageTarget(signals({ timeZone: 'Asia/Jakarta', search: '?cat=uang&sort=price', hash: '#buket' })))
      .toBe('/id/?cat=uang&sort=price#buket')
    expect(deviceLanguageTarget(signals({ langCookie: 'id', search: '?cat=wisuda', hash: '#top' })))
      .toBe('/id/?cat=wisuda#top')
  })

  it('never redirects /id/ or any other path, so there is no loop', () => {
    expect(deviceLanguageTarget(signals({ path: '/id/', languages: ['id-ID'], timeZone: 'Asia/Jakarta' }))).toBeNull()
    expect(deviceLanguageTarget(signals({ path: '/id/', langCookie: 'id' }))).toBeNull()
    expect(deviceLanguageTarget(signals({ path: '/about/', langCookie: 'id' }))).toBeNull()
  })
})

describe('inline head script', () => {
  it('is built from the same pure functions and fails safe to English', () => {
    const script = inlineDeviceRedirect()
    expect(script.startsWith('<script>')).toBe(true)
    expect(script.endsWith('</script>')).toBe(true)
    expect(script).toContain(readLangCookie.toString())
    expect(script).toContain(deviceLanguageTarget.toString())
    expect(script).toContain('try{')
    expect(script).toContain('}catch(e){}')
    expect(script).toContain('location.replace(to)')
    expect(script).not.toContain('document.cookie=')
    expect(script).not.toContain('localStorage')
    expect(script).not.toContain('fetch(')
  })

  it('sits before the styles and app in the English source and is absent on /id/', () => {
    const en = readFileSync(resolve('index.html'), 'utf8')
    expect(en).toContain('<!--device-redirect-->')
    expect(en.indexOf('<!--device-redirect-->')).toBeLessThan(en.indexOf('<!--head-->'))
    expect(en.indexOf('<!--device-redirect-->')).toBeLessThan(en.indexOf('/src/main-en.tsx'))
    expect(readFileSync(resolve('id/index.html'), 'utf8')).not.toContain('device-redirect')
  })
})
