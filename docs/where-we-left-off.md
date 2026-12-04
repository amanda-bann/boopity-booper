# Where we left off

**Paused:** Fri Dec 4, 2026, evening. Pick up tonight or tomorrow.
**Art cut-off:** Mon Dec 7. **Beta link goes out:** Thu Dec 10.

## Done today (all committed locally, nothing pushed)
- **The look:** die-cut stickers with Nunito, for everyone. The other styles and fonts are bookmarked at git tag `ui-exploration-dec4`.
- **Sounds:** your boop, sneeze and huff are in the game. Run `npm run sounds` after dropping a new recording into `raw-sounds/<name>/`.
- **Sneeze:** now comes every 9 to 13 boops (about 11), never early or twice in a row.
- **Laptop difficulty:** the mouse target is 1.5 times the nose size, at least 66 px (it was 2 times, at least 88 px).

## Next, in order
1. **Laptop playtest (you).** Start the game with `npm run dev`, open http://localhost:5173/ and play 3 or 4 rounds on the trackpad. Report back:
   - Does booping feel right now: not too easy, not too hard?
   - Does the sneeze feel about right, roughly once every 11 boops?
   - Optional: add `?hitbox` to the address to see the real target drawn around the nose.
2. **Re-record the huff (you).** Push a short, sharp "hmph!" through your nose, like a dog flopping down in a sulk. Get close to the mic, but not so close it crackles. Recording 3 or 4 takes in one file is fine; Claude will trim them so you can pick one. Put it in `raw-sounds/huff/` in place of the old file. If no take works, we drop the huff for the beta.
3. **Phone test (you, Claude writes the checklist).** Check the new look, sounds, sneeze and mute on your iPhone. On the same Wi-Fi, open `http://192.168.50.22:5173/`. The address can change, so Claude will confirm it.
4. **Your art by Mon Dec 7:** the title, plus any watercolour backgrounds. Anything not ready ships as a placeholder; the green wash stays.
5. **README and photo how-to (Claude).** You set the tone and choose the screenshots.
6. **Beta prep:** tester question wording (yours), release checks (Claude), then you push and deploy.

## Things to remember
- Nothing is on GitHub yet; you'll push when it's beta-ready.
- The decision log is [build-notes.md](build-notes.md).
