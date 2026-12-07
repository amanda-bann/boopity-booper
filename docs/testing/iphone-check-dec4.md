# iPhone check: new look, sounds and sneeze (about 15 minutes)

This covers what changed on Dec 4: the sticker look with Nunito, your boop and sneeze sounds, playing sound when the phone is on silent, the spaced-out sneezes, and the huff taken out. The full pre-beta checklist is [device-checklist.md](device-checklist.md), Session 2, on Thu Dec 10. Where a step here matches one there, its number is shown, like (M-10).

**How to report back:** in the Claude chat in VS Code, give the step number and ✅ or ❌, plus a few words for anything odd, for example "6 ❌ first sneeze on boop 4". For screenshots, press the side button and volume up together, AirDrop them to the Mac, and drag them into the chat.

## Before you start
- [ ] The iPhone and the Mac are on the **same Wi-Fi**.
- [ ] The game is running on the Mac. If http://localhost:5173/ doesn't open on the Mac, run `npm run dev` in the VS Code terminal.
- [ ] Phone volume is about halfway up. Headphones out.
- [ ] On the iPhone, open Safari and go to **the Network address `npm run dev` prints (http://&lt;your-laptop's-IP&gt;:5173/)**
  - If it doesn't load, the Mac's address may have changed. Ask Claude, or look for the "Network:" line that `npm run dev` prints.

## The steps

**1. The font loads cleanly.** Reload the page and watch the text.
→ The loading text and everything after it are in Nunito, a soft, rounded font. The text shouldn't appear in one font and then jump to another a moment later. If you see a jump, say whether it happened on the first load only or every time.

**2. Start screen.** Look over the whole screen without tapping anything.
→ Buttons and dog tags look like stickers: a white border, a soft shadow and a slight tilt. "Who do you want to boop?", the dog tags and "Your dogs are saved on this device only." all fit without scrolling. The selected dog has a tick, not just a different colour. Tek's speech bubble ("Wanna play? Let's go!") is a sticker too.

**3. Easy to read (M-78).** Hold the phone at a normal distance and read every bit of text on the start screen.
→ Everything is easy to read without squinting. Note anything that feels small or cramped.

**4. Sound on silent (new on Dec 4).** Flip the **silent switch** on the side of the phone so it shows orange (or, on a newer iPhone, use the Action button to turn silent mode on). Tap Tek to start a round and boop the nose.
→ The **very first** boop makes a sound, even though the phone is on silent. Flip silent mode off again afterwards.

**5. Your boop.** Boop slowly a few times, then 3 times as fast as you can (M-37).
→ The boop plays **instantly** on each hit, with no lag. Fast boops overlap without cutting each other off, and the game doesn't stutter.

**6. Sneezes are spaced out (new on Dec 4).** Start a fresh round. Count your boops out loud and note which boops sneeze. Play two rounds if you need to.
→ The **first sneeze comes on boop 9 to 13**, never earlier. After that there are about 9 to 13 boops between sneezes, and never two in a row. Each sneeze has your achoo, the dog shakes and pauses, and a big "achoo!" appears mid-screen.

**7. Phone difficulty.** Play a full round normally.
→ Booping feels **fair**: not too easy, not too hard. The phone target wasn't changed today (only the laptop one was), but this is the first phone round with everything else new.

**8. Score and timer stickers.** During the round, watch the top strip.
→ "Time" sits on a white sticker and "Boops" on a gold one. They **never overlap**, even when your score reaches double figures. The dog's nose never goes under them or under the mute button.

**9. Mute (M-10, M-11).** In a round, land 3 boops in a row, then tap mute **twice** (off, then on again). Boop once more. Next, tap mute once so the game is silent, boop a few times, and reload the page.
→ Tapping mute doesn't change the score or reset your streak: the next boop still has the bigger burst. While muted, the button is a green sticker and there's no sound. After reloading it's **still muted**. Tap it again to turn sound back on.

**10. Results screen (M-12, M-13).** Near the end of a round, keep tapping quickly where "Play again" will appear, and carry on for a second after the timer hits 0.
→ The Results screen **stays** (your taps don't skip it). "Time's up!", the score and the dog's name sit on tilted stickers. **No huff plays**, because it's out for now. The buttons fade in over about half a second. Then **Play again** starts a fresh round at 30 seconds and 0 boops.

**11. Home.** Finish a round and tap **Home**.
→ You're back on the start screen, and it looks the same as in step 2.

**12. Switching apps (M-09).** Start a round. When the timer shows **12**, swipe up to the Home Screen, wait about 10 seconds, and come back to Safari.
→ The timer still shows 12 (11 at the lowest) and carries on from there. The score hasn't changed.

**13. Optional: add a dog in the new look.** Tap **Add your dog**, pick a library photo, crop it, mark the nose, name it and save. Then play a round with it.
→ The add-a-dog screens look right next to the stickers: nothing clashes, overlaps or is unreadable. (Background removal is off for the beta, so you won't see that button.) Your dog moves around, and booping the nose you marked scores.

## When you're done
Send Claude your results. Anything ❌ gets looked at before more is built on top of it.
