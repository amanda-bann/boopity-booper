# Build notes

A running record of decisions, findings and changes of direction while building Boopity Booper. It feeds the README and the portfolio case study, so each entry says **what** changed, **why**, and **what we learned**. Newest entries go at the bottom of each day; days in date order.

Screenshots go in `docs/notes-img/` and are named `YYYY-MM-DD-what.png` (for example `2026-12-04-palette-before.png`).

---

## Tue Dec 2, 2026: from idea to playable prototype

**Decisions**
- Named it **Boopity Booper**. Built as a real product, not a toy: specs and tasks in OpenSpec, tests from day one, a security review, and a 3 MB first-load budget.
- **Bring your own dog** is in the beta, and it runs entirely on the device: photos never leave the phone.
- Boop effects had to feel satisfying from the very first version (squish, tilt, hearts, a pitch that rises with a streak), plus a rare **sneeze**.
- Built-in dogs are my own: **Tek** (husky) and **Snorri** (beagle). I cut them out of the backgrounds in Photoshop, and I mark every nose position myself with a dev tool, so it feels hand-made rather than machine-guessed.
- A designer's first board of options was "not at all what I had in mind". Direction reset: a lush, natural look, with backgrounds that feel organic rather than patterned.

**Learned**
- Phones are the target. Early laptop testers missed a lot of boops; noted, but not yet acted on.
- Playtest tuning: the end-of-round speed came down from 0.9 to 0.7 because the last seconds felt frantic.

**State at end of day:** both dogs playable (6 photos each), 370 tests passing, first load about 1.06 MB of 3 MB. First local commit.

---

## Fri Dec 4, 2026: re-trims, a sneeze nobody saw, and a new look

### Re-trimmed photos, fewer re-marks than expected
I re-cropped all twelve cut-outs. After reprocessing, **only 5 came out different**; the other edits only trimmed transparent edges, so their nose marks still lined up. The nose-marking tool learned to open just a list of photos (`?nosemark=tek-2,tek-5,...`), so I re-marked 5 noses instead of 12.

### The sneeze nobody noticed
After more than 25 boops on two devices, I had never seen a sneeze. Two causes:
1. **Chance:** at 1 in 25, a whole round could pass without one.
2. **Design:** the "achoo!" was the same size as "boop!" and appeared *under the player's finger*, so it was covered.

**Fix:** the sneeze now happens about 1 in 10 boops and is the one effect allowed to break the 0.4-second effect budget. The dog freezes for 0.7 s and shakes, a big "achoo!" pops up mid-screen and wiggles, and the burst of hearts is bigger. Reduced-motion players still see the big word, without the shake.

**Learned:** a reward the player can't see is no reward. Put feedback where the eyes are, not where the finger is.

**Then too many (later on Dec 4).** At 1 in 10 it sneezed far too often in real play, sometimes before I'd booped 10 times. That's the problem with a dice roll on every boop: it's streaky. About two rounds in three got a sneeze within the first 10 boops, and back-to-back sneezes happened too. **Fix:** spacing instead of dice. Each sneeze comes a random 9 to 13 boops after the last, so about every 11, never early and never twice in a row.

### Why laptop play felt impossible
With a trackpad I could barely land one boop. The numbers explained it: most noses are 44 px targets (the size a finger tap needs), moving up to about 300 px a second. Tapping one with a finger is easy; *chasing* one with a cursor is very hard.

**Options considered:** a bigger target for mouse and trackpad, a slower dog on computers, or a bit of both.
**Chosen:** a bigger target, for mouse and trackpad only: twice the nose size, at least 88 px. Phones are unchanged, and so is the pace.
**Result:** "Play now on the laptop is great." A dev overlay (`?hitbox`) draws the real target, which also proved there was no click-position bug.

**Learned:** the same mechanic is a different game with a different input. Measure before tuning.

