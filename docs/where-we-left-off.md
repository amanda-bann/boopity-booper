# Where we left off

**Paused:** Fri Dec 4, 2026, evening. Pick up tonight or tomorrow.
**New goal (set Dec 4):** a live link by **Sun Dec 6**, so you can show it in class on **Mon Dec 7**, where people can boop. The beta link for the 3 testers still goes out Thu Dec 10.

## Done today (all committed locally, nothing pushed)
- **The look:** die-cut stickers with Nunito, for everyone. The other styles and fonts are bookmarked at git tag `ui-exploration-dec4`.
- **Sounds:** your boop and sneeze are in the game. The huff is out for now. Run `npm run sounds` after replacing a boop or sneeze recording.
- **Sneeze:** now comes every 9 to 13 boops (about 11), never early or twice in a row. You've playtested it and it feels right.
- **Laptop difficulty:** the mouse target is 1.5 times the nose size, at least 66 px (it was 2 times, at least 88 px). You've playtested it and it feels right.

## Next, in order
1. **Optional: your dog's "hmph" (you).** If you catch one on your phone, put it in `raw-sounds/huff/` in place of the old file. Claude will run `npm run sounds -- huff` so you can hear it, then put it back in at "Time's up!" if you like it. It isn't needed for the beta.
2. **iPhone test: done Dec 4 evening.** You said the new look is great, and the sound, sneezes, phone difficulty, mute and adding a dog all work. One change came out of it: "saved on this device" now clears after 2.5 s instead of 5. Mute re-checked: it works.
3. **"How to start" hint (you choose, Claude builds it).** Nothing tells a new player to tap Tek to start. Options:
   - **A. Tek says it (Claude's pick).** Change the speech bubble from "Wanna play? Let's go!" to **"Boop my nose to play!"** It teaches the game's one move (boop the nose) before the round starts, and there's nothing extra on screen.
   - **B. A line at the top** that says **"Boop the dog to start"**, and the bubble stays as it is. Very clear, but it adds more text to the start screen.
   - **C. A or B plus a nudge:** after about 3 seconds without a tap, Tek's nose gives a small pulse, or a sticker arrow points at it. This gives the most help, and a small hand-made arrow of yours could look lovely.
4. **Design elements (you):** the title art, plus any backgrounds. Anything not ready by Saturday ships as a placeholder; the green wash stays.
5. **Music (you choose).** The game can already play a track that speeds up with the dog. It needs a track: Claude can bring a shortlist of free-licence tracks, or you make or pick one.
6. **Go live by Sunday.** The deploy is already set up for GitHub Pages: every push to `main` runs the tests, builds and publishes (see [deploy.md](deploy.md)). You create the repo and push; Claude runs the release checks first. Decide: stay on GitHub Pages, or switch to Netlify.
7. **README and photo how-to (Claude).** You set the tone and choose the screenshots.
8. **Before Dec 10:** tester question wording (yours), then send the testers the link.

## Ideas for after the beta (from your iPhone test)
- **More than one photo per player dog,** like Tek and Snorri have.
- **Edit a saved dog** (name, photo, nose), not only remove it.

## Things to remember
- Nothing is on GitHub yet; you'll push when it's beta-ready.
- The decision log is [build-notes.md](build-notes.md).
