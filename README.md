# Boopity Booper

**Boop real dogs on the nose.** A short, silly tap game for your phone.

**Play it:** https://amanda-bann.github.io/boopity-booper/

> This is a placeholder README for the first beta (v0.1.0, Dec 10, 2026). The full write-up, with screenshots and the story behind the game, is coming soon.

## What it is

Dogs pop up and wander across the screen. Tap a nose to boop it. Every so often, a dog sneezes.

- **Sprint:** 30 seconds, as many boops as you can.
- **Chill:** no timer, no score. The dogs float, wave and peek in.
- **Bring your own pet:** crop a photo, tap the nose, give it a name, and your pet joins the game.

The built-in dogs are Tek and Snorri, my own dogs.

## Your pet's photo stays on your phone

Pet photos are stored only on your device. Nothing is uploaded, and there are no accounts, ads or trackers.

## How this was made

I designed and directed the game, and I made its pieces: the dog cut-outs and their nose spots, the sky photos behind each screen, and the boop and sneeze sounds (that's me). The music is public-domain pieces (Grieg's *In the Hall of the Mountain King* and Satie's *Gymnopédie No. 1*) arranged as game tracks.

I built it with [Claude Code](https://claude.com/claude-code), Anthropic's AI coding assistant, as my coding partner. Claude wrote most of the code. I made the design decisions, tested every change on my own phone and laptop, and chose what went in.

Built with [Phaser 3](https://phaser.io) and [Vite](https://vite.dev), tested with Vitest, and hosted on GitHub Pages. Fonts: Nunito, Fredoka and Allura (SIL Open Font License).

## Beta status

This is the first beta, going to a few testers. Known issue: on iPhone, if the sound stops after you switch apps, reload the page.

## Run it locally

```sh
npm install
npm run dev
```
