# Boopity Boopers — Visual Style Handoff

Context brief from a design chat (2026-12-06), for continuing the work in Claude Code.
Read this, then inspect the project before changing anything.

## Goal

Give the game a soft, cozy look inspired by Studio Ghibli / Lo-Fi Girl: warm light, watercolor washes, floaty motion, gentle glow. Keep the real dog photos and their faces clear and sharp, because booping cute dog faces is the core of the game. Don't apply heavy painterly or "Ghibli-fy" filters to the dogs.

Palette: lavender and gold with pinks.

## Current state (as of 2026-12-06)

- Built with Phaser.
- Dog photos are already cut out (heads or bodies) as transparent PNGs, with feathered edges.
- One watercolor wash background exists: pink blending into gold and green.
- Boops already trigger little hearts and sometimes an "achoo" text.
- **Problem:** it doesn't feel soft enough yet. The aesthetic isn't quite there.

## Planned art (by Amanda)

- **Chill mode background:** a lavender-gold watercolor wash.
- **Title screen wash:** not decided yet. Suggested direction: a dusk sky going from lavender at the top to peach/gold at the horizon, with a darker band of soft watercolor plants along the bottom for Tek to pop up from (fits the whack-a-mole style start screen).

## Decision: do the softening in code, not in image editors

Add glow, shadow and color grading at runtime with Phaser's built-in FX instead of re-editing the PNGs. Why:

- It's applied the same way to every dog.
- It can be tuned live.
- It avoids phone apps that can save PNGs as JPGs and lose the transparency.

**Requirements:** Phaser 3.60 or later with the WebGL renderer. **First step: check the installed Phaser version and the renderer setting in the game config.** If it's older than 3.60 or uses Canvas, stop and discuss before going on.

## Tasks (in order, about 15 minutes each)

### 1. Soften the dogs (try Tek first, then generalize)

Starting values, to be tuned by eye:

```js
function softenDog(sprite) {
  // soft warm edge glow
  sprite.preFX.addGlow(0xffd98c, 4, 0, false, 0.1, 16);
  // soft dusky-purple shadow below (not black)
  sprite.preFX.addShadow(0, 6, 0.06, 1, 0x3a2a4a, 6, 0.5);
  // gentle grade: a bit less saturation and contrast
  const cm = sprite.preFX.addColorMatrix();
  cm.saturate(-0.15);
  cm.contrast(-0.1, true);
  return sprite;
}
```

- If the glow is too strong, drop the outer strength from `4` to about `2`.
- Apply it to Tek only, screenshot her on the current wash, and compare with the old look before rolling it out to all dogs.
- Check whether the shadow conflicts with the existing nose hitbox or any movement logic.

### 2. Soften the boop effects (hearts and "achoo")

- **Hearts:**
  - Pinks and golds, not pure red.
  - Alpha around 0.8.
  - Slow upward drift with `Sine.easeOut`, a slight swell in scale, then fade out instead of popping off.
  - Try `blendMode: 'ADD'` for a glow.
- **"Achoo" text:**
  - Rounded, hand-lettered style font.
  - Off-white with a soft colored shadow. No pure white or black.
- **General motion:** prefer sine easing and slower, floaty tweens. Avoid linear or bouncy easing, except for the boop impact itself.

### 3. Add fireflies / gentle sparkles

```js
// soft glowing dot texture (create once, e.g. in a preload/boot scene)
const tex = this.textures.createCanvas('softGlow', 32, 32);
const ctx = tex.getContext();
const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
g.addColorStop(0, 'rgba(255,240,200,1)');
g.addColorStop(0.4, 'rgba(255,215,140,0.5)');
g.addColorStop(1, 'rgba(255,215,140,0)');
ctx.fillStyle = g;
ctx.fillRect(0, 0, 32, 32);
tex.refresh();

// slow drifting fireflies that fade in and out
this.add.particles(0, 0, 'softGlow', {
  x: { min: 0, max: this.scale.width },
  y: { min: 0, max: this.scale.height },
  lifespan: { min: 4000, max: 7000 },
  speedX: { min: -8, max: 8 },
  speedY: { min: -12, max: -2 },
  scale: { min: 0.2, max: 0.6 },
  alpha: { onUpdate: (p, k, t) => Math.sin(t * Math.PI) * 0.8 },
  blendMode: 'ADD',
  frequency: 300,
  maxAliveParticles: 25
}).setDepth(-1); // behind the dogs; adjust to the project's depth layering
```

- Keep the count low (15–25). Fewer feels calm, more feels busy.
- **Chill mode variant:** slower, and tinted more lavender.
- **Title screen:** fireflies over the dusk wash.

### 4. Optional polish later

- A gentle pulsing glow on the nose target. It looks dreamy and also helps players see where to tap.
- A soft gold sparkle burst on a successful boop.
- One full-screen grain/paper texture overlay to tie the photos and watercolor together.
- A subtle full-screen bloom or vignette. Use one camera-level effect, not one per sprite, for mobile performance.

## Guardrails

- Keep the dogs' eyes and noses sharp.
- No pure black or pure white in the UI.
- Test on a phone (or mobile emulation) after adding FX. Per-sprite preFX is fine for a few dogs but watch the frame rate.
- Make changes one task at a time so each can be checked visually before moving on.
