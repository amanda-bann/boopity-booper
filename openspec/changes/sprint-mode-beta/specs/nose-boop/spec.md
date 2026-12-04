## ADDED Requirements

### Requirement: Dog photo moves around the play area
During a round, the game SHALL show one dog photo that moves continuously inside the visible play area. The photo SHALL never leave the play area, and the HUD SHALL never cover its nose.

#### Scenario: Dog stays on screen
- **WHEN** the dog reaches any edge of the play area
- **THEN** it changes direction and stays fully visible

#### Scenario: Movement speed is driven by the round
- **WHEN** the active mode sets a new movement speed
- **THEN** the dog moves at that speed from the next frame

### Requirement: Only a tap on the nose counts as a boop
A tap or click SHALL count as a boop only when it lands inside the nose hitbox of the photo on screen. The hitbox SHALL follow the photo as it moves and scales. A tap anywhere else SHALL count as a miss.

#### Scenario: Tap on the nose
- **WHEN** the player taps inside the nose hitbox
- **THEN** the game registers one boop

#### Scenario: Tap on the dog but not the nose
- **WHEN** the player taps the dog's ear, body, or the background
- **THEN** the game registers a miss and no boop

#### Scenario: Hitbox tracks a moving dog
- **WHEN** the dog has moved since the last frame and the player taps where the nose is now drawn
- **THEN** the game registers a boop

### Requirement: Nose hitbox is forgiving on phones
The nose hitbox SHALL be at least 44 × 44 CSS pixels on screen, even when the drawn nose is smaller, so that a finger tap on a phone can land it.

#### Scenario: Small nose on a small screen
- **WHEN** the photo is scaled so the nose is drawn smaller than 44 × 44 CSS pixels
- **THEN** the hitbox stays 44 × 44 CSS pixels, centred on the nose

### Requirement: Nose hitbox is bigger for mouse and trackpad
A click with a mouse or trackpad SHALL count within 1.5 times the drawn nose radius, and within at least 66 × 66 CSS pixels, because chasing a moving nose with a cursor is much harder than tapping it with a finger. Touch and pen taps SHALL keep the phone hitbox.

#### Scenario: Trackpad click near the nose
- **WHEN** a player on a computer clicks just outside the phone hitbox but within the bigger one
- **THEN** it counts as a boop, while the same spot tapped with a finger is a miss

### Requirement: Satisfying boop effects
Every boop SHALL feel good from the first prototype. A boop SHALL trigger all of these together, starting within one frame of the tap:
- a squish-and-spring of the photo (squash about 15% toward the tap, then an elastic bounce back), plus a small random head tilt of up to ±8°
- a "boop!" word pop and a burst of 6–10 small hearts or sparkles in the palette colours at the tap point
- a brief hit-stop: the dog's movement freezes for about 60 ms
- the boop sound (see game-audio)
- a short haptic pulse (about 15 ms) on devices that support vibration

Each effect SHALL be finished within 400 ms, except the rare sneeze (see below). Effects SHALL NOT block the next boop, and the hitbox SHALL keep following the squished and tilted photo.

#### Scenario: Boop feedback
- **WHEN** the player boops the nose
- **THEN** the photo squishes and springs back with a small tilt, "boop!" and a burst of hearts or sparkles appear at the tap point, the dog pauses for a moment, the boop sound plays unless audio is muted, and the phone buzzes briefly where vibration is supported

#### Scenario: Rapid boops
- **WHEN** the player boops twice within 400 ms
- **THEN** both boops count, the second effect restarts from the current pose without snapping, and each one shows its own pop and burst

#### Scenario: Device without vibration
- **WHEN** the browser has no Vibration API (for example iOS Safari)
- **THEN** every other effect still plays and no error occurs

### Requirement: Boop effects build with a streak
Effects SHALL grow a little with consecutive boops without a miss: the burst gets bigger and the boop sound's pitch rises a step, up to a cap at a streak of 5. A miss or a new round SHALL reset the streak. This is a feel effect only and SHALL NOT change the score.

#### Scenario: Streak of 5
- **WHEN** the player lands 5 boops in a row without a miss
- **THEN** the fifth boop has the largest burst and highest pitch, and the score has gone up by exactly 5

#### Scenario: Miss resets the streak
- **WHEN** the player misses after a streak of 3
- **THEN** the next boop plays the base-size effect and base pitch

### Requirement: Rare sneeze
About 1 in 11 boops SHALL play a sneeze reaction instead of the usual tilt, spaced rather than rolled: each sneeze SHALL come 9 to 13 boops after the previous one (or after the round starts), so there are no early or back-to-back sneezes. The sneeze SHALL stand out: the dog's movement pauses for under a second while it shakes, and a big "achoo!" pops up in the middle of the play area (not under the finger) and shakes before it fades, with a bigger particle burst. The round timer keeps running. The sneeze SHALL count as a normal boop.

#### Scenario: Sneeze
- **WHEN** a boop rolls the sneeze reaction
- **THEN** the dog stops and shakes, a big "achoo!" appears mid-screen and shakes, and the score goes up by 1 as usual

### Requirement: Reduced motion is respected
When the device reports `prefers-reduced-motion: reduce`, the game SHALL drop the tilt, the shake, and the hit-stop, and SHALL shrink the particle burst. The squish, the word pop (including the big "achoo!", without its shake), the sound, and haptics SHALL remain.

#### Scenario: Reduced motion on
- **WHEN** the player has reduced motion turned on and boops
- **THEN** the photo squishes and "boop!" appears, with no tilt, shake, or freeze

### Requirement: Misses are not punished
A miss SHALL NOT lower the score or end the round. A miss MAY show a light visual cue.

#### Scenario: Miss during a round
- **WHEN** the player taps off the nose
- **THEN** the score stays the same and the round keeps going

### Requirement: Each tap counts once
One tap or click SHALL register at most one boop or miss, even on devices that send both touch and mouse events.

#### Scenario: Touch device sends a synthetic click
- **WHEN** a phone sends a touch event followed by a synthetic mouse click for the same tap
- **THEN** the game registers exactly one boop or miss
