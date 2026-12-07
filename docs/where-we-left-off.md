# Where we left off

**Paused:** Fri Dec 4, 2026, late evening. Next session: Sunday.
**New goal (set Dec 4):** a live link on **Sun Dec 6**, so you can show it in class on **Mon Dec 7**, where people can boop. The beta link for the 3 testers still goes out Thu Dec 10.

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
- **Look, decided Dec 6:** title = Fredoka on arcs, peach/orange with the **plum outline and thick white edge** (the indigo/navy/lavender tries were worse). Tags = **B (small)**. Sticker white edges thinner (9 → 5 px), and you like that. Title sits beside the mute button for more room for Tek.
- **Coming from you:** a light lavender + gold Chill background (save it in `raw-photos/background/` with "chill" in the name).
- **Known, not urgent:** with 5 saved dogs with long names on an iPhone SE-size phone, Tek gets squeezed and overlaps the Sprint | Chill switch. Fine with 0–2 saved dogs (what classmates have). Fix ideas for the sticker rethink: switch beside the picker title, or a smaller switch.
- **Your call:** the game remembers the last mode, so if you demo Chill, the next person on your phone gets Chill too.

## Next, in order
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
