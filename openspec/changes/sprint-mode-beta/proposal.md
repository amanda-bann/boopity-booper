## Why

Boopity Booper is a short, silly tap game: you boop real dogs on the nose as they move around the screen. It is being built as a real product. Building it as a product, and showing that process, is the portfolio piece. It is also the build-week project for the Make and Do class.

The product hook is **bring your own dog**: players add a photo of their own dog, tap its nose, and play. Real dog photos alone are easy to copy. A game about *your* dog is one people show their friends. So it ships in the beta instead of waiting for "later". The Nov 30 target was missed. The new dates are a semi-functional prototype at a public link by Fri Dec 4, 2026, and a beta-ready game for 3 playtesters by Thu Dec 10, 2026. Nothing is built yet, so this change specs the beta before any code is written.

## What Changes

- New Phaser 3 + Vite web game that plays in a phone browser and a desktop browser.
- Core boop: a real dog photo moves around the screen, and a tap scores only when it lands on the dog's nose hitbox. A hit gets a small boop reaction and a miss gets no penalty.
- Sprint mode: a 30-second round where the dog moves faster as time runs out, ending with a final score.
- Start screen: the title logo at the top, with Tek popping up in random spots saying "Boop my nose to play!" and "Wanna play? Let's go!" in turn. Tapping Tek starts a round.
- Results screen: the final score, with options to play again or go back to the start screen.
- Dogs: Tek and Snorri, each with 3–8 photos and a recorded nose position for every photo. The built-in photos are background-removed cut-outs (made in Photoshop), so the dogs sit on the game's background instead of moving around as rectangles.
- Bring your own dog: pick or take a photo, crop it, optionally remove its background on the device, mark the nose, name the dog, and play. The photo is cleaned of location data, resized, and stored only on the player's device, and never uploaded. Players can keep up to 5 dogs and delete them.
- A dog picker on the start screen offers the built-in dogs, the player's dogs, and Random.
- Audio: a boop sound and a mute toggle that is always available. The chiptune *In the Hall of the Mountain King* track, whose tempo rises with the round, is a stretch goal.
- Look: lavender and gold base with pink accents, a bubbly title logo image, and one simple background.
- Deploy and security baseline: a static site on GitHub Pages, a Content Security Policy, no trackers, no secrets in the repo, location data stripped from photos, and a clean `npm audit`.

Out of scope for this change: Chill mode, more dogs and unlockable packs, saved scores, uploading or sharing player dogs to a server, challenge links, and the extra accessibility options listed under "Later".

## Capabilities

### New Capabilities
- `nose-boop`: the dog sprite, its movement, the nose hitbox, and the hit and miss reactions.
- `sprint-mode`: the 30-second timed round, scoring, the speed ramp, and the end of the round.
- `start-screen`: the title logo, the pop-up Tek that starts the game, and the dog picker.
- `results-screen`: showing the final score, playing again, and going back to the start screen.
- `dog-roster`: the dog and photo data (photos plus nose positions) and how a dog and photo are chosen.
- `game-audio`: the boop sound, the mute toggle, and the optional Sprint music with tempo that rises during the round.
- `bring-your-own-dog`: adding a photo, marking the nose, naming the dog, saving it on the device, and deleting it.
- `web-deployment`: phone-browser support, the static GitHub Pages deploy, and the security baseline.

### Modified Capabilities
<!-- None: there are no existing specs. -->

## Impact

- New repository on GitHub (amanda-bann) containing the Phaser 3 + Vite project, assets, and a GitHub Actions deploy to Pages.
- Assets: edited WebP photos of Tek and Snorri with location data stripped, the title logo image, one background, a boop sound effect, and optionally one BeepBox music track.
- No server or accounts. Player photos stay in the browser's IndexedDB, so the attack surface is still a static page and no photo moderation is needed.
- Dependencies: `phaser`, `vite`, and a photo tool for stripping EXIF data and converting to WebP (for example `sharp`, as a dev dependency).
