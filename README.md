# 3D-SOS Game

The classic Philippine pen-and-paper grid game **SOS**, rebuilt as a chunky neo-brutalist 3D board game in the browser.

## How to play

1. Pick a letter: **S** or **O**.
2. Drop it on any empty tile.
3. Spell **S-O-S** in a straight line (across, down or diagonal). Each new S-O-S scores 1 point, and one letter can complete several at once.
4. Every time you score, you get a **bonus turn**.
5. When the board is full, the highest score wins.

| Action | Keyboard | Mouse |
|---|---|---|
| Move the cursor | Arrow keys (or W, A, D) | Hover a tile |
| Pick a letter | S / O (Q or E switches) | S / O buttons in the dock |
| Place | Enter or Space | Click the tile |

First-time visitors see an animated tutorial; it is always one click away from the setup screen and the rules drawer.

## Features

- Local pass-and-play, or play against a CPU bot (Easy, or Hard: iterative-deepening alpha-beta search that chains bonus combos and avoids handing you free points)
- Any grid from 3×3 to 10×10, with the camera re-framing automatically
- Light ("School Notebook Arcade") and dark ("Cyber Brutalist Grid") themes
- Four 3D board skins: Graph Paper Classic, Jeepney Chrome, Cyber Hazard Concrete, Game Boy Olive
- Saved players with wins, losses, draws and total S-O-S count (stored in your browser)
- 3D models and sound effects generated in Blender with Python

## Tech

Next.js (App Router, TypeScript) · React Three Fiber + drei · GSAP · Tailwind CSS · Hugeicons · pnpm

## Develop

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # game engine + AI tests
pnpm build
```

### Regenerate the 3D models and sounds

Requires Blender 5.x on your `PATH`:

```bash
pnpm assets
```

This runs `scripts/blender/generate_models.py` (→ `public/models/*.glb`) and `scripts/blender/generate_sfx.py` (→ `public/sfx/*.wav`) headlessly.

## Credits

Made by **Logan M. Panucat** · [GitHub](https://github.com/Ezgaminglogan) · [Portfolio](https://portfolio-665c.vercel.app/)
