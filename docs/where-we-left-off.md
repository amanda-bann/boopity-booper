# Where we left off

**Paused:** Sun Dec 6, 2026, late evening, while you paint the lavender Chill background. Everything is committed locally (latest: `63deaa4` and the notes commit after it); nothing is pushed.
**Dates are our own targets, not hard deadlines** (your words, Dec 6). Class on Mon Dec 7 is a nudge forward, not a due date. The 3 testers' link was planned for Thu Dec 10.
**Every look pick is work in progress** until you say it's final.

## Done today (all committed locally, nothing pushed)
- **The look:** die-cut stickers with Nunito, for everyone. The other styles and fonts are bookmarked at git tag `ui-exploration-dec4`.
- **Sounds:** your boop and sneeze are in the game. The huff is out for now. Run `npm run sounds` after replacing a boop or sneeze recording.
- **Sneeze:** now comes every 9 to 13 boops (about 11), never early or twice in a row. You've playtested it and it feels right.
- **Laptop difficulty:** the mouse target is 1.5 times the nose size, at least 66 px (it was 2 times, at least 88 px). You've playtested it and it feels right.
- **iPhone test:** passed (look, sound, sneezes, phone difficulty, mute, adding a dog). Confirmation messages now clear after 2.5 s.
- **Start hint:** Tek's bubble alternates between "Boop my nose to play!" (first) and "Wanna play? Let's go!".
- **Music:** a chiptune *Hall of the Mountain King*, softer and quieter in round 2. You approved it.
- **Tek photos:** softer edges on tek-1 and tek-2. tek-1's nose target was corrected, and you checked it with `?hitbox`.

## Sun Dec 6
- **Your first painted background is in** (`raw-photos/background/BB-bkgrnd-wash-1.png`, sunset sky into meadow). `npm run backgrounds` trims its pale edge line and crops it to the game's shape (`public/assets/ui/bg-1.jpg`, 28 KB). It's on every screen; the green wash is now only a fallback. You picked the **bottom** crop.

- **Chill mode is in** (your picks: a Sprint | Chill switch, Done → "All done!", a "nope" wiggle on a miss). After your first try it got five ways to show up (float, wave, balloon, peekaboo, side peek), a different dog each pass when Random is picked, livelier speeds with the odd zoomie, and the stuck-peekaboo fix. `CHILL_ENABLED` in `src/config.js` turns it off.
- **Chill music:** now Satie's *Gymnopédie No. 1* as 80s dream pop (`npm run music:dream`), **waiting for your listen**. The Parting Glass felt too sad and sleepy; it's kept (`?chillmusic=pg` in dev). The Cure's "Lovesong" isn't public domain, so it's not an option.
- **Look, current picks (Dec 6):** title = Fredoka on arcs, peach/orange with the **plum outline and a thick edge, now cream** (the indigo/navy/lavender tries were worse). Tags = **B (small)**, now cream. Sticker edges thinner (9 → 5 px), and you like that. Title sits beside the mute button for more room for Tek.
- **Coming from you:** a light lavender + gold Chill background (save it in `raw-photos/background/` with "chill" in the name).
- **Known, not urgent:** with 5 saved dogs with long names on an iPhone SE-size phone, Tek gets squeezed and overlaps the Sprint | Chill switch. Fine with 0–2 saved dogs (what classmates have). Fix ideas for the sticker rethink: switch beside the picker title, or a smaller switch.
- **Your call:** the game remembers the last mode, so if you demo Chill, the next person on your phone gets Chill too.