**Then too easy (later on Dec 4).** With the new look in, booping on the laptop was far too easy. The target came halfway back: 1.5 times the nose size, at least 66 px. Phones are still unchanged. **Playtested on the laptop: it feels right.** The spaced sneezes feel right too, about every 11 boops.

### No sound on iPhone
The likely cause is the iPhone's silent switch: web pages are silenced even in headphones, while YouTube is not. The game now asks Safari for a "playback" audio session (iOS 17+), so it behaves like a video app. *Still to confirm on a real host over HTTPS.*

### From lavender to Meadow Zing
The original lavender / gold / pink palette felt like "1980s–1990s internet", which is exactly what I don't want. The goal is modern, with a lo-fi feel. Three green-and-gold palettes were added with a live in-game switch (`?palette=4`), so I compared them in the real game rather than as swatches. I picked **Meadow**, asked for a brighter, bouncier green, and chose **Meadow Zing** from two brighter versions: "the most playfulness and happiness. I want the game to feel soft but happy."

The dotted background was replaced with a plain **soft green wash** (lighter glow up top, a brighter green toward the edges). Reaction: "much more eye-catching and pleasing to look at."

| | Background | Text | Buttons | Accent |
|---|---|---|---|---|
| Before | lavender `#E9E0FB` | plum `#3A2266` | gold `#F4C542` | pink `#FF7BB0` |
| After (Meadow Zing) | spring green `#DBF7BE` | forest `#1E3D17` | honey gold `#F5C443` | warm orange `#EF7340` |

**Learned:** choosing colours inside the running game beats choosing from a board. The rejected board on Dec 2 and the quick pick here came from the same person; the difference was context.

### Sounds: my own voice
Rather than stock effects, I'm recording my own sneeze (and maybe the boop). Raw recordings live in `raw-sounds/` (kept out of git, like the raw photos).

**Recorded (Dec 4): a boop, a sneeze and a huff**, all my own voice. `npm run sounds` trims the silence, so a boop sounds the instant the nose is hit, then adds tiny fades and sets each level. The sneeze is the loudest so it stands out, and the huff is the softest. They ship as small WAVs, because compressed formats add a delay at the start of every sound.

**Where the huff goes:** once, at "Time's up!", like a tired, happy dog. I considered it for missed taps, but misses happen a lot as the dogs speed up, so it would have been a lot of huffing, and it would feel like being told off. **No bark or "woo" for the beta:** players bring their own dogs, and a bark wouldn't match their dog. A husky "woo" for Tek is a maybe for later.

**Huff out, for now (Dec 4).** In play, my huff didn't read as a dog: it wasn't huffy enough. Rather than ship a sound that doesn't land, I took it out. The idea I like better is recording a real "hmph" from my dog. `npm run sounds` now only processes the sounds the game plays, so a raw recording can't ship by accident.

### Critical-friend review, and what I decided
I asked for honest pushback against the goals (beta to 3 testers on Thu Dec 10; a portfolio piece built like a real product). The main points raised:
- Nothing is deployed yet, and most real-device checks are still open.
- The beta needs stated goals, tester questions and a way for testers to report back.
- My art list (logo, watercolours, sounds, start-scene art) is all on the critical path.
- The plan docs had fallen behind the decisions.

**Decided:**
- **Art cut-off is Monday, Dec 7.** Whatever isn't ready for the title ships as placeholder; the green wash stays as the background for the beta.
- **We stay local until it's ready for the beta.** Nothing goes to GitHub until it's ready; then I push and deploy.
- Start these build notes.
- **Bring-your-own-dog is crop-only for the beta.** The "Remove background" step (an 18 MB download on the phone) is switched off: fewer moving parts and no big download on mobile data. The code stays, ready to switch back on after the beta.
- Drafted the beta plan: goals, tester questions and how testers report back (`docs/testing/beta-plan.md`).

- **Testers reply by text or email** (questions pasted into the message, a call offered). **The beta is iPhone and laptop only:** none of us has an Android phone to test on, so we won't promise it.

