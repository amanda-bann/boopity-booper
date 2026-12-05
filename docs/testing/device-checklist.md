# Boopity Booper: device test checklist

Hi Amanda! This is your hands-on test script. Each session should take you **about 30–45 minutes**. You don't need any testing background: work down the table, try the thing in **Do this**, compare it with **You should see**, and tick the box.

- **Pass:** change `[ ]` to `[x]`.
- **Fail or odd:** leave the box empty and write what happened in **Notes**. "Sound only played on the 2nd boop" is perfect. A screenshot or screen recording is even better (iPhone: Control Centre → Screen Recording; Android: Quick Settings → Screen record).
- **Can't test yet** (the feature isn't built): write `n/a` in Notes and move on.
- Every step has an ID (like `M-07`). When you report a problem, just say "M-07 failed on iPhone" and paste your note. The IDs also link each step to the specs (see [traceability.md](traceability.md)).

Steps marked **(optional)** can be skipped if you're short on time. Everything else matters for the date.

---

## Before you start (5 min, both sessions)

| What | Why |
|---|---|
| Your iPhone (Safari), an Android phone (Chrome), and your Mac (Chrome, plus Safari for one step). | The specs promise all three. |
| The public link, for example `https://amanda-bann.github.io/boopity-booper/` | We test what playtesters will get. |
| **iPhone: put the side Ring/Silent switch on Ring** (or, on newer iPhones, make sure Silent mode is off) and turn the volume up. | On iPhone, the silent switch mutes web game sound. Without this you'll think audio is broken when it isn't. |
| Sound and media volume up on Android. | Same reason. |
| A stopwatch (your phone's Clock app on the *other* phone works). | For the "12 seconds left" test. |
| A few dog photos on each phone, ideally one where the dog is small in a big scene. | For the "Bring your own dog" steps (beta session). |

---

## Session 1: Prototype check (Fri Dec 4)

Goal: the core boop feels good, a 30-second round works, and the public link plays on real phones. About 35 minutes.

### 1A. iPhone, Safari (about 15 min)

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-01 | iPhone Safari | Open the public link in a **new tab**, holding the phone upright (portrait). Try to scroll up and down. | The game fills the screen. Nothing scrolls, bounces or shows white edges. If the title logo is there, you can see all of it at the top. | [ ] | |
| M-02 | iPhone Safari | **Audio unlock.** Don't touch anything else first. Tap whatever starts the round (Tek, or the start button), then boop the dog's nose. | The **very first** boop makes a sound. (On iPhone, sound only works after a tap, so this proves that first tap "unlocked" it.) | [ ] | |
| M-03 | iPhone Safari | Boop the nose a few times, slowly. Watch closely. | Every boop: the photo squishes and springs back with a small tilt, "boop!" pops up with a little burst of hearts/sparkles where you tapped, the dog freezes for a blink, and you hear the boop sound. No buzz (iPhones can't vibrate from a web page, and that's expected). No freezes or error messages. | [ ] | |
| M-04 | iPhone Safari | Tap the dog's ear, its body, then the empty background. | The score does **not** go up and the round keeps going. You may see a light "miss" cue. | [ ] | |
| M-05 | iPhone Safari | **No zoom.** Double-tap the nose quickly, several times. Then try pinching with two fingers to zoom. | The page never zooms in or moves. Both taps of a double-tap count as boops (the score goes up by 2). | [ ] | |
| M-06 | iPhone Safari | **Streak.** Land 5 boops in a row without missing. Then miss once on purpose and boop again. | The hearts burst gets bigger and the boop sound gets higher with each of the 5. After the miss, the next boop is back to the small burst and normal pitch. The score went up by exactly 1 per boop. | [ ] | |
| M-07 | iPhone Safari | Start a fresh round and just watch the timer and the dog for the whole 30 seconds (boop now and then). | The timer starts at **30** and counts down in whole seconds. The score is always visible. The dog gets steadily faster and never slows down. It bounces off the edges and never goes off-screen. The nose never goes under the timer/score strip or the mute button. | [ ] | |
| M-08 | iPhone Safari | Boop a few times and watch the photo. | Sometimes the photo changes to a different picture of the same dog. Right after a change, booping the new photo's nose still scores first time. | [ ] | |
| M-09 | iPhone Safari | **Switching apps.** Start a round. When the timer shows **12**, swipe up to go to the Home Screen. Wait about 10 seconds (use the stopwatch). Come back to Safari. Then do it again, but lock the phone with the side button instead. | Both times the timer still shows **12** when you come back (11 at the lowest) and carries on counting from there. The score didn't change. The round didn't end while you were away. | [ ] | |
| M-10 | iPhone Safari | **Mute never counts as a miss.** In a round, land 3 boops in a row (watch the burst grow). Tap the mute button **twice** (off, then on again). Boop again. | The mute icon changes each time you tap it. The score and timer don't change when you tap mute. The next boop still has the **bigger** burst (if the mute tap had counted as a miss, it would be back to small). | [ ] | |
| M-11 | iPhone Safari | Tap mute so the game is silent. Boop a few times. Then reload the page. | While muted: no sound, and the icon shows muted. After reloading, the game is **still muted**. Tap mute again to turn sound back on for the rest of the test. | [ ] | |
| M-12 | iPhone Safari | **Late tap on Results.** Near the end of a round, keep tapping quickly where the "Play again" button will appear, and keep going for a second after the timer hits 0. | The timer stops at 0, taps stop counting, and the Results screen appears and **stays** (your taps don't skip it). The buttons fade in over about half a second. | [ ] | |
| M-13 | iPhone Safari | On Results, check the score number against the last score you saw in the round. Then tap **Play again**. | Results shows "N boops" (matching the round) and the dog's name. Play again starts a new round at **30** seconds and **0** boops. | [ ] | |
| M-14 | iPhone Safari | Finish another round and tap **Home**. | You're back on the start screen. | [ ] | |

### 1B. Android, Chrome (about 10 min)

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-15 | Android Chrome | Repeat **M-01 to M-05** quickly on Android. | Same results as on iPhone, **plus** a tiny buzz on each boop (if your phone's vibration/haptics are on). | [ ] | |
| M-16 | Android Chrome | Repeat **M-09** (switch apps at 12 s, then lock the screen). | The timer resumes from 12 both times. | [ ] | |
| M-17 | Android Chrome | **Smoothness check (60 fps).** See "How to check 60 fps" below. Play a full round and boop as fast as you can in the last 10 seconds. | The game stays smooth: no stutter, judder or pauses during the hearts bursts, even at top speed. With the frame meter on, it stays near **60 fps** and only dips briefly. | [ ] | |

### 1C. Desktop and deploy (about 10 min)

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-18 | Desktop Chrome | Open the link in a normal window. Resize the window to tall-and-thin, then wide. | The game stays centred and scaled to fit, with plain bars at the sides or top. It never gets cropped or scrolls. | [ ] | |
| M-19 | Desktop Chrome | Play a round with the mouse. Click the nose, click elsewhere, and click once on the nose very carefully. | A nose click scores, a click elsewhere doesn't, and **one click = exactly +1** (never +2). | [ ] | |
| M-20 | Desktop Chrome | **First-load size.** See "How to check the first-load size" below. | The total **transferred** size is **under 3 MB**. Write the number in Notes. | [ ] | |
| M-21 | Desktop Chrome | **Security check.** Open DevTools (⌥⌘I) → **Console** tab, and reload. | No red errors mentioning "Content Security Policy" (or "CSP"). Write down any red errors you do see. | [ ] | |
| M-22 | Desktop Chrome | **(optional)** **CSP blocks outside scripts.** In the Console, type `allow pasting` if Chrome asks, then paste this and press Enter: `document.head.appendChild(Object.assign(document.createElement('script'),{src:'https://example.com/x.js'}))` | A red error saying it **refused to load** the script because of the Content Security Policy. (That's the good outcome!) | [ ] | |
| M-23 | GitHub + any browser | **Deploy.** After the lead pushes a change to main, open the repo → **Actions** tab. Then reload the public link (on your phone, close and reopen the tab). | The latest workflow run has a green tick. The public link shows the new version (ask the lead what changed so you know what to look for). | [ ] | |

---

## Session 2: Beta check (Thu Dec 10)

Goal: everything, on the build you'll send to playtesters. About 45 minutes, so the optional steps are where to save time. Do the blocks in order: later steps reuse the dogs you add earlier.

### 2A. Start screen and a quick smoke round, iPhone (about 7 min)

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-30 | iPhone Safari | **First visit.** Open the link in a **Private** tab (Safari tabs button → Private). | The whole title logo is at the top. **Random** is selected in the dog picker. The **Add your dog** button is visible without scrolling. The note "saved on this device only" is readable. | [ ] | |
| M-31 | iPhone Safari | Watch Tek for about 10 seconds. | Tek pops up in different spots. Her speech bubble says "Boop my nose to play!" the first time, then alternates with "Wanna play? Let's go!" on each pop-up. She's always fully on screen and never covers the logo or the picker. | [ ] | |
| M-32 | iPhone Safari | Tap some empty space on the start screen (not Tek, not a button). | Nothing happens. | [ ] | |
| M-33 | iPhone Safari | **Audio unlock** (still in the Private tab, no other taps first). Tap Tek, then boop the nose in the round. | The round starts with the selected dog, and the **first** boop makes a sound. | [ ] | |
| M-34 | iPhone Safari | **Smoke round.** Play one full round with the final art, checking M-03 to M-08 as you go (effects, misses, double-tap no zoom, streak, timer and speed, photo swap). | All of those still behave as described in Session 1. | [ ] | |
| M-35 | iPhone Safari | Quickly repeat **M-09** (switch apps at 12 s), **M-10** (mute isn't a miss) and **M-12/M-13** (late tap, then Play again). | Same as Session 1. | [ ] | |
| M-36 | iPhone Safari | Check that the mute button is visible on the **start screen**, **during a round** and on **Results**. Tap it on each. | It's there on all three, and its icon changes. Tapping it on the start screen doesn't start a round. | [ ] | |
| M-37 | iPhone Safari | Boop 3 times as fast as you can. | You hear 3 overlapping boop sounds. The game doesn't stutter. | [ ] | |

### 2B. Bring your own dog, iPhone (about 15 min)

Close the Private tab and use a **normal** Safari tab from here on (private tabs forget your dogs on purpose).

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-40 | iPhone Safari | Tap **Add your dog**. | The phone offers **Photo Library**, **Take Photo** and **Choose File**. | [ ] | |
| M-41 | iPhone Safari | **Library photo + crop.** Choose Photo Library and pick a photo where the dog is small. Drag the crop frame onto the dog and pinch to resize it. Continue. | The next step shows **only** the area inside your frame, the right way up. | [ ] | |
| M-42 | iPhone Safari | **Remove background.** Tap **Remove background**. (The first time may take a few seconds.) Then tap **Undo**, then **Remove background** again and keep it. | A cut-out of your dog appears. Undo brings back the cropped photo. The second time works too. If the cut-out looks bad, you can always continue with the plain crop. | [ ] | |
| M-43 | iPhone Safari | **Mark the nose.** Before tapping anything, look for the Save button. Then tap the dog's nose, tap a slightly different spot, and drag the size slider down as far as it goes. | Save isn't possible until a nose is marked. A circle appears on the nose and **moves** to your second tap. The slider changes its size, but it won't go smaller than about a fingertip. | [ ] | |
| M-44 | iPhone Safari | Tap **Try it**. Tap inside the circle, then outside it. | Inside the circle: the boop reaction (squish, "boop!", hearts). Outside: no boop. | [ ] | |
| M-45 | iPhone Safari | **Name.** Tap the name field. Type exactly `<b>Rex</b>` and save. | The page doesn't zoom when the keyboard opens, and everything looks normal again after it closes. The name field has a clear label. A message says "`<b>Rex</b>` is saved on this device". The picker shows the name **exactly as typed**, with the `<b>` bits, not in bold. | [ ] | |
| M-46 | iPhone Safari | **(optional)** Add another dog. Try typing a 25-letter name, and leave the name blank on a third try. | The name stops at 20 characters. A blank name becomes "Your dog". (You can delete these spare dogs in M-50.) | [ ] | |
| M-47 | iPhone Safari | Select `<b>Rex</b>` in the picker and tap Tek. | **Your** photo moves around and speeds up. Booping the nose you marked scores. Results shows "N boops" and `<b>Rex</b>` as plain text. | [ ] | |
| M-48 | iPhone Safari | **Camera photo.** Tap Add your dog → **Take Photo**. Take a photo of your dog (or any toy), holding the phone **sideways**. Go through crop and nose, then save. | The photo shows the right way up (not rotated) in every step and in the round. | [ ] | |
| M-49 | iPhone Safari | **Reload keeps your dogs.** Swipe Safari closed completely (app switcher → swipe up). Open Safari and the link again. | Your dogs are still in the picker, and the dog you last picked is still selected. | [ ] | |
| M-50 | iPhone Safari | **The 6th dog.** Add dogs until you have **5** (use any library photo, and skip Remove background to save time). Then tap **Add your dog** again. | The 6th time, the game says to remove one first, and the photo picker does **not** open. | [ ] | |
| M-51 | iPhone Safari | **Delete.** Select one of your dogs in the picker, tap **Remove (name)**, and tap **OK** in the pop-up. Then reload the page. | The dog disappears from the picker and is still gone after the reload. Now you can add a dog again. | [ ] | |

### 2C. Reduced motion (about 4 min)

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-55 | iPhone Safari | Turn on **Settings → Accessibility → Motion → Reduce Motion**. Go back to Safari, reload the game, and play a few boops. | The photo still squishes and "boop!" still appears with sound, but there's **no tilt** and **no freeze**, and the hearts burst is **smaller**. Turn Reduce Motion **off** again afterwards. | [ ] | |
| M-56 | Android Chrome | Turn on **Settings → Accessibility → Color and motion → Remove animations** (Pixel). On Samsung it's **Settings → Accessibility → Visibility enhancements → Reduce animations**. If you can't find it, search Settings for "animation". Reload the game and boop. | Same as M-55. Turn it **off** again afterwards. | [ ] | |

### 2D. Android (about 8 min)

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-60 | Android Chrome | Repeat **M-30, M-33 and M-34** (first visit in an Incognito tab, audio on the first boop, smoke round). | Same as on iPhone, plus a tiny buzz on each boop. | [ ] | |
| M-61 | Android Chrome | In a normal tab, add one dog from the **camera** and one from the **gallery**, using Remove background on one of them. Name one `<b>Rex</b>`. | Same as M-40 to M-45. When the keyboard opens for the name, the field isn't hidden behind it. | [ ] | |
| M-62 | Android Chrome | Close Chrome fully (recent apps → swipe it away), reopen the link, and play a round with your dog. | Your dogs are still there, and the round works with your marked nose. | [ ] | |
| M-63 | Android Chrome | Repeat **M-17** (60 fps check) on the beta build. | Still smooth, near 60 fps. | [ ] | |

### 2E. Desktop: network, size and data checks (about 10 min)

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-65 | Desktop Chrome | **First-load size** again, on the beta build (see the how-to below). | Under **3 MB** transferred. Note the number. | [ ] | |
| M-66 | Desktop Chrome | **Nothing downloads until you tap Remove background.** With the Network tab open from M-65, type `wasm` in the filter box, then `tflite`, then `mediapipe`. | Nothing shows for any of them yet. | [ ] | |
| M-67 | Desktop Chrome | **Your photo never leaves the device.** Follow "How to watch the network" below. Add a dog (with Remove background), save it, and play a round with it. | Only now do the background-removal files appear, all from the game's own address. There is **no** request with Method POST or PUT, nothing under the **Fetch/XHR** filter, and every Domain is the game's own (`amanda-bann.github.io`). `blob:` and `data:` rows are fine: they never leave your computer. | [ ] | |
| M-68 | Desktop Chrome | **Background removal unavailable.** Load the game. In the Network tab, change "No throttling" to **Offline**. Add a dog and tap Remove background. | A one-line message says background removal isn't available, and you can carry on with the cropped photo and save the dog. Set the throttling back to "No throttling" afterwards. | [ ] | |
| M-69 | Desktop Chrome | **Broken file.** On your Mac, make a copy of any text file and rename it `fake.jpg`. Add your dog → choose `fake.jpg`. If you have a `.HEIC` photo on your Mac, try that too. | A friendly message: "That photo didn't work — try another". You stay on the start screen and the game keeps working. | [ ] | |
| M-70 | Desktop Chrome | **(optional)** **Delete really deletes.** DevTools → **Application** tab → IndexedDB → `boopity` → `dogs`. Count the rows, delete a dog in the game, and click the refresh icon. | There's one row per dog you've saved, and the deleted dog's row is gone. | [ ] | |
| M-71 | Desktop Chrome | Repeat **M-21** (no CSP errors in the Console) on the beta build. Use Remove background once while watching the Console. | No red CSP errors, including while background removal runs. | [ ] | |
| M-72 | iPhone + Mac Safari | **(optional, but do it once before playtesters)** Repeat **M-67** on the iPhone using Safari Web Inspector (see the how-to below). | Same as M-67: no POST/PUT, and only the game's own domain. | [ ] | |

### 2F. Last looks (about 3 min)

| ID | Device | Do this | You should see | Pass | Notes |
|---|---|---|---|---|---|
| M-75 | iPhone Safari | Pick **Random** and play 3 short rounds (just watch the first few seconds of each). | Each round uses **one** dog the whole time, and only that dog's photos appear. Over a few rounds you see different dogs (Tek, Snorri, yours). | [ ] | |
| M-76 | iPhone Safari | Look closely at Tek and Snorri during a round. | They're cut-outs: the game background shows around them, with no rectangle edge. | [ ] | |
| M-77 | iPhone Safari | **No sound needed.** Mute and play a full round. | You can still tell when you booped, when you missed and when the round ended, without sound. | [ ] | |
| M-78 | iPhone Safari | Hold the phone at a normal distance and read every bit of text: the speech bubble, the picker title, the chips, the footer note, and the Results screen. | Everything is easy to read without squinting. Note any text that feels too small. | [ ] | |
| M-79 | Any | **(optional)** If the music track is in this build: listen through a round. If not, skip. | The music speeds up as the dog speeds up. Without the track, rounds work fine with no errors. | [ ] | |

---

## How-tos

### How to check the first-load size (M-20, M-65)
1. On your Mac, open Chrome and go to the public link.
2. Open DevTools: **View → Developer → Developer Tools** (or ⌥⌘I). Click the **Network** tab.
3. Tick **Disable cache**.
4. Right-click the browser's reload button and choose **Empty Cache and Hard Reload**. (That menu only appears while DevTools is open.)
5. Wait until the start screen is showing and the list stops growing.
6. Read the bar at the bottom of the Network tab. It says something like `24 requests | 1.4 MB transferred | 3.9 MB resources`. The **transferred** number is the one that must be under 3 MB.

### How to watch the network (M-66, M-67)
1. In DevTools → **Network**, tick **Preserve log** and click the **Clear** button (a circle with a line through it) to start fresh.
2. Right-click any column heading and switch on **Method** and **Domain**.
3. Click the **Method** heading to sort. Every row should say **GET**. A **POST** or **PUT** is a fail: take a screenshot.
4. Click the **Fetch/XHR** filter button. The list should be empty (the game never "calls home").
5. Look down the **Domain** column. Every row should be the game's own address. `blob:` and `data:` rows are local and fine.
6. To check background removal: type `wasm` in the filter box. Nothing should appear until you tap **Remove background**, and then the files appear from the game's own domain.

### How to use Safari Web Inspector on an iPhone (M-72)
1. iPhone: **Settings → Apps → Safari → Advanced → Web Inspector** on. (On older iOS: Settings → Safari → Advanced.)
2. Mac Safari: **Safari → Settings → Advanced → Show features for web developers** on.
3. Plug the iPhone into the Mac with a cable and tap **Trust** if asked. Open the game in Safari on the iPhone.
4. On the Mac, choose Safari's **Develop** menu → your iPhone's name → the Boopity Booper page.
5. Click the **Network** tab and do the same checks as in "How to watch the network". (Web Inspector shows the method and domain when you click a row.)

### How to check 60 fps on Android (M-17, M-63)
A "mid-range Android" means a phone that's a few years old or a cheaper model (for example a Samsung Galaxy A-series or a Pixel "a"). Use the slowest Android phone you can borrow.

**Quick way, no cable (about 2 min):** play a round and boop fast in the last 10 seconds, when the dog is fastest. Watch the dog's movement and the hearts. If you notice stutter, jerky jumps or a pause, it fails. Write down when it happened.

**Measured way (with a USB cable, about 5 min the first time):**
1. On the phone, turn on Developer options: **Settings → About phone**, then tap **Build number** 7 times. Then **Settings → System → Developer options → USB debugging** on.
2. Plug the phone into the Mac and tap **Allow** on the phone.
3. Open the game in Chrome on the phone.
4. On the Mac, open Chrome and go to `chrome://inspect/#devices`. Click **inspect** under the game's tab.
5. In that DevTools window, press ⌘⇧P, type **rendering**, choose **Show Rendering**, and tick **Frame Rendering Stats**. A small meter appears over the game on the phone.
6. Play a round with fast boops at the end. The meter should sit near **60 fps**. Short dips during a burst are fine. A long stretch under about 50, or red spikes you can *see* as stutter, is a fail. Take a photo of the meter.

### How to clear the game's saved data (if you need a true "first visit")
- **iPhone:** Settings → Apps → Safari → Advanced → Website Data → search "github" → swipe left on the game's site → Delete. (Or just use a Private tab.)
- **Android:** Chrome → ⋮ → Settings → Site settings → All sites → find the game's site → **Delete data**. (Or use an Incognito tab.)
- **Desktop Chrome:** DevTools → Application → Storage → **Clear site data**.

---

## When something fails
Write it in Notes, keep going, and send the lead the list at the end: **step ID, device, what you did, what you saw, and a screenshot or recording if you have one**. Don't worry about why it failed: that's our job.
