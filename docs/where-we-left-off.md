# Where we left off

**Paused:** Fri Dec 4, 2026, evening. Pick up tonight or tomorrow.
**Art cut-off:** Mon Dec 7. **Beta link goes out:** Thu Dec 10.

## Done today (all committed locally, nothing pushed)
- **The look:** die-cut stickers with Nunito, for everyone. The other styles and fonts are bookmarked at git tag `ui-exploration-dec4`.
- **Sounds:** your boop and sneeze are in the game. The huff is out for now. Run `npm run sounds` after replacing a boop or sneeze recording.
- **Sneeze:** now comes every 9 to 13 boops (about 11), never early or twice in a row. You've playtested it and it feels right.
- **Laptop difficulty:** the mouse target is 1.5 times the nose size, at least 66 px (it was 2 times, at least 88 px). You've playtested it and it feels right.

## Next, in order
1. **Optional: your dog's "hmph" (you).** If you catch one on your phone, put it in `raw-sounds/huff/` in place of the old file. Claude will run `npm run sounds -- huff` so you can hear it, then put it back in at "Time's up!" if you like it. It isn't needed for the beta.
2. **Phone test (you, Claude writes the checklist).** Check the new look, sounds, sneeze and mute on your iPhone. On the same Wi-Fi, open `http://192.168.50.22:5173/`. The address can change, so Claude will confirm it.
3. **Your art by Mon Dec 7:** the title, plus any watercolour backgrounds. Anything not ready ships as a placeholder; the green wash stays.
4. **README and photo how-to (Claude).** You set the tone and choose the screenshots.
5. **Beta prep:** tester question wording (yours), release checks (Claude), then you push and deploy.

## Things to remember
- Nothing is on GitHub yet; you'll push when it's beta-ready.
- The decision log is [build-notes.md](build-notes.md).