## Next, in order
**Chill background: in and approved (Mon Dec 7, "looks great!").** Your lavender + pink cloud sky (`raw-photos/background/BB-bkgrnd-chill.png`) is `public/assets/ui/bg-chill.jpg` (21 KB, bottom crop), switched on with `CHILL_BG_SRC` in `src/config.js`. Only the Chill play screen uses it; the start and "All done!" screens keep the sunset. Check the lavender fireflies and the dogs on it. Other crops: `?bgcrop=` (top / centre).
**Backgrounds per screen (Dec 7-9):** Chill = lavender + pink clouds (approved); add-your-pet = blue + gold sky with trees; **start = the pink moon sky, centre crop (your pick, Dec 9)**. Sprint, loading and results keep the sunset. `SCREEN_BGS` in `src/config.js`; try a new painting with `?bg=<name>`. Waiting for your checklist run-through.
**Colours, picked (Dec 9):** sign-off in deep indigo; the colour round the game is rosy lavender `#DCC0D4` ("more lofi" than cream; the iPhone's top bar matches). Others still on `?frame=` (green, warm, mauve, dusk, cream); `src/dev/colourLook.js`.
**Pet screens (Dec 9):** your duskier pet painting is in; the text sits on cream sticker cards (kept). `?pettext=plain` compares.
**Paused Wed Dec 9 (evening).** Everything is committed except the background try-outs (bg-crescent.jpg, bg-rainbow.jpg in public/assets/ui, untracked).
**Now (you):** tidying `raw-photos/background/` (your folder: Claude doesn't touch it). `old-v/` keeps only the sunset wash and the old pet painting. A new rainbow photo for Sprint is coming, maybe turned so the rainbow runs top to bottom (ethereal, goes with the fireflies).
**Then (Claude), once your folder is done:**
1. **One-to-one rule (your call, Dec 9):** every painting in `raw-photos/background/` has exactly one game copy, `BB-bkgrnd-<name>.png` -> `public/assets/ui/bg-<name>.jpg`; `old-v/` is retired and never used. Done so far: chill, moon, pet match; try-out copies deleted. Last mismatch: the sunset (`bg-1.jpg`, original in old-v) still shows on Sprint, results and loading. Once the rainbow is picked: Sprint (and results) -> rainbow, loading -> your pick (moon, so it flows into the start screen?), delete bg-1 and the script's sunset special case.
2. Send the rainbow side-by-side (`?sprintbg=rainbow&resultsbg=rainbow`, crops); you pick the crop and whether Time's up! gets it too; set `SCREEN_BGS.sprint` (and `results`).
3. Tag holes: they're pale green (`PALETTE.bg`, sticker.js drawChip), unchanged since the sticker look (Dec 4); they matched the old green wash and only show now on the moon. You pick a new colour (e.g. rose like the page, cream, or deep indigo).
4. Commit, then run your checklist on the phone.
**After the rainbow: a third mode, Lava Lamp (your idea, Dec 9).** Your dog floats in a lava lamp; your lamp is pink, purple and orange. You'll put a short video of it running in `raw-photos/lava/`; Claude pulls still frames from it to see the motion and colours. Brainstorm it together before building (your design lead).
**Next session:** a review of the whole project and code (concise, clear), the README, then hosting. Your teacher prefers Netlify; GitHub Pages is set up (`.github/workflows/deploy.yml`). Compare the two, write it up as an OpenSpec change, then the agent team (DevOps, security, QA) gets it release-ready; you push and deploy. Then the testers' link, then help with your presentation.

**Version on the start screen (Dec 9):** "v0.1.0" over "12/9/2026", small, bottom right, deep indigo, Nunito. Bump `version` in package.json and `UI_RELEASE_DATE` in src/config.js together (0.1.1 = a fix, 0.2.0 = after the testers' round). Save it as `BB-bkgrnd-<name>`, try it with `?bg=<name>`.
**Next (together):** walk through everything and decide what to build next to make it more playable and enjoyable; testers play it this week.
**Waiting for your test (iPhone):** removing the pet that's popping up (the Miette freeze, fixed in `63deaa4`); adding pets up to 3 and whether the tags still feel crowded; the pause button (0b); boop fast with the glow and fireflies on to check smoothness; the Satie Chill music. Done and confirmed by you: typing a pet's name works again, and the round pet bubbles "look so cute".

0. **Warm, glowy look (from your design-chat handoff, `aesthetics/boopity-boopers-visual-style-handoff.md`).** All work in progress. Your direction (Dec 6): warm like a cosy fire or sunset light through glass; lavender only in Chill. **Current picks (now the default):** cream 2 (#FCF1DC) instead of white, title edge included; dogs get a warm glow, no shadow (soft 3); "achoo!" stays Nunito (you tried 4 brush fonts and preferred Nunito). Compare with `?cream=0..3`, `?soft=0..3` (`src/dev/warmLook.js`). **Fireflies are in (Dec 6), you picked 3:** `?fireflies=0..3` (0 off, 1 few, 2 medium, 3 more = your pick), slower and lavender in Chill (`src/fx/fireflies.js`). **Softer hearts and text: you picked hearts 2 and words 2 (now the default).** Switches to compare: `?hearts=0..2` (0 = current pop, 1 = soft pinks and golds that float up and fade, 2 = soft + glowing) and `?words=0..2` (0 = current, 1 = cream letters with a coral edge, 2 = current colours with a warm glow); try with `&sneeze`. Tip: judge the layout in Chrome or on the phone, not the small VS Code browser panel (it makes the tags grow to keep their tap size).
0b. **Pause in Sprint (your idea, Dec 6, you chose the pause button).** A small pause sticker top left freezes the round and shows Keep playing / Home (Home goes straight to the menu, no score screen). The Sprint top bar text is 6 px smaller so everything fits beside the mute button. **Waiting for your test.**
0c. **Studio sign-off (your idea, Dec 6).** "Chalantify! -we care- / lofi games for the everyday" with a little heart, small, in plum **Allura** (your pick), with a drawn flourish, at the bottom of the start screen (the "saved on this device" line moved just above it). `src/theme/tagline.js`.
0d. **Pets as round bubbles (your ideas, Dec 6).** "Pet" instead of "dog" everywhere players read (Tek and Snorri stay dogs), "+ Your pet" tag, a circle frame on the crop screen, round soft-edged pet bubbles with the warm glow (pets saved earlier show as ovals), your newest or selected pet hosts the start screen, and at most 3 pets (`MAX_PLAYER_DOGS`). Code names still say dog (`dogs.json`, `dogStore`); only player-facing words changed.
1. **Optional: your dog's "hmph" (you).** If you catch one on your phone, put it in `raw-sounds/huff/` in place of the old file. Claude will run `npm run sounds -- huff` so you can hear it, then put it back in at "Time's up!" if you like it. It isn't needed for the beta.
2. **iPhone test: done Dec 4 evening.** You said the new look is great, and the sound, sneezes, phone difficulty, mute and adding a dog all work. One change came out of it: "saved on this device" now clears after 2.5 s instead of 5. Mute re-checked: it works.
3. **"How to start" hint: done Dec 4.** Tek's bubble alternates between "Boop my nose to play!" (always first) and "Wanna play? Let's go!" each time she pops up. More lines can go in `UI_BUBBLE_LINES` in `src/config.js`. Check it on the start screen.
4. **Design elements (you):** the title art, plus any backgrounds. Your time is Sunday. **Anything not ready by Sunday ships as a placeholder**, and the green wash stays.
5. **Music: done.** A chiptune *In the Hall of the Mountain King* (Claude made it in code at your request, `npm run music`). You approved round 2 (softer, quieter) on Dec 4. You can still replace it with your own BeepBox version any time. Chill mode's *The Parting Glass* comes after the beta.
6. **Go live on Sunday, on GitHub Pages (decided Dec 4).** It's already set up: every push to `main` runs the tests, builds and publishes (see [deploy.md](deploy.md)). Claude runs the release checks first; you create the repo `boopity-booper` and push.
7. **README and photo how-to (Claude).** You set the tone and choose the screenshots.
8. **Before Dec 10:** tester question wording (yours), then send the testers the link.

## Ideas for after the beta (from your iPhone test)
- **More than one photo per player dog,** like Tek and Snorri have.
- **Edit a saved dog** (name, photo, nose), not only remove it.

## Things to remember
- Nothing is on GitHub yet; you'll push when it's beta-ready.
- The decision log is [build-notes.md](build-notes.md).