**Still open:** the final wording of the tester questions, and the deploy check once I push.

---

### De-Claudifying the interface
Even in Meadow Zing, something still didn't feel modern. The buttons were the giveaway: every one was the same rounded pill, with the same radius, size and outline, in a system font with thick white outlines on the text, all perfectly centred and geometric. That's the default look of apps built with an AI, and it's where the human part has to come in, or the game looks like everyone else's.

**Direction:** modern but lo-fi, soft but happy, hand-touched. **Plan:** a designer builds three distinct lo-fi UI styles and a shortlist of four fonts that I can flip between in the running game. I choose the direction now, and later I hand-make the final pieces (buttons, icons), the same way I'm making the title art and backgrounds.

**Picked (Dec 4): style 3, the die-cut sticker look.** None of the first four fonts felt right yet, so a second round of eight rounder, bubblier fonts (Fredoka, Baloo 2, Nunito, Sniglet, Grandstander, Chewy, Lilita One, Gluten) went in to try on the sticker look.

**Font picked (Dec 4): Nunito.** The bubbly round-2 fonts tipped into the 90s classroom look I want to avoid. The split I landed on: the bubbliness lives in my hand-made title, and everything else is clean but rounded. Nunito won a side-by-side against Rubik: it's modern and soft, with rounded stroke ends on plain letter shapes, and it stays readable at a glance mid-sprint.

**Shipped as the one look (Dec 4).** Die-cut stickers and Nunito are now what every player sees. The other two styles and the 12 fonts I didn't pick came out of the code rather than lingering as dead weight. The whole exploration is bookmarked at the git tag `ui-exploration-dec4`, so I can run it again to take screenshots for the case study. Nunito is self-hosted (about 32 KB for two weights) and loads before any text is drawn. If it ever fails, the game falls back to the system font within 3 seconds rather than hanging.

### First iPhone test of the new look (Dec 4, evening)
The sticker look, my sounds, the spaced sneezes and the phone difficulty all passed on my iPhone, and adding a dog worked. One tweak: the "saved on this device" message hung around too long, so confirmations now clear after 2.5 s. Errors still stay 5 s, since you need time to read what went wrong.

**Ideas for after the beta:** more than one photo per player dog, and editing a saved dog (name, photo, nose) instead of only removing it.

### Telling players how to start (Dec 4, evening)
Nothing on the start screen said "tap Tek to play"; I only knew because I built it. I considered a line at the top ("Boop the dog to start") and a nudge animation. I chose to let Tek say it: her bubble now alternates between **"Boop my nose to play!"** (always first, so a new player sees the instruction) and "Wanna play? Let's go!" each time she pops up. It teaches the one move in the game, adds nothing to the screen, and keeps her chatty.

**Going live:** GitHub Pages (already set up), on **Sunday Dec 6**, so I can show it in class on Monday. My art time is Sunday, so anything not ready by then ships as a placeholder.

### Music: a draft Mountain King (Dec 4, evening)
The plan was for me to make the chiptune *In the Hall of the Mountain King* myself in BeepBox. With a busy weekend, I asked Claude to make a draft while I was out at dinner. It's arranged and rendered in code (`npm run music`): a pulse-wave lead (the Game Boy sound), a triangle bass, a soft kick and hi-hat, 16 bars at 120 bpm, in B minor and then up a fifth. In the game it loops, plays quieter than my boops, and speeds up from 1.0x to 1.5x as the dog speeds up. Grieg's tune (1875) is public domain; the arrangement was made for this project.

**My first listen:** "a little bleepy, speed is good, a little quieter. It's hilarious though!" So the lead went from a thin pulse wave to a rounder blend of square and triangle waves. The octave double became a triangle wave, notes are held longer, and the top end is softer. That cut the bright, high-frequency energy by about 80%. The music volume came down from 0.45 to 0.32.

