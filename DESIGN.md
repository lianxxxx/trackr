# Trackr design

The Trackr people already know, made of solid pieces instead of flat ones. Lian picked this on December 30, 2026. The working example is `/demo`; the styles are in `src/components/home/money.module.css`.

## Rules

1. **The number is the hero.** One big number per screen. No row of matching stat cards, no icon in a tinted square on every row, no chart that does not answer a question.
2. **Solid, not flat.** Light comes from above, everywhere.
   - Raised (cards, buttons, bubbles): a lit top edge, a thick bottom edge in a darker shade, a soft shadow below.
   - Pressed in (inputs, the day track, the current page in the sidebar, totals): a dark inner shadow at the top.
   - Buttons go down when pressed.
   - No blurry gradients, no glass, no glow.
3. **One blue and slate.** Blue is for the hero, main buttons, links and income. Red is only for running out of money, errors and deleting. Income and spending are never green and red.
4. **Color never works alone.** A warning always has words.
5. **Light and dark are equal.** In dark mode the bottom edge is lighter than the page, or the depth disappears.

## Colors

| Role | Light | Dark |
| --- | --- | --- |
| Page | `#e9eef5` | `#0b1220` |
| Card | `#ffffff` | `#1b2740` |
| Card edge | `#c9d4e3` | `#34435f` |
| Pressed in | `#dde5ef` | `#0a101d` |
| Text | `#0f172a` | `#f1f5f9` |
| Quiet text | `#526077` | `#a3b1c6` |
| Blue, and its edge | `#155dfc`, `#0f3fae` | same |
| Blue text | `#155dfc` | `#8db8ff` |
| Red, and its edge | `#d7263d`, `#971427` | same |

White text on the old blue-500 was too light to read easily, so the blue is one step deeper.

## Type

- **DM Serif Display:** the big number, page titles, card titles.
- **DM Sans:** everything else. Amounts line up with tabular numbers.
- DM Serif has no peso sign, so the big number draws one on its P. Small amounts use the sign from the phone's own font.

## Shapes

- Cards 1.5rem round. Buttons and inputs are full pills. Items in the sidebar 0.9rem.
- The bars for the days use the leaf shape of the logo.
- The tilted bubble from the landing page points at the day that matters.

## Layout

- Phone first, at 390px. Quick add and the icon bar stay at the bottom, in reach of a thumb.
- From 768px: sidebar on the left, quick add floats at the bottom.
- From 1152px: the number and the days on the left, the math and the latest entries on the right.
- Breakpoints are in `em`, so big text falls back to the phone layout.

## Words

Everything on screen is in `src/lib/copy.ts`. Short, warm, Taglish where it is clearer. No jokes on errors, on delete, or when money is out.

## In popups

The quiet button is on the left, the main or delete button is on the right.
