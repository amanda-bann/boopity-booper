# Game feel: Sprint mode (beta)

Owner: game designer. Recommendations only. The lead applies value changes, and Amanda decides.

## 1. Core loop review

**Readable in 3 seconds? Mostly yes.** A dog, a nose, one slow drift at 0.25 widths/s, and a juicy reaction on the first hit teach the game without text. The risk is the first tap: if a player taps the dog's face and gets only a faint miss cue, they may think the game is broken. The miss cue should be visible (a small puff at the finger), not silent.

**What earns "Play again":** a score that feels personal ("I can beat 31"), an ending that is frantic but fair, and a surprise worth seeing again (the sneeze, a new photo). Nothing stores a best score in the beta, so the pull comes from the score being big and clear, plus the last 5 seconds feeling exciting.

**Geometry check.** The play area is 688 × 1108 game px. With a 380 × 440 dog box, the dog only has **308 px of side-to-side travel**. At END_SPEED 0.9 (648 px/s), it hits a side wall about every half second, which reads as jitter, not speed. On a 390 CSS px wide phone, 1 CSS px is about 1.85 game px, so the minimum nose hitbox is about 81 game px across. At 648 px/s the nose moves about 2 hitbox widths during a 250 ms thumb reaction. That's too hard for a casual game.

**Spec gaps and contradictions**
1. **Pitch variation hides the streak.** ±8% is about ±135 cents, which is bigger than the 100-cent streak step. Players won't hear the climb.
2. **Burst count:** the spec says 6–10. The config gives 6 + 1 per streak step, which only produces 6–10 if streak 1 means +0. Confirm whether streak level runs 0–4 or 1–5.
3. **Photo swap moves the nose.** Nothing anchors the new photo, so a well-aimed follow-up tap can miss. Photos with different aspect ratios also change the box size, which can push the dog past the play-area edge. *Request to lead:* place the new photo so its nose sits where the old nose was, then clamp it inside the play area.
4. **Straight-line paths:** the direction nudge can leave the dog moving almost exactly horizontally or vertically. *Request:* keep the direction at least 15° away from either axis.
5. **Results text:** the spec says "23 boops" but doesn't cover "1 boop" or "0 boops".
6. **BoopFx signature:** design.md has `play(scene, sprite, point, streak)`, but TEAM.md has `play(sprite, point, streakLevel, { sneeze })`. TEAM.md should win.
7. **Round start and end:** the timer starts at 30 the moment the round loads, with no "Go!", and nothing marks the last seconds (see questions).

## 2. Recommended values

| Tunable | Current | Recommended | Why |
|---|---|---|---|
| START_SPEED | 0.25 | **0.25** * | An easy first boop teaches the game |
| END_SPEED | 0.9 | **0.7** * | 504 px/s is fast but fair for a thumb |
| DOG_MAX_W / H | 380 / 440 | **340 / 400** * | 348 px of side travel; the face stays big |
| PHOTO_SWAP_CHANCE | 0.35 | **0.3** * | Variety without constant re-aiming |
| PHOTO_SWAP_DELAY_MS | 140 | **80** * | Swap at the bottom of the squash, where it's hidden |
| DIRECTION_NUDGE_DEG | 25 | **20** | Unpredictable but not twitchy |
| MAX_FRAME_DELTA_MS | 250 | **50** | Stops a 160 px jump after a hitch |
| SQUASH | 0.15 | 0.15 * | Matches the spec; reads clearly |
| SQUASH_IN_MS / SPRING_BACK_MS | 60 / 320 | 60 / 320 | 380 ms total, under the 400 ms cap |
| TILT_DEG | 8 | **6** | Less wobble when booping fast |
| HIT_STOP_MS | 60 | 60 * | 4 frames: felt, not sluggish (try 50–80) |
| HAPTIC_MS | 15 | **20** | Some Android motors miss very short pulses |
| BURST_BASE / PER_STREAK | 6 / 1 | 6 / 1 | Fine once gap 2 is settled |
| BURST_REDUCED_MOTION | 3 | 3 | — |
| STREAK_CAP | 5 | 5 | Set by the spec; reached quickly, which feels good |
| PITCH_VARIATION | 0.08 | **0.03** * | ±50 cents keeps the streak audible |
| STREAK_PITCH_CENTS | 100 | **150** * | +600 cents at the cap: a clear climb that doesn't sound like a chipmunk |
| SNEEZE_EVERY_MIN / MAX | 1/25 roll | 9 / 13 boops | Spaced, not rolled: a sneeze after every 9-13 boops (about every 11), never early or back to back. Was 1/25, then 1/10 per boop (streaky). Dec 4 |
| WORD_POP_MS | 380 | 380 | Must stay under 400 ms |
| TEK_POPUP_MS | 1600 | **2200** * | Time to read the bubble and reach Tek |
| RESULTS_TAP_GUARD_MS | 500 | 500 | Set by the spec; fade the buttons in during it |
| MUSIC_MAX_RATE | 1.5 | **1.25** | Rate also raises pitch; 1.5 grates |

