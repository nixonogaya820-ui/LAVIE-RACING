# LAVIE RACING

**A lightweight 3D browser racing game.** Play solo against AI drivers in a 3-lap circuit race.

## Play online

**Live website:** https://lavie-racing.pages.dev\n\n**Installable app:** Open the website in Chrome or Edge and use **INSTALL APP** (or the browser's Install app / Add to Home Screen option).

The site is hosted on Cloudflare Pages and deploys automatically when changes are pushed to the `main` branch.

## Controls

- **W / ↑** accelerate
- **S / ↓** brake
- **A / ←** steer left
- **D / →** steer right
- **Space** handbrake
- **P** pause / resume
- **R** restart

On touchscreens, use the on-screen steering, accelerator and brake buttons.

## Current features

- 12 selectable themed racing levels: coastal, city, desert, forest, mountain, neon night, canyon, jungle, snow, harbor, volcanic and championship roads
- Progressive difficulty with faster AI rivals, narrower roads, lower grip and longer races
- Level progress is saved locally; finish a level to unlock the next one
- Three-dimensional road environments and player car
- Eight selectable car classes: supercar, hypercar, GT racing, formula, electric, drift, rally and prototype
- Individual top-speed, acceleration, handling and braking stats for every car
- Three AI opponents for solo races
- Three-lap race, timer, speed, gear and position HUD
- Keyboard and touchscreen controls
- Pause, restart and finish screens
- Installable Progressive Web App (PWA) for supported browsers\n- Offline app shell and cached Three.js engine after the first successful online load\n- Solo AI racing, selected cars, tracks and locally saved level progress work offline once cached\n- Online multiplayer and voice/text rooms require an internet connection and are not yet implemented\n- Reduced graphics workload for lower-powered devices
- No account or payment required for solo play

## Multiplayer status

Online rooms, synchronized 2–8 player racing, text chat and voice chat are **not implemented yet**. They need a real-time multiplayer backend and must be tested before being advertised as available.

## Technology

- HTML, CSS and JavaScript modules
- Three.js loaded from jsDelivr and cached by the service worker for offline startup
- Cloudflare Pages hosting
- No build command required

## Project

Repository: https://github.com/nixonogaya820-ui/LAVIE-RACING


## Offline play

1. Open the game once while connected to the internet.
2. Keep the page open until the start screen says **OFFLINE PACK READY**.
3. Install the app using the **INSTALL APP** button or the browser menu.
4. Open LAVIE RACING from your home screen or app list. Solo races and locally saved progress are available without mobile data after the offline pack is cached.

The first visit and future game updates require internet access. Browser storage can be cleared by the device or browser, which may remove cached files and local progress.
