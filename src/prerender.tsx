import { renderToString } from 'react-dom/server'
import { App } from './App'
import { en } from './i18n/en'
import { id } from './i18n/id'
import { headTags } from './seo'
import { inlineDeviceRedirect } from './lib/deviceLanguage'

export const pages = [
  { file: 'index.html', t: en, deviceRedirect: inlineDeviceRedirect() },
  { file: 'id/index.html', t: id, deviceRedirect: null },
].map(({ file, t, deviceRedirect }) => ({ file, head: headTags(t), body: renderToString(<App t={t} />), deviceRedirect }))
