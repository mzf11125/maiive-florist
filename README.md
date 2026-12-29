# Maiivé Florist

A single page site for picking a bouquet and sending a filled order to WhatsApp.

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
3. Add a clear Indonesian display name for `<id>` in `src/data/display.ts`.
4. Rebuild the OG image if you want it to show the new bouquet: `./scripts/make-og.sh`.

## Change a price

Edit `price` for that item in `src/data/catalogue.json`. Prices are whole rupiah and are formatted automatically as `Rp280.000`.

All visible text lives in `src/content.ts`. The WhatsApp number is in `src/lib/order.ts`.
