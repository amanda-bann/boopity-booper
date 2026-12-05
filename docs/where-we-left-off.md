# Where we left off

**Paused:** Fri Dec 4, 2026, evening. Pick up tonight or tomorrow.
**New goal (set Dec 4):** a live link on **Sun Dec 6**, so you can show it in class on **Mon Dec 7**, where people can boop. The beta link for the 3 testers still goes out Thu Dec 10.

## Done today (all committed locally, nothing pushed)
- **The look:** die-cut stickers with Nunito, for everyone. The other styles and fonts are bookmarked at git tag `ui-exploration-dec4`.
- **Sounds:** your boop and sneeze are in the game. The huff is out for now. Run `npm run sounds` after replacing a boop or sneeze recording.
- **Sneeze:** now comes every 9 to 13 boops (about 11), never early or twice in a row. You've playtested it and it feels right.
- **Laptop difficulty:** the mouse target is 1.5 times the nose size, at least 66 px (it was 2 times, at least 88 px). You've playtested it and it feels right.

## Next, in order
1. **Optional: your dog's "hmph" (you).** If you catch one on your phone, put it in `raw-sounds/huff/` in place of the old file. Claude will run `npm run sounds -- huff` so you can hear it, then put it back in at "Time's up!" if you like it. It isn't needed for the beta.
2. **iPhone test: done Dec 4 evening.** You said the new look is great, and the sound, sneezes, phone difficulty, mute and adding a dog all work. One change came out of it: "saved on this device" now clears after 2.5 s instead of 5. Mute re-checked: it works.
3. **"How to start" hint: done Dec 4.** Tek's bubble alternates between "Boop my nose to play!" (always first) and "Wanna play? Let's go!" each time she pops up. More lines can go in `UI_BUBBLE_LINES` in `src/config.js`. Check it on the start screen.
4. **Design elements (you):** the title art, plus any backgrounds. Your time is Sunday. **Anything not ready by Sunday ships as a placeholder**, and the green wash stays.
5. **Music: already decided in the game plan.** Sprint mode is a chiptune *In the Hall of the Mountain King* (Grieg), which **you make in BeepBox** (beepbox.co, free, in the browser). The game already loops it and speeds it up with the dog. Export it from BeepBox, put it in `raw-sounds/music/`, and Claude connects it. Claude can write a step-by-step BeepBox guide with the melody worked out, so it's about 30 to 45 minutes of work. Chill mode's *The Parting Glass* (slow, mellow, lo-fi tavern) comes after the beta. If the track isn't ready by Sunday, the game ships without music: it works fine either way.
6. **Go live on Sunday, on GitHub Pages (decided Dec 4).** It's already set up: every push to `main` runs the tests, builds and publishes (see [deploy.md](deploy.md)). Claude runs the release checks first; you create the repo `boopity-booper` and push.
7. **README and photo how-to (Claude).** You set the tone and choose the screenshots.
8. **Before Dec 10:** tester question wording (yours), then send the testers the link.

## Ideas for after the beta (from your iPhone test)
- **More than one photo per player dog,** like Tek and Snorri have.
- **Edit a saved dog** (name, photo, nose), not only remove it.

## Things to remember
- Nothing is on GitHub yet; you'll push when it's beta-ready.
- The decision log is [build-notes.md](build-notes.md).