\* Tune by feel on Amanda's phone.

## 3. Ten-minute playtest (Amanda, on her phone, one thumb)

Play every round with the sound on, unless a step says otherwise.

1. **First 3 s (round 1, 2 min):** Can you land a boop in the first 3 seconds without trying hard? If not, lower START_SPEED by 0.05.
2. **Last 10 s (rounds 1–3):** If you hit less than about 1 in 3 taps after 20 s, lower END_SPEED by 0.1. If it's dull, raise it by 0.1. If the dog bounces side to side like it's in a corridor, lower DOG_MAX_W.
3. **Aim check:** Tap just beside the nose. If you get misses that feel like they should have counted, ask the lead to raise MIN_HITBOX_PX to 52. Don't lower it below 44.
4. **Swap:** If a boop is followed by a miss "because the nose moved", lower PHOTO_SWAP_CHANCE or ask for the anchoring fix (gap 3). If you notice the swap pop, lower PHOTO_SWAP_DELAY_MS.
5. **Streak:** Boop 5 times in a row. If you can't hear the pitch climb, lower PITCH_VARIATION. If it sounds silly, lower STREAK_PITCH_CENTS.
6. **Juice:** If the dog looks drunk, lower TILT_DEG. If boops feel "sticky" or laggy, lower HIT_STOP_MS. If they feel weightless, raise HIT_STOP_MS or SQUASH.
7. **Busy screen:** If hearts cover the nose at a streak of 5, lower BURST_PER_STREAK to 0.5 or BURST_BASE to 5.
8. **Start screen:** Tap Tek three times. If you chase her and miss, raise TEK_POPUP_MS.
9. **End:** Mash right through 0 s. If the results get skipped, raise RESULTS_TAP_GUARD_MS to 700.
10. **Gut check:** Did you want another round? Write down your score each round. Scores should rise over 3 rounds. If they don't, the round is too random; lower DIRECTION_NUDGE_DEG.

## 4. Questions for Amanda

1. Should the HUD show the streak or combo (for example, "x5"), or keep it to feel only?
2. A "3-2-1-Go!" before the timer starts?
3. A last-5-seconds signal (the timer turns pink, a tick sound)?
4. A best score kept for this session only (not saved), shown on results as "Best: 34"?
5. Show taps and accuracy on results, or only boops? Misses cost nothing, so mashing near the nose is a valid strategy. Is that OK?
6. Should the miss cue be a puff, a dog head-dodge, or nothing?
7. Thumb reach: should the dog stay out of the top strip of the screen on tall phones?
8. Player dogs have one photo, so they never swap and feel flatter than Tek and Snorri. Should they get a mirrored copy as a second "photo" until multi-photo support ships?
