# UI style and font picker

Dev-only flags for comparing UI directions in the running game. All three styles are **placeholders**: they're here to help you choose a direction, not final art.

**To start:** in the VS Code terminal (Ctrl+`), run `npm run dev`. Then open the links below. Cmd+click a link to open it.
On a phone on the same Wi-Fi, use the "Network" address that `npm run dev` prints instead of `localhost`.

## Styles (each comes with a suggested font)

| # | Style | What it looks like | Suggested font | Link |
|---|-------|--------------------|----------------|------|
| 0 | Current look | What's in the game now | System font | http://localhost:5173/ |
| 1 | Hand-inked paper | Drawn with a pen: wobbly corners, a doubled line, a soft shadow; buttons gently "boil" between drawings | A: Shantell Sans | http://localhost:5173/?ui=1 |
| 2 | Risograph print | Flat, square, two-colour print: ink slightly out of register, solid offset block, fine paper grain, titles set flush left | B: Bricolage Grotesque | http://localhost:5173/?ui=2 |
| 3 | Die-cut sticker | Every control is a sticker: white die-cut edge, soft shadow, small tilt; dog chips are luggage tags | D: Mali | http://localhost:5173/?ui=3 |

## Side by side: Nunito vs Rubik (on the sticker look)

| Key | Font | Feel | Link |
|-----|------|------|------|
| g | Nunito | Rounded stroke ends, soft and calm, very readable | http://localhost:5173/?ui=3&font=g |
| m | Rubik | Modern and clean, slightly squarer letters with softened corners | http://localhost:5173/?ui=3&font=m |

Tip: open both in two browser tabs and flip between them on the same screen.

## Fonts on the die-cut sticker look (style 3, your pick)

Round 2 (e to l) is rounder, bubblier and softer, to go with "soft but happy" and your squishy title. Round 1 (a to d) is here too, so you can compare.

| Key | Font | Why it's on the list | Link |
|-----|------|----------------------|------|
| e | Fredoka | Round, bubbly, very soft; fits the squishy title well | http://localhost:5173/?ui=3&font=e |
| f | Baloo 2 | Chunky and round, with a bit of bounce | http://localhost:5173/?ui=3&font=f |
| g | Nunito | Calm rounded sans; the quietest and easiest to read | http://localhost:5173/?ui=3&font=g |
| h | Sniglet | Fat, bubbly, cartoon-sticker feel | http://localhost:5173/?ui=3&font=h |
| i | Grandstander | Bouncy and playful, like a kids' book | http://localhost:5173/?ui=3&font=i |
| j | Chewy | Loud cartoon; one weight only | http://localhost:5173/?ui=3&font=j |
| k | Lilita One | Bold, punchy poster lettering; one weight only | http://localhost:5173/?ui=3&font=k |
| l | Gluten | Gooey and soft-edged, like it's been squished | http://localhost:5173/?ui=3&font=l |
| a | Shantell Sans (round 1) | Hand-written marker | http://localhost:5173/?ui=3&font=a |
| b | Bricolage Grotesque (round 1) | Chunky, modern, quirky | http://localhost:5173/?ui=3&font=b |
| c | Young Serif (round 1) | Warm storybook serif | http://localhost:5173/?ui=3&font=c |
| d | Mali (round 1) | Rounded handwriting; style 3's default | http://localhost:5173/?ui=3&font=d |
| system | Current font | What the game uses now | http://localhost:5173/?ui=3&font=system |

All are free fonts (SIL OFL, except Chewy, which is Apache 2.0), hosted with the game. On your phone, use `http://192.168.50.22:5173/` in place of `http://localhost:5173/`.

If none of these is right, tell me what feels off, such as too childish, too plain or too thin. I'll then find another round in that direction.

## What to look at on each one

- Start screen: the title and the dog chips
- A sprint: the HUD (score and timer) while you boop
- Results screen

Tell me your pick, or which parts you like from each, such as "style 3 buttons with font c". Also say if you'd rather replace any piece with your own hand-made art.

These flags only work in dev. The live game never shows them and never loads these fonts.
