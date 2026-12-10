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
**Backgrounds: done (Dec 9).** One photo per screen, one to one with your folder (`raw-photos/background/BB-bkgrnd-<name>.png` -> `public/assets/ui/bg-<name>.jpg`; `old-v/` is retired). Loading + start = moon, Sprint + Time's up!/All done! = rainbow, Chill = chill, add-your-pet = pet. The sunset is retired. `SCREEN_BGS` in `src/config.js`; dev `?<screen>bg=<name>` tries one.
**Tag holes: rose (Dec 9),** the page colour (they were pale green to match the old wash).
**Waiting for your test (iPhone):** the new backgrounds on every screen, the cream cards on the pet screens, the version label not touching the sign-off's heart.
**Paused Wed Dec 9, afternoon (a 30-minute break). Next: Lava Lamp mode (your idea).** Your dog floats in a lava lamp; your lamp is pink, purple and orange. Your 2 videos (IMG_5690.MOV 97 s, IMG_5695.MOV 60 s, 4K) and 2 photos (IMG_5693/5694.heic) are in `raw-photos/background/lava-lamp/` (fine there; the background tool skips folders). First step when we're back: Claude pulls still frames from the videos (read only, into the scratch folder) to see the blobs' motion and colours, then we brainstorm the mode together before anything is built.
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

## Ideas for later: levels (your idea, Dec 9)
- Today's backgrounds are the **sky level**. Later levels each get their own set of your photos: a **meadow level**, a **mountain level**, and more. Not before the beta; the current set is a good place to start.

## Ideas for after the beta (from your iPhone test)
- **More than one photo per player dog,** like Tek and Snorri have.
- **Edit a saved dog** (name, photo, nose), not only remove it.

## Things to remember
- Nothing is on GitHub yet; you'll push when it's beta-ready.
- The decision log is [build-notes.md](build-notes.md).

