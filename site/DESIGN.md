# Design

How the Overreact site looks and moves, and why. Read this before changing either.

## The idea

Overreact is about calm, plain code, so the page is calm and plain, except for the name. Point at a letter of the wordmark and it overreacts: it grows, turns hot, and a pen-hatched shadow pops out behind it, while its neighbours lean out of the way. Move on, and it calms down. Everything else on the page holds still.

That gives every visual choice a test: **does it show calm, or does it show an overreaction?** If it shows neither, it is decoration and it goes.

## Two inks

The page is printed in two inks, like a two-colour risograph.

| Token   | Light     | Dark      | Used for                               |
| ------- | --------- | --------- | -------------------------------------- |
| `paper` | `#ffffff` | `#0d1a75` | The page                               |
| `ink`   | `#1c2fc2` | `#f1f3ff` | Everything calm: text, rules, controls |
| `muted` | `#5562c9` | `#b4bcf2` | Secondary text                         |
| `well`  | `#eef0fb` | `#17288f` | The ground behind code                 |
| `hot`   | `#f03a12` | `#ff5a2e` | An overreaction, and nothing else      |

- **Blue is the ink, not an accent.** All text is blue, so links are marked by their underline, never by colour.
- **Hot means overreaction.** It appears on the wordmark's letters while they are pointed at, and as the squiggle an editor draws under a problem, under the lines the code example removes. Using hot for anything else (a button, a badge, a focus ring) breaks its meaning.
- **Dark mode swaps the inks.** Paper becomes the blue and text becomes the pale. It does not go black.

The values live in `src/styles.css`. `scripts/tokens.test.ts` checks every text pair at 4.5:1 and hot at 3:1, in both schemes.

## Type

- **Anybody** (variable width and weight), for the wordmark, the section headings and the guidelines title. The wordmark is set narrow and black; headings at normal width.
- **The system sans** for everything else, and the system monospace for code and for names you would type.
- One scale, ratio 1.333, defined in the theme. Lines stay under about 70 characters.
- Monospace is for real code and real identifiers (commands, skill names, file paths). It is not a style for labels.

The build cuts the font down to the characters the page sets in it (`displayText` in `src/render.tsx`), so a new heading needs no manual step.

## Layout

- The wordmark is centred at the top, with the tagline and introduction centred under it: a masthead.
- Below it, every section is the same frame: its heading hangs in a narrow left column, its content fills the right, left-aligned. On small screens the two stack.
- Lists are lists: a term on the left, what it means on the right, a faint rule between rows. No cards.
- The only boxed shape is the well behind code. One container for one kind of content.

## Motion

Three things move. Each has a reason and a cost of zero when it is off. Nothing moves on load.

1. **The overreaction**, under the pointer. The letter being pointed at grows and turns hot, a hatched shadow pops out behind it, and the letters on either side lean away and grow a little, so moving along the word sends a wave through it. The letter stays grown for as long as the pointer stays, and eases back when it leaves. It is all CSS transitions: `transform`, `opacity` and colour, on letters whose boxes never change, so nothing around them shifts and no script runs. A keyboard can't point at one letter, so focusing the wordmark turns the whole word hot and shows every shadow.
2. **The parallax**, lightly. The wordmark moves a little slower than the page, so the content seems to rise past it. It is one `transform` driven by the scroll position (`animation-timeline: scroll()`), which runs on the compositor: no script, no scroll listener, no layout work.
3. **The headings hold.** On wide screens a section's heading stays in place while its content scrolls past (`position: sticky`), so you always know which section you are in.

Rules for any motion added later:

- It runs under `prefers-reduced-motion: no-preference` and nowhere else. With reduced motion, a hovered letter still turns hot and shows its shadow, at once and without growing.
- Motion changes `transform` or `opacity` only. Scroll-linked motion comes from CSS scroll-driven animations inside `@supports`, with no scroll listeners. Browsers without support get a still page.
- No entrance animations, on load or on scroll, and no hover effects on things that are not answering an action.
- If it does not show calm or an overreaction, it does not ship.

## Defaults this page avoids

Each of these is common enough to make a page look like every other page. None is banned for being common; each is left out because it says nothing here.

| Left out                                                   | Instead                                                                     |
| ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| Purple or indigo gradients, glows, soft shadows            | Two flat inks                                                               |
| Cream paper with a serif and a terracotta accent           | White paper, blue ink                                                       |
| Near-black with one neon accent                            | Dark mode is the blue                                                       |
| A grid of rounded cards with icons                         | Term and description lists                                                  |
| Small all-caps labels above headings                       | The heading alone, in the side column                                       |
| Numbered markers (01, 02, 03) on things that are not steps | Numbers only where the content is numbered: the guidelines' sections        |
| Sections fading or sliding in as you scroll                | A still page                                                                |
| Syntax-highlighted code in a fake editor window            | Code in ink on the well; the squiggle marks what matters                    |
| A stats row ("9+ years", "8 skills")                       | The same facts in sentences                                                 |
| Arrows after link text, dots between labels                | Plain underlined links                                                      |
| Feature adjectives                                         | A command you can copy, a rule shown before and after, the skills' own text |

## Icons and social card

The icon is the wordmark's O, drawn at the font's widest, in hot on the dark-mode blue. `public/favicon.svg` is the source. `favicon.ico` (16, 32 and 48 pixels) and `apple-touch-icon.png` are exports of it, and `og.png` is the 1200 by 630 card that link previews show.

## Before changing the design

- Does the change show calm or an overreaction?
- Is hot still used only for an overreaction?
- Does every text pair still pass the contrast test?
- Does the page still work with JavaScript off, and hold still with reduced motion on?
- Is the build still inside the size budget (`npm run size`)?
