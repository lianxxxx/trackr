# Trackr design

The Trackr people already know: flat white cards with a thin line, one blue, lots of room. v2 adds features, not a new look. The styles are in `src/app/globals.css` and `src/components/home/money.module.css`.

## Rules

1. **Flat and quiet.** A card is white with a thin border. No thick edges, no pressed-in shadows, no gradients. Only things that float (popups, the quick add bar on a laptop, messages) have a shadow.
2. **One solid blue card per page**, for the number that matters most: the total balance, or what people owe you.
3. **One blue and slate.** Blue is for that card, main buttons, links, icons and income. Red is only for running out of money, money owed, errors and deleting. Income and spending are never green and red.
4. **Icons sit in a light blue tile** (`IconTile`).
5. **Color never works alone.** A warning always has words.
6. **Text is easy to read.** White on blue-500 is a little too light, so the solid blue is one touch deeper. `e2e/look.spec.ts` measures every page in light and dark.

## Colors

| Role | Light | Dark |
| --- | --- | --- |
| Page | slate-50 | slate-950 |
| Card and input | white | slate-900 |
| Lines | slate-200 | slate-800 |
| Icon tile, current page | blue-50 | blue-500 at 12% |
| Text | slate-900 | slate-50 |
| Quiet text | `#5c6b80` | slate-400 |
| Solid blue | `#1a6ef5` | same |
| Blue text | blue-600 | blue-400 |

## Type

- **DM Serif Display:** page titles and card titles.
- **DM Sans:** everything else, amounts too. Amounts line up with tabular numbers.

## Shapes

- Cards 1rem round. Buttons are full pills. Inputs, icon tiles and sidebar items 0.75rem.
- The bars for the days use the leaf shape of the logo.

## Layout

- Phone first, at 390px. Quick add and the icon bar stay at the bottom, in reach of a thumb. Settings is at the top.
- From 768px: sidebar on the left, quick add floats at the bottom.
- From 1024px: home has three cards in a row, then two columns. The order is the one people know: total balance, income, expenses, then what is safe to spend, the charts, and the latest entries.
- Breakpoints in the app frame are in `em`, so big text falls back to the phone layout.

## Words

English is in `src/lib/copy/en.ts`, Filipino in `src/lib/copy/fil.ts`. Short, plain English. Filipino is Taglish the way people say it: "Pwede pa ngayon", "Kaya ba?", with words like bills, income and account left alone. The landing page, the privacy page and the AI report have English only. Quick add still understands Taglish, like `50 jeep kahapon`. No jokes on errors, on delete, or when money is out.

## In popups

The quiet button is on the left, the main or delete button is on the right.
