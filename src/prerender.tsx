import { renderToString } from 'react-dom/server'
import { App } from './App'
import { en } from './i18n/en'
import { id } from './i18n/id'
import { headTags } from './seo'

export const pages = [
  { file: 'index.html', t: en },
  { file: 'id/index.html', t: id },
].map(({ file, t }) => ({ file, head: headTags(t), body: renderToString(<App t={t} />) }))