**Round 2 approved:** "I think this looks, plays and sounds amazing!"

### Softer edges on two Tek photos (Dec 4, late)
Two of Tek's cut-outs (tek-1 and tek-2) still had hard edges where the photo met the frame. I softened them in Photoshop to match the rounded, faded edges of the others. Softening tek-1's left and bottom edges moved where the photo gets trimmed, by 105 px and 104 px. Since nose positions are stored as fractions of the trimmed photo, Claude corrected tek-1's nose from the exact pixel shift and checked it against an overlay. No re-marking needed.

### My painted background (Dec 6)
The green wash was always a stand-in for a background I'd paint myself. The first one is a sunset sky fading into a meadow, painted at iPhone size. `npm run backgrounds` trims a thin pale line from the export's edge, then crops it to the game's 720×1280 screen as a 28 KB JPEG. The painting is taller than the game, so about 18% has to go. I compared top, centre and bottom crops in the game (`?bgcrop=`) and picked **bottom**, so the meadow keeps its full depth. The wash stays in the code as a fallback if the painting ever fails to load. The pale-green strip behind the play screen's timer and score was made for the wash and looked washed-out over the sky, so I had it removed: the timer and score keep their own stickers.

### Chill mode, its music, and the title (Dec 6, evening)
Chill mode went in the night before class: no timer, the dog floats by with a peekaboo every few passes, a "nope" head-shake on a miss, and a Done button. I picked the float + peekaboo mix and a Sprint | Chill switch on the start screen. Its music is a lo-fi *The Parting Glass* that Claude arranged in code; round 2 made it more ethereal (reverb, a swelling pad, a glassy sparkle). For the title, Adobe Firefly kept giving me odd results, so Claude rendered five bubbly fonts on rainbow arcs as die-cut stickers, and I picked **Fredoka** in peach and orange with a plum outline (`design/title/`).

### Warmer and glowier: the lo-fi pass (Dec 6, late)
The game looked clean but not cosy. In a design chat I worked out the feeling I want: warm, like sitting by a fire or watching sunset light come through glass, with a hint of Studio Ghibli and Lo-Fi Girl. That chat gave me a handoff (`aesthetics/`) with one rule I liked a lot: soften everything **in code** with Phaser's effects, not by re-editing the photos. It treats every dog the same, can be tuned live, and keeps the dog photos sharp.

