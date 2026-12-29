# Maiivé Florist

A one page site for picking a bouquet and sending a filled order to WhatsApp. English is at `/`, Indonesian at `/id/`. The build writes the page content into both HTML files.

## Run

```bash
pnpm install
pnpm dev
```

## Build and check

```bash
pnpm build
pnpm preview
pnpm test
pnpm lint
```

## Add a bouquet

1. Put a square WebP photo (440 px is best) in `public/buket/<id>.webp`.
2. Add an entry with `id`, `name` (her catalogue name), `price`, `note`, and `cat` to `src/data/catalogue.json`. `cat` can contain `wisuda`, `ulang-tahun`, `engagement`, `uang`, `boneka`, `hadiah`. Do not add `HIDDEN` items.
3. Add a display name for `<id>` in `src/i18n/id.ts` and `src/i18n/en.ts` (and in `src/data/display.ts`, which is the name sent in the order). Add notes in both languages if the bouquet has one.
4. Rebuild the share images if they should show the new bouquet: edit `scripts/og.html`, then `pnpm og` (needs Chrome and ImageMagick).

## Change a price

Edit `price` for that item in `src/data/catalogue.json`. Prices are whole rupiah and are formatted automatically.

Page text lives in `src/i18n/`. The WhatsApp message labels and number are in `src/lib/order.ts`. Page titles and structured data are built in `src/seo.ts`.

The dollar estimate on the English page uses one rate in `src/lib/usd.ts`.
