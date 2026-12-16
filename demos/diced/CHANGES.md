# DICED animation revision

## What changed

- All 36 lessons across eight games use one timing system in scenes.js. The 2D renderer, home art and reduced-motion pose sequence share the same drawing routines.
- scene3d.js provides the vendored Three.js renderer. A fixed orthographic view combines a textured canvas table and graphic overlays with modeled dice, timber, counters, cards and pawns. Flat word grids, signs and diagrams are intentionally illustrated in both modes.
- Cards bend through a subdivided mesh during flight. Dice rotate toward the correct face through progressively smaller bounces. Blocks have procedural grain and rounded edges. Pieces use painted contact shadows. Motion is choreographed, without a physics engine.
- index.html keeps the existing page flow, controls, URL format, quiz and storage schema. Pause now stops the lesson itself. Progress uses the lesson clock. Removed shine sweeps, ambient rolls, camera drift, shake, flashes, particles and confetti. Updated README.md and inside.html to match.
- The lesson order and data in games.js are unchanged. Examples include separate colour and number matches against the same starting card, an 18-course tower, alternate win directions, a discard example on seven, and the café's word clues.
- Existing globals Scenes, Scenes3D, Dice3D and onScenes3D remain. All ten generic names remain available to new game entries.

## Assets and deployment

All new artwork is generated locally by the included code using canvas paths, procedural textures, system font glyphs and Three.js geometry. Sound uses Web Audio synthesis. No new downloaded assets, fonts or libraries. The supplied Three.js r170 module and MIT notice are unchanged in vendor/. Existing optional external video links remain. No CDN or build step.

Serve diced/ over HTTP or HTTPS as before. The folder can replace demos/diced/ on GitHub Pages. Double-clicking a local HTML file may block module loading.

## Verification

- Ran syntax checks for both scripts. Checked the originals against the attachment and verified the ZIP contents.
- Headless Chromium at 360 by 760 CSS pixels, software WebGL and forced 2D with reduced motion. Used a separate instrumented test copy to render a sample of every step in both modes and inspect selected screenshots. Test instrumentation is excluded from this archive.
- On the regular page, used touch emulation to visit all eight games and reach each last step. Checked pause, resume, back, mute control, UNO completion, correct quiz submission, 30 XP, learned marker and first badge after reload.

## Limits and remaining checks

- No physical Android device, iPhone, Safari, production deployment, camera QR scan, audible sound check, sustained frame-rate or battery measurements. Browser emulation cannot establish real device performance.
- Did not watch every transition end to end, exercise every quiz answer or badge, or run a first-time guest comprehension test with captions hidden. Speech and word games still show essential words, symbols and numbers on the table. Some exceptions, such as the exact restrictions on spoken clues, benefit from the supplied captions.
- Reduced motion uses discrete poses instead of interpolated movement. The tower collapse and dice contacts are scripted approximations. The sample rules have not been independently checked against commercial rulebooks.
