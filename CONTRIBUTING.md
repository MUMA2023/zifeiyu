# Contributing to Zifeiyu

Start with `docs/index.html` for the browser demo. Run `node --test` with Node.js 24 for the local readers. There is no build step.

## Where to work

| File | Responsibility |
| --- | --- |
| `docs/school.js` | 3D position, spacing, steering and staggered transitions |
| `docs/render.js` | Canvas projection, body sections, tail movement and light |
| `docs/lens.js`, `docs/macro.js` | User-controlled camera, 3D fish mesh, lighting and the Canvas fallback |
| `docs/assets/*-atlas.js` | Transparent PNG textures embedded as data URIs for offline WebGL uploads |
| `docs/species.html`, `docs/species.js` | Interactive field guide using the same meshes and shaders |
| `docs/demo.js` | Synthetic events and the offline controls |
| `docs/player.js`, `docs/hover.js` | Input, event streaming, replay and task cards |
| `docs/agents.js` | Agent identifiers, default fish, colours and replay keys |
| `docs/varieties.js`, `docs/profiles.js` | Extra fish, their body measurements and the selection in each shared link |
| `src/events.cjs`, `src/hermes.cjs`, `src/sources.cjs` | Local record adapters |
| `src/hooks.cjs` | Command configuration, event filtering and the local hook database |
| `src/inspect.cjs`, `src/server.cjs` | Safe display fields and the loopback server |

## Motion

Keep the camera still and the fish small. A new state changes a target, while the previous position, velocity, heading and tail phase continue. Give neighbours different reaction delays. Avoid flashing, audible alerts and persistent labels. Check all seven schools together at normal speed and test interrupted transitions.

## Adding a species

Any of the seven agents can use any of 21 species. The default fish live in `docs/agents.js` and `docs/macro.js`. The other collections use `docs/varieties.js` and `docs/profiles.js`. Keep the same row key for a fish and its mesh. Letters a–u identify the 21 species in guide order. Each of the seven letters in the `fish` query picks a species for one agent in `fishSlots` order. Duplicate letters are allowed. Preserve both orders and the decoder for legacy numeric links.

Record the common names, scientific name, a documented habitat in China and a swimming profile. Measure the eye, gill, cross sections and fin roots in pixels on the full sheet. Keep each row inside its own crop. Register new sheets in the loader in `docs/macro.js`, the allowlist in `src/server.cjs` and the sheet test. Update both README tables. Check the guide, both sides of a turn, and the Canvas fallback. Use original or properly licensed artwork with transparent backgrounds.

## Adding a source

Start with a synthetic event sequence. Register the source in `docs/agents.js`, add a sample task in `docs/demo.js` and implement a local reader in `src/sources.cjs` or an event mapping in `src/hooks.cjs`. Register native readers in `src/server.cjs`. A source supplies a mode from 0 to 4, active task count, tool count, last activity timestamp and availability. The modes are idle, working, parallel, waiting and complete. Map pending user input explicitly. Keep stop and cancellation distinct. Add a fixture for missing records, check that private fields stay out of responses and test the case where another source is offline.

## Before submitting

1. Run `node --test`. Tests should use isolated temporary data and leave real agent directories untouched.
2. Open the static demo in English and Chinese. Press L to switch languages. Check hover, touch, pause, reduced motion, full screen and the H panel.
3. For reader changes, use a temporary profile and inspect the event stream and replay separately.
4. Describe the change and the platforms you tested. For visual changes, record the demo with synthetic data.
