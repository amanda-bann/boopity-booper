# Beta plan (DRAFT for Amanda to edit)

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
4. Answer the questions below. Five minutes, honest answers welcome.

---

## 3. Tester questions (draft)

Keep it to 6 questions. One-line answers are fine.

1. **About how many rounds did you play, and why did you stop?**
2. **Was there a moment that made you smile? What was it?**
3. **Did you add your own dog? How did it go?** Anything confusing, slow or fiddly?
4. **Did boops land when you hit the nose?** Any "I definitely hit it!" moments?
5. **Did anything break, look wrong, or stay silent?** If so, what were you doing just before?
6. **What phone and browser did you use?** (e.g. iPhone 15, Safari)

Optional, one more: **Would you send this to a friend? Why or why not?**

---

## 4. How testers report back **[you decide]**

Pick one. Simplest to answer usually wins:

| Option | Good | Not so good |
|---|---|---|
| **Reply to your text or email** | Zero setup; they already talk to you | Answers are scattered; you collect them by hand |
| **A short Google Form** | Answers land in one sheet; same questions for everyone | One more link; feels more formal |
| **A quick video call or chat after playing** | You hear tone and see reactions; best for question 2 | Needs scheduling; harder for 3 people in 3 days |

Recommendation: **reply by text or email** with the 6 questions pasted in the message, plus an offer of a 10-minute call for anyone who wants it. With 3 testers, a form is more setup than it saves.

Ask for **screenshots or a screen recording** of anything that breaks (iPhone: Control Centre → Screen Recording).

---

## 5. Privacy note for testers

Say it plainly in the message, because they'll be using photos of their own dogs:

> Photos of your dog stay on your phone. Nothing is uploaded anywhere, and there are no accounts or trackers.

---

## 6. Before the link goes out (release gate)

- [ ] Amanda has played the public link on her iPhone (sound on silent, sound in headphones, a full round, add a dog).
- [ ] Laptop play checked on the public link.
- [ ] Android checked, or the testers are told it's iPhone-and-laptop only for now **[you decide, depends on whether anyone has an Android]**.
- [ ] Device checklist (`docs/testing/device-checklist.md`) run on the public link.
- [ ] `npm test` and `npm run build` pass, and first load is under 3 MB.
- [ ] Tester message sent with the link, the questions and the privacy note.

---

## 7. After the beta

- Collect answers in one place (paste them under each question).
- Sort what comes back into: **bugs** (fix), **friction** (fix if cheap), **wishes** (note for later).
- Add a "What testers taught us" entry to `docs/build-notes.md`.
