# Beta plan (feedback channel, devices and questions decided)

**Testers:** 3 people. **Link goes out:** Thu Dec 10, 2026. **Feedback due:** suggested Sun Dec 13 (so it's fresh, and there's a weekend to play).

Everything marked **[you decide]** is a choice for Amanda. The rest is a suggestion she can cut or change.

---

## 1. What we want to learn (beta goals)

Three testers can't tell us everything, so the beta answers four questions, in order of importance:

1. **Is it fun for 30 seconds, and does it make people play again?** This is the core loop. Signal: they play more than one round without being asked, and they say so.
2. **Does bring-your-own-dog work, and is it the "show a friend" moment we're betting on?** This is the product hook from the proposal. Signal: each tester adds their own dog, gets through crop → nose → name → play without help, and they mention it (or show someone).
3. **Does a boop feel right on their device?** Hitbox, speed, effects and the sneeze. Signal: "I missed but I hit the nose" complaints, or none.
4. **Does it work everywhere they try it?** Phone model, browser, sound on or off, laptop. Signal: no crashes, blank screens or silent sound.

**Not a goal for this beta:** final art, final sounds, leaderboards, more modes, background removal.

**The beta is a success if** at least 2 of 3 testers play more than 3 rounds, at least 2 add their own dog without asking for help, and nobody hits a blocking bug.

---

## 2. What testers are asked to do

Short and friendly. No test script; the point is to watch natural play.

1. Open the link on your phone and play a few rounds with Tek and Snorri.
2. Add your own dog (or a friend's) and play with it.
3. Optional: try it on a laptop too.
4. Answer the questions below. About ten minutes, honest answers welcome.

This beta is for **iPhone and laptop**. If you only have an Android phone, use a laptop.

---

## 3. Tester questions (Amanda's, settled Dec 10)

Ten questions. One-line answers are fine. Player-facing words say "pet".

**Gameplay**
1. **How did the game feel to play?** Was it fun, and what made you stop?
2. **Was there a moment that made you smile?** What was it?
3. **What did you think of the layout?** The start screen, the buttons, and where things sit on the screen. Was anything hard to find or read?
4. **Scoring and timing:** did the 30-second Sprint feel too short, too long or about right? Would you like a different way of scoring?
5. **Right now there's Sprint (fast, scored) and Chill (relaxed, no timer). What other kinds of play would you like to see?** We're also thinking about levels, each with its own scenery (like a meadow or mountains). Would that make you play more, and what would you want a new level to change?

**Your pet**

6. **Did you have any worries or concerns about putting your own pet's photo in the game?**
7. **How many pets do you think you'd want to add?** And what do you think of your pet showing up in a round bubble?

**Music**

8. **How did the music feel while you played?** Was it fun, or would you change it?

**The basics**

9. **Did anything break, look wrong, or stay silent?** If so, what were you doing just before?
10. **What phone or computer and which browser did you use?** (for example, iPhone 15, Safari)

---

## Known issue (found in Amanda's phone check, Dec 10)

**On iPhone (Safari and Chrome), the sound stops after switching to another app and back.** The music plays for about half a second, then all sound is gone, in Chill too, until the page is reloaded. Put this line in the tester message:

> Known issue: on iPhone, if the sound stops after you switch apps, reload the page.

A tap-to-wake fix was tried and didn't help (reverted). Next step, after class: a test-only build that shows the sound system's state on screen, to find the real cause.

---

## 4. How testers report back (decided Dec 4)

**By replying to Amanda's text or email.** The message includes the questions, so testers just answer underneath. Amanda also offers a 10-minute call to anyone who'd rather talk.

Ask for **screenshots or a screen recording** of anything that breaks (iPhone: Control Centre → Screen Recording).

---

## 5. Privacy note for testers

Say it plainly in the message, because they'll be using photos of their own dogs:

> Photos of your dog stay on your phone. Nothing is uploaded anywhere, and there are no accounts or trackers.

---

## 6. Before the link goes out (release gate)

- [ ] Amanda has played the public link on her iPhone (sound on silent, sound in headphones, a full round, add a dog).
- [ ] Laptop play checked on the public link.
- [ ] Testers are told the beta is for **iPhone and laptop only** (no Android device to test on; decided Dec 4).
- [ ] Device checklist (`docs/testing/device-checklist.md`) run on the public link.
- [ ] `npm test` and `npm run build` pass, and first load is under 3 MB.
- [ ] Tester message sent with the link, the questions and the privacy note.

---

## 7. After the beta

- Collect answers in one place (paste them under each question).
- Sort what comes back into: **bugs** (fix), **friction** (fix if cheap), **wishes** (note for later).
- Add a "What testers taught us" entry to `docs/build-notes.md`.