## Lamp is built (on branch lamp-mode, not merged)
It's behind `LAMP_ENABLED` (off), so only the dev links show it. These links work once the branch is merged; until then ask Claude to run it from the branch. **Waiting for your test.**
1. Open http://localhost:5173/?lamp=1 on the laptop, and http://192.168.50.22:5173/?lamp=1 on the iPhone. Pick Lamp on the switch and tap the dog. You should see your whole lamp, pink liquid with glowing orange-yellow wax, and your dog in a round bubble among the wax.
2. Look at the lamp itself and the moon at dusk: the pink moon sky photo behind the lamp, dimmed with a deep indigo tint. The wax should stay inside the glass, and the colours should feel like your lamp.
3. Watch the wax for a minute or two. It should open with wax already moving (a warm start). Blobs should rise from the base, squash into ovals, pool under the cap and sink back. Tell me if it looks empty or sparse.
4. Poke the dog. It should jiggle and drift; no sound yet — Lamp stays silent until you record the bloop.
5. Tap the pause sticker. You should get Paused with Keep playing and Home. Keep playing carries on where it was; Home goes to the start screen.
6. Compare the other background: http://localhost:5173/?lamp=1&lampbg=lamp-room. You should see your room, blurred and darker, behind the lamp instead of the moon. Tell me which you prefer.
7. Check the dog's size in the glass, and the colours. Tell me if the dog is too big or small, or if any colour feels off.
8. On the iPhone, watch for flicker, black boxes or glitches, and tell me.
9. Compare the warm start with the cold start: open http://localhost:5173/?lamp=1 (warm, the default), then http://localhost:5173/?lamp=1&lampwarm=0 (cold). Warm should open with the wax already moving; cold starts like a real lamp warming up, with the wax resting in the base, and takes a minute or two to get going. Tell me which you prefer.
10. On the iPhone, open Lamp, then lock the phone for 5 minutes or more and unlock it. The wax should carry on from where it was: no jump, and no black or empty glass.
11. On the iPhone start screen, look at the Sprint | Chill | Lamp switch. All three should fit, with no overlap with each other or anything else.
12. In Lamp, tap the mute button (top corner). It should mute or unmute, and the dog should not jiggle or drift (the tap doesn't poke it).
13. (Optional) Turn on Reduce Motion (iPhone Settings > Accessibility > Motion), then open Lamp. The wax and the dog should move more gently and slowly, and a poke should give a soft squish instead of the jiggle.
14. Battery: leave Lamp open on the iPhone for an hour, then compare the battery drop with an ordinary web page open for an hour.
Report back in the chat: what felt good, what didn't, and the battery numbers.

## Lamp mode (brainstorm in progress, Wed Dec 9, after the beta)
*Superseded by "Lamp is built" above; kept for the thinking behind it.*
Your picks so far: a **desk-toy companion** people leave open while they study or work. It never ends (no timer, score or boop count). **One dog-blob** with a few plain wax blobs. The bubble wobbles and the **face stays steady** (a stretchy dog is an idea for later). Poke it and it **bloops** (your recording). Otherwise it's quiet, with music maybe later (mutable). **Pause** = Keep playing / Home, like Sprint. Third choice on the switch: **Sprint | Chill | Lamp**. You see the **whole lamp** (your original vision), made from **your lamp photo**, with the wax drawn live inside. **No keep-awake**: the phone's own auto-lock decides. Kept light on the battery (low frame rate). Still to talk through: what a poke does visually, the background behind the lamp, then the design write-up.

## Title colours (Dec 9, Chloe felt the peach title clashed with the moon)
Trying a cream -> gold ombre with the deep indigo outline: `?title=gold-1|gold-2|gold-3` (`design/title/title.html` makeGold). Page colour: `?frame=cream` or `?frame=slate` (new).
Round 2 (Dec 9): the gold felt washed out with the pink and mauve, "not even lofi". Brighter orange with the indigo outline: `?title=orange-1|orange-2|orange-3` (makeOrange). Darker page colours: `?frame=darkslate|indigo|black`. Lamp brainstorm on hold until the title is sorted.
Current picks (WIP, Dec 9): **title orange-2** (bright orange, indigo outline), **black page frame** ("like a black frame round a photo; the game stands out, the rest goes into the void"). Next: tag / button / text colours, since green and gold don't suit the moon. Compare with `?palette=indigo|orange|rose` (src/dev/colourLook.js).
- **Now the defaults (Dec 9, committed):** title orange-2, black frame, rose palette, peach "+ Your pet" tag (PALETTE.addTag). Tag holes kept rose. **Waiting for your look on the iPhone.** Then back to the Lamp brainstorm.
- **Dec 9 evening (committed):** start screen = your original painting again (`SCREEN_BGS.start = 'wash'`; the source is `raw-photos/background/old-v/BB-bkgrnd-wash-1.png`, so `npm run backgrounds` won't rebuild it; the jpg is kept as is). Loading uses the painting too. Buttons on Sprint, Chill, pet and score screens are peach. The moon is saved for later (Lamp? a night level?). **Waiting for your look on the iPhone.**
- **Fixed Dec 9 (committed):** "… is saved on this device" no longer comes back on every return Home; Chill music now plays on every visit, not just the first after a refresh (it had nothing to do with pets). "All done!" after Chill now shows Chill's clouds. **Waiting for your test** on laptop and iPhone.
- **Built Dec 9 (committed):** the selected dog pops up on the start screen; Random = a different dog each time; opening the game picks your newest pet, else Tek; removing a pet goes back to the newest remaining pet, else Tek. **Waiting for your test.**
- **Built Dec 9 (committed):** Sprint shows a new photo every 3 boops (every boop was too busy); on Random, a random pet. You playtested 1-5 and kept **3**.
- **iPhone check passed (Dec 9):** the new look, the fixes, the selected dog popping up, Random in Sprint. Back to the Lamp brainstorm.
- **Decided Dec 9: be upfront about AI.** Keep the "Co-Authored-By: Claude" lines. The README gets a short "How this was made" section: what you made (concept, design, paintings, photos, title, recordings, playtesting, every decision) and what Claude did (code to your direction, tests, reviews), pointing to the build notes.
- **Planned: a code walkthrough together** (where every part lives and what it does) so you can find and fix things yourself. Part of the project review before release.

### Lamp: small follow-ups (can wait; from the build reviews, Dec 9)
- Pet photos get their soft edge twice in Lamp (a slightly softer rim); judge on the phone.
- Lamp's bubble pictures of a deleted pet stay in memory until reload (tiny).
- Phaser re-draws the rim and pause sticker every frame; baking them would save a little battery if the hour test needs it.
- The soft-circles fallback is heavier per frame than the main wax; only matters on phones where the wax shader fails.
- "Sometimes sink back": wax always sinks back after pooling; a look question for you.
- Test gaps: reflections rendering, a few wax edge cases, the three-tag width test uses estimates (check the switch on the iPhone).
- **Decided Dec 9 night:** Lamp stays **off** in the testers' build (Thu Dec 10). It's in `main` but only shows on your dev server with `?lamp=1`; production builds always have it off (`LAMP_ENABLED`, src/config.js).

## Paused Wed Dec 9, late night. Morning of Thu Dec 10, in order
1. **Testers' launch first** (Lamp stays off for them): release checks, the hosting choice (GitHub Pages is set up; your teacher prefers Netlify), then the testers' link and your questions. You push and deploy.
2. **Your bloop recording** (`raw-sounds/bloop/`, then `npm run sounds`); Lamp is silent until then.
3. **Lamp iPhone checks** from the "Lamp is built" checklist above: lock/unlock, the three-tag switch fitting, mute tap, Reduce Motion, the one-hour battery test.
Everything is committed locally (latest: this notes commit); nothing pushed.

## Thu Dec 10, launch morning
- **Hosting: GitHub Pages** (Netlify maybe later if there's time). Tester questions settled (10, in [beta-plan.md](testing/beta-plan.md)).
- **Release checks passed:** security/privacy and QA reviews found no blockers; tests, build, size (1.88 of 3 MB), audit all clean. Start screen date 12/10/2026, version 0.1.0.
- **Live build trimmed:** Lamp's scene code, Lamp's files and the old Parting Glass track are left out of the live build (vite.config.js, src/scenes/LampOff.js). Lamp stays in the repo, by choice (option A: it shows process). About 25 Lamp setting numbers still ride along in the build, unreachable.
- **Phone check of the built version: passed, except a known issue.** On iPhone (Safari and Chrome), sound stops after switching apps and back, until a reload. A tap-to-wake fix (8a98fa7) didn't help and was reverted (055b16d). Shipping with the known issue; the tester message tells testers to reload. **After class:** make a test-only build that shows the audio context's state on screen while switching apps, find the real cause, then fix. Suspects: Phaser's onGameVisible suspend/resume (WebAudioSoundManager) and the 'playback' audioSession (src/audioSession.js). Also odd: the pre-fix build once had no sound at all in fresh Safari tabs while Chrome worked; likely iPhone flakiness after many tests, unproven.
- **Next:** Amanda pushes to GitHub, checks the live link, sends testers the link; class presentation (3 minutes, talking points drafted in chat).
