# THE LAST NIGHT — 30 MINUTES

A 30-minute first-person 3D psychological survival horror game built with separate **HTML**, **CSS**, **JavaScript**, and **Three.js (r128)** by **moha elg**.

## Chapters (30 Minutes Total)
1. **CHAPTER 1 — THE ARRIVAL (5 min)**: Blackwood Village, abandoned car with the anonymous lure letter, gate & Saint Mary entrance.
2. **CHAPTER 2 — THE ORPHANAGE (7 min)**: Reception, Children's Bedrooms (Director's Key & scorched 1998 photo), Dining Room (`04:19` clock & Fuse II).
3. **CHAPTER 3 — THE INVESTIGATION (6 min)**: Director's Office, wall safe (`0419`), Archive Brass Key & hidden Secret Archive room off the Dining Room.
4. **CHAPTER 4 — THE BASEMENT (7 min)**: Level B1 stairwell, **THE WATCHER** hunting AI, Fuse III & Secret Laboratory access.
5. **CHAPTER 5 — THE LAST NIGHT (5 min)**: Restore electricity (3/3 fuses), uncover Subject 04's record, and escape via the Emergency Exit.

## Multiple Endings
- **True Ending (5–6 / 6 Evidence)**: Uncover the full cover-up behind the anonymous lure letter, Miriam & Thomas Carter, and Julian (Subject 00).
- **Blind Escape (< 5 / 6 Evidence)**: Escape through the Emergency Exit with unanswered questions still haunting Blackwood.

## File Structure
- `index.html` — Game UI shell, title screen (`moha elg`), chapter cards, modals, touch controls
- `style.css` — Dark psychological horror styling, HUD meters, keypad, and responsive touch layout
- `js/story.js` — 5 chapters, 6 evidence files, documents, tapes, and 2 endings
- `js/textures.js` — Procedural 2D Canvas PBR textures (zero external 404s)
- `js/audio.js` — Procedural Web Audio engine (ambience, footsteps, whispers, music, heartbeat, SFX)
- `js/world.js` — Expanded 3D map (abandoned car, 9 rooms/zones including Secret Archive & Emergency Exit)
- `js/watcher.js` — **THE WATCHER** humanoid shadow entity and AI state machine
- `js/game.js` — Engine loop, gamepad + auto touch controls, flashlight battery, puzzles, saves & dual endings

## Controls
- **W A S D** — Move
- **Mouse** (or **Click & Drag** / **Arrow Keys** if pointer lock is restricted) — Look around
- **Shift** — Run (uses Stamina)
- **C / Ctrl** — Crouch
- **F** — Toggle Flashlight (manages Battery)
- **E** — Interact (doors, keys, fuses, batteries, documents, tapes, safe, breaker box)
- **I / Tab** — Open Inventory & Case Notes
- **Esc / P** — Pause / Save Game

### Gamepad (Xbox / PlayStation / Generic)
- **Left Stick / D-Pad** — Move
- **Right Stick** — Look around
- **RB / RT / L3** — Run (hold)
- **A / Cross** — Interact / Confirm
- **X / Square** — Toggle Flashlight
- **B / Circle** — Toggle Crouch / Back
- **Y / Triangle** — Inventory
- **Start / Options** — Pause / Resume
- **Select / View** — Mute / Unmute

### Mobile / Touch Devices
- Touch controls (**virtual joystick**, **Interact**, **Flashlight**, **Run**, **Crouch**) appear automatically on phones, tablets, and touchscreens.
- Drag anywhere on the open screen to rotate the camera.

## Running Standalone
Because this folder uses standard HTML, CSS, JavaScript, and Three.js r128 from CDN, you can run it directly with any static HTTP server:

```bash
cd public/games/the-last-night
# Option 1: Python
python3 -m http.server 8080
# Option 2: Node.js
npx serve .
```

Then open `http://localhost:8080` in a modern desktop browser (Chrome, Edge, Firefox, or Safari). Click **New Game** to start and enable audio + pointer lock.