We built it one piece at a time, each as a switch so I could compare it with the old look in the running game:
- **Cream instead of white.** I tried three creams and picked the middle one (#FCF1DC). It goes everywhere white was: tags, the speech bubble, the timer and score, and the title's die-cut edge.
- **Glowing dogs.** I tried three levels. The handoff's starting values left a muddy grey halo, so I picked a warm gold glow with no shadow.
- **"achoo!" font.** I tried four brush-script fonts and went back to plain Nunito: it's cuter.
- **Fireflies.** Soft glowing dots drift up behind everything. I picked the busiest of three levels. In Chill they're slower and lavender.
- **Softer boops.** Hearts are now pink, peach and gold, and they float up and fade instead of popping. "boop!" and "achoo!" keep their colours, with a warm glow and a gentler float.

**A pause button for Sprint.** While testing I realised there was no way out of a round before the timer ran out. Because Sprint is fast tapping all over the screen, I chose a pause button over a home button: one tap freezes everything and asks Keep playing / Home, so nobody leaves by accident. On my first try neither button worked: the dimmed layer behind them was catching the taps. That's fixed, with a test so it stays fixed.

**A studio sign-off.** The start screen now ends with *"Chalantify! -we care- / lofi games for the everyday"* and a little heart, in small plum Allura script (picked from four) with a hand-drawn flourish.

All of this is still work in progress: the switches stay in dev so I can keep comparing.

### Pets, not just dogs, as round bubbles (Dec 6, late)
Testing "add your own dog" on my iPhone turned up two bugs and a few ideas.

**Bugs.** I couldn't type my pet's name: when the keyboard opened, the "turn your phone upright" message covered everything. That check looked at the page's shape, and the iPhone keyboard makes the page short and wide. It now asks the phone which way it's actually held, and never shows while you're typing. The second bug: removing Miette froze the game, because her picture was deleted while she was still popping up on the start screen. Now she leaves first and the next pet (or Tek) takes over.

**Ideas I made:**
- **"Pet" instead of "dog"** everywhere players read, so people can boop their cats too. Tek and Snorri stay dogs. The add tag is now just **"+ Your pet"**, since the "+" already says "add".
- **Round bubbles.** Players' photos were rectangles next to my soft cut-outs of Tek and Snorri. Now the crop screen has a circle frame, and in the game the pet is a round bubble with the same soft, feathered edge and warm glow as the dogs. I first chose a cream rim with a shine, then changed my mind: it should look just like the other dogs, only round.
- **Your pet hosts the start screen.** If you've added a pet, it pops up and says "Boop my nose to play!" instead of Tek.
- **Up to 3 pets** for now (it was 5): the start screen's tags got crowded.

## Screenshots to capture
- [ ] Old lavender look vs Meadow Zing, same screen (start and gameplay). The old look can be rebuilt from commit `e26e844`.
- [ ] The `?hitbox` overlay on a laptop, showing the bigger target.
- [ ] The big sneeze, mid-shake (`?sneeze`).
- [ ] Before/after of a re-trimmed photo (tek-2).
- [ ] Green wash vs the painted background, same screen (`?bg=wash` in dev).
- [ ] The five title options side by side (`design/title/`, `?title=1..5` in dev).
- [ ] Before/after of the lo-fi pass, same screen: `?cream=0&soft=0&fireflies=0&hearts=0&words=0` vs the default.
- [ ] Fireflies in Chill on the lavender background (once it's in).
- [ ] A player's pet as a round bubble, popping up on the start screen, and the circle crop screen.
- [ ] The three UI directions side by side (hand-inked, risograph, die-cut sticker) and a few of the 13 fonts. Run them from the git tag `ui-exploration-dec4` (Claude can set that up).

## Mon Dec 7, 2026: a background per screen
- Amanda's lavender and pink cloud painting is Chill's background. She approved it in the game ("looks great!").
- Her direction: every mode gets its own background, to make the game more eye-catching. She's painting one for the start screen and one for adding your own pet. A painting's file name says which screen it's for (`chill`, `start`/`splash`, `pet`). `SCREEN_BGS` in `src/config.js` turns each one on. A screen without its own painting falls back to the sunset.
- Dec 8-9: the add-your-pet screens got Amanda's blue and gold sky with a treeline. Her pink moon painting went on the start screen, centre crop; she compared it with the sunset side by side using `?bg=moon`. Each screen in `SCREEN_BGS` now names its painting, and a painting's file name gives its name (`BB-bkgrnd-moon` -> `bg-moon.jpg`). The dev-only JSON button on the nose screen was removed: a testing leftover that confused her as a player.
- Dec 9: on the moon, the plum sign-off reads at about 3.0:1, dark indigo 3.5, deeper indigo 4.2; lavender (1.7-2.0) would disappear. She finds the dark green round the game on a laptop clashes. Plum, lavender and indigo are on `?frame=` for her to compare.
- Dec 9: sign-off picked: deep indigo #1F1D4A ("looks so good"). Plum, cool lavender and indigo around the game didn't work; she asked for warmer lavenders in the same tones, so rose, warm, mauve and dusk are on `?frame=`.
- Dec 9: page colour round the game = rosy lavender #DCC0D4 (picked over cream: "more lofi"; cream is brighter and cleaner, closer to storybook). The iPhone's top bar matches. She may give Sprint its own background from art she has.
- Dec 9: she updated the pet painting to a duskier version. Its top dropped to about 2.1:1 behind the dark text, so every line on the pet screens now sits on a cream sticker card (the "Paused" card; CSS for the DOM name label). She kept the cards. Her pine-tree Sprint painting was dropped (too busy for spotting noses); a new one is coming.
- Dec 9: Sprint background. The pine trees (too busy), the crescent moon and three muted versions of the sunset were all tried. Amanda: the sunset is a painting and the rest is real sky, so it doesn't fit however it's muted. She'll use one of her flower-field photos, muted, for energy. Sprint and the results screen can now each have their own painting (SCREEN_BGS sprint/results, dev ?<screen>bg=). Version label added: v0.1.0 (semantic versioning, the first beta) and the release date, bottom right of the start screen.
- Dec 9: Sprint and the score screens use Amanda's rainbow photo (lavender and peach sky, rainbow top to bottom); the loading screen uses the moon so it flows into the start screen. The sunset is retired: every background is now one of her real-sky photos, mapped one to one from raw-photos/background/ (no special cases).
- Dec 9: the tag holes are rose, the page colour round the game (pale green since Dec 4, made to match the old green wash).
- Dec 9: Amanda's idea for later: levels by theme. The current backgrounds are the sky level; a meadow level, a mountain level and more could follow, each with its own photos. Not for the beta.
- Dec 9: Lamp mode brainstorm started (after the beta): a desk-toy companion, one dog-blob with plain wax blobs in her real lamp photo, a bloop on a poke, no score or end, no keep-awake (the phone's own auto-lock decides). Details in where-we-left-off.md.
- Dec 9: a classmate (Chloe) felt the peach title clashed with the moon start screen. Gold titles felt washed out ("not even lofi"). Picked (work in progress): title orange-2 (brighter orange, deep indigo #1F1D4A outline, cream edge; design/title makeOrange); a black page frame ("like a black frame round a photo"; the game stands out); the "Rose" palette replaces Meadow Zing: indigo text and outlines, rose buttons, pale blush selected tag, lavender muted sticker, and a peach "+ Your pet" tag (the title's lightest orange; medium orange was tried). Tag holes stay rose. Dev ?palette=meadow|indigo|orange, ?addtag=, ?frame=, ?title= compare.
- Dec 9 evening: the start screen goes back to Amanda's original painting (sunset into meadow, bg-wash.jpg, the old bg-1.jpg restored from git): "more dynamic" than the moon; the moon is kept for later (maybe Lamp or a night level). Buttons off the start screen (Sprint, Chill, pet, score screens) are peach like the "+ Your pet" tag, not rose.
- Dec 9: fixed "… is saved on this device" coming back on every return Home: Phaser keeps a scene's last start data when it's started again without any, so Start now uses its data once (takeOnceData). Chill music: found with dev logging on her laptop. It only ever played on the first Chill visit after a refresh: once downloaded, play() ran inside create(), where Phaser says the scene is not active yet, so it was skipped. Adding a pet just meant she had been to Chill already. Chill now checks its own leaving / closed / hidden state (tests/chill-music.test.js).
- Dec 9: Chill's "All done!" screen keeps Chill's lavender clouds (was the rainbow, so it looked like Sprint); Sprint's "Time's up!" keeps the rainbow. Amanda considered Done going straight Home, then chose to keep "All done!" on Chill's background.
- Dec 9: the start screen's pop-up shows the selected dog (Amanda: "so we know what we're going to play"). Random = a random dog each pop-up, from the whole roster, repeats allowed (Amanda: truly random). Opening the game selects the newest pet, else Tek; going Home after a round keeps the pick; removing a pet selects the newest remaining pet, else Tek.
- Dec 9: Sprint rewards every boop with a new photo (was a 35% chance, same dog); on Random, each boop brings a random pet from the whole roster, nose in the same spot. A sneeze swaps after the achoo pause. Random rounds' score screen names no dog. (Amanda saw only Tek in Random Sprint: Random picked one dog per round, so a Tek round was Tek for 30 s.)
- Dec 9: every-boop swapping felt too busy. Sprint now swaps every SPRINT_SWAP_EVERY = 3 boops (dev ?swapevery=1..5); a swap never shows the same picture again. Chill stays calm (one picture per pass).
- Dec 9: Amanda playtested ?swapevery=1..5 and kept 3 ("feels good").
- Dec 9: Amanda decided to be upfront about building with Claude: keep the commit attribution and add a "How this was made" README section. She wants a code walkthrough so she can find and fix things herself.
- Dec 9: Lamp is built (on branch `lamp-mode`, not merged; `LAMP_ENABLED` is false, dev `?lamp=1` turns it on). A third choice on the switch: Sprint | Chill | Lamp. Amanda's selected dog floats as a round bubble among melting wax inside her real lamp photo. Poking the bubble makes it jiggle and drift; no sound yet: Lamp stays silent until she records the bloop. No score, timer or end. The pause sticker gives Keep playing / Home, the same card as Sprint (now shared code, `src/theme/pauseMenu.js`). The wax is drawn live in a shader at about 30 frames a second to go easy on the battery; if the phone can't do shaders, soft circles stand in. Its sleep rule: no keep-awake, the phone's own auto-lock decides. The lamp art, glass data and room background download when Lamp is opened; the moon painting loads with the game only when Lamp is switched on (`LAMP_ENABLED`), so with Lamp off nothing of Lamp's downloads (1,879 kB first load; budget 3,000,000 bytes). The lamp opens mid-flow (a warm start: the wax is fast-forwarded about a minute), so it never looks empty; dev `?lampwarm=0` shows the cold start. Checked in headless Chrome: the shader draws about 150 times in 5 s, a poke moves the bubble, Home and a second visit work. Left: her recorded bloop, her test on the laptop and iPhone (checklist in where-we-left-off.md), the battery check, then turning `LAMP_ENABLED` on. Later ideas: music, a stretchy dog.
- Dec 9: after seeing Lamp, Amanda kept the warm start as the default. The dog's whole picture now fits the bubble edge to edge (her ask: Snorri's ears were cut off by the square around the nose); ?lampfit=circle shows it fully inside the circle. A pinkish cast over the dog, as if in the lamp: the liquid's pink at 0.2 (?lamptint=0..3 compares).
- Dec 9: the moon now sits beside the lamp (the moon photo zoomed 1.4x and framed so the moon is up and left of the glass; ?lampmoon=0 compares). The bulb's light: the liquid glows warm at the bottom and deepens toward the cap, with a soft glow round the base (?lampglow=0..3, default 2). Amanda liked the generated glass streaks.
- Dec 9: Amanda's Lamp picks are now the defaults: strong glow (?lampglow=3), strong pink on the dog (?lamptint=3), the whole picture inside the circle (?lampfit=circle; square still compares), warm start. The glow round the base spills out much more (bigger, full strength, light added to the sky).
- Dec 9: the glow now hugs the glass (light through the glass, brighter toward the bulb), not a blob on the base; baked once (no per-frame cost). The dog's own outline fits the bubble ('shape'); the cut-outs are trimmed tight, so ?lampcover=100|97|92 sets how much of the dog must be inside (100 = all; Amanda to pick; Claude suggests 97).
- Dec 9: Amanda picked 92% ("for enjoyment of their sweet faces"). The glass glow now follows the liquid's colours: orange-gold by the base, pink, then purple toward the cap ("looking tight").
- Dec 9: fixed the dog's pink cast vanishing: with no ?lamptint in the address, Number(null) = 0 picked "none" (it only showed when the URL had lamptint=3). Dev switches now go through devPick, which uses a switch only if it's really there.
- Dec 9 night: Lamp merged into main (behind LAMP_ENABLED); Amanda: keep it off for the testers' build.
