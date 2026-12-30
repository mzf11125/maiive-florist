import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { languageCookie } from './langCookie'

type Condition = { type: string; key?: string; value?: string }
type Rule = {
  source: string
  destination: string
  permanent?: boolean
  statusCode?: number
  has?: Condition[]
  missing?: Condition[]
}
type Request = {
  path: string
  query?: string
  headers?: Record<string, string>
  cookies?: Record<string, string>
}

// Evaluates the vercel.json redirect conditions the way Vercel's has and missing rules do.
function matches(condition: Condition, req: Request): boolean {
  let actual: string | undefined
  if (condition.type === 'header') actual = req.headers?.[condition.key!.toLowerCase()]
  else if (condition.type === 'cookie') actual = req.cookies?.[condition.key!]
  else if (condition.type === 'query') actual = new URLSearchParams(req.query ?? '').get(condition.key!) ?? undefined
  else return false
  if (!actual) return false
  return condition.value === undefined || new RegExp(`^${condition.value}$`).test(actual)
}

function redirect(rule: Rule, req: Request): string | null {
  if (!new RegExp(`^${rule.source}$`).test(req.path)) return null
  if (!(rule.has ?? []).every((c) => matches(c, req))) return null
  if ((rule.missing ?? []).some((c) => matches(c, req))) return null
  // Vercel passes the incoming query string through to the destination.
  return rule.destination + (req.query ?? '')
}

const config = JSON.parse(readFileSync(resolve('vercel.json'), 'utf8'))
const rules: Rule[] = config.redirects
const country = (value?: string): Record<string, string> => (value ? { 'x-vercel-ip-country': value } : {})
const go = (req: Request) => rules.map((rule) => redirect(rule, req)).find((to) => to !== null) ?? null

describe('language by country', () => {
  it('sets the cookie text for one year, SameSite=Lax and Secure on https', () => {
    expect(languageCookie('en', true)).toBe('lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure')
    expect(languageCookie('id', true)).toBe('lang=id; Path=/; Max-Age=31536000; SameSite=Lax; Secure')
    expect(languageCookie('en', false)).toBe('lang=en; Path=/; Max-Age=31536000; SameSite=Lax')
    expect(languageCookie('id', false)).toBe('lang=id; Path=/; Max-Age=31536000; SameSite=Lax')
  })

  it('has one temporary rule from exactly / to /id/', () => {
    expect(config.framework).toBe('vite')
    expect(config.trailingSlash).toBe(true)
    expect(rules).toHaveLength(1)
    expect(rules[0].source).toBe('/')
    expect(rules[0].destination).toBe('/id/')
    expect(rules[0].permanent).toBe(false)
  })

  it('redirects Indonesia visitors with a 307 and keeps the query string', () => {
    const req = { path: '/', headers: country('ID') }
    expect(rules[0].statusCode ?? (rules[0].permanent ? 308 : 307)).toBe(307)
    expect(go(req)).toBe('/id/')
    expect(go({ ...req, query: '?cat=uang&sort=price' })).toBe('/id/?cat=uang&sort=price')
    expect(go({ ...req, cookies: { other: '1' }, query: '?cat=wisuda' })).toBe('/id/?cat=wisuda')
  })

  it('leaves other countries and requests without a country on English /', () => {
    expect(go({ path: '/', headers: country('US') })).toBeNull()
    expect(go({ path: '/', headers: country('SG'), query: '?cat=uang' })).toBeNull()
    expect(go({ path: '/' })).toBeNull()
  })

  it('respects the cookie lang=en over the country', () => {
    expect(go({ path: '/', headers: country('ID'), cookies: { lang: 'en' } })).toBeNull()
    expect(go({ path: '/', headers: country('ID'), cookies: { lang: 'en', other: '1' }, query: '?sort=price' })).toBeNull()
  })

  it('still redirects when the cookie lang is id', () => {
    expect(go({ path: '/', headers: country('ID'), cookies: { lang: 'id' } })).toBe('/id/')
    expect(go({ path: '/', headers: country('ID'), cookies: { lang: 'other' } })).toBe('/id/')
  })

  it('never redirects /id/', () => {
    expect(go({ path: '/id/', headers: country('ID') })).toBeNull()
    expect(go({ path: '/id/', headers: country('ID'), cookies: { lang: 'id' }, query: '?cat=uang' })).toBeNull()
  })
})
