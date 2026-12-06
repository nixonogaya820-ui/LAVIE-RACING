# LAVIE RACING

**A lightweight 3D browser racing game.** Race solo against AI drivers, learn the circuit, and build toward online races with friends.

## Play locally

This is a static web app. You do not need Node.js or a build step.

1. Open the repository on GitHub.
2. Open `index.html`.
3. Use GitHub Pages to publish the site (Settings → Pages → Deploy from a branch → `main` → `/ (root)`).
4. Open the published URL in a modern browser.

For local testing, serve the folder with any static HTTP server. Opening `index.html` directly may block browser module imports.

## Controls

- **W / ↑** accelerate
- **S / ↓** brake / reverse
- **A / ←** steer left
- **D / →** steer right
- **Space** handbrake
- **P** pause / resume
- **R** restart race

Mobile/tablet: use the on-screen steering, accelerator and brake controls.

## Current build

- 3D circuit and cars (Three.js)
- Solo race against AI drivers
- Lap counter, race timer, speed display and position
- Keyboard and touch controls
- Responsive interface

## Multiplayer roadmap

Online rooms for 2–8 players, synchronized racing, text chat and voice chat require a real-time server/signalling service. Those features are not represented as live until the backend is connected and tested. The current build is the playable solo foundation.

## Technology

- HTML, CSS and JavaScript modules
- Three.js via jsDelivr CDN
- No account, payment or API key required for solo play

## Project

Repository: https://github.com/nixonogaya820-ui/LAVIE-RACING
