---
name: run-clui
description: Start clui against the mock mixer and verify a change in a browser. Use when asked to run, demo, screenshot or manually test the app, or to debug connection problems.
---

# Run and check clui

1. Start the mock mixer: `pnpm mock-mixer` (other port: `pnpm mock-mixer 9000`)
2. In a second process: `VITE_MIXER_IP=localhost:8088 pnpm start`
3. Open http://localhost:5200

`localhost` is resolved by the browser. To test from a tablet, use the IP of the development machine
in `VITE_MIXER_IP`. In a dev container, port 8088 must also be forwarded.

**Check that you really use the mock.** The user's own dev server may already run on port 5200 and be connected to a
real mixer. Then `pnpm start` fails and the browser shows the other instance. If the port is taken, do not stop that
server. Use a separate build instead:

```bash
VITE_MIXER_IP=localhost:8088 pnpm exec vite build --outDir /tmp/clui-test --emptyOutDir
pnpm exec vite preview --outDir /tmp/clui-test --port 4002 --strictPort
```

Scripts must stop if `mixer.options.targetIP` in the page is not the mock.

## What to check

- The mock prints every `SETD`/`SETS` it receives. That is the quickest proof that a control works.
  `unknown path` means that a real Ui24R does not have this value: usually a wrong path or index.
- Open two windows and move a control in one. The other one must follow.
- The browser console should have no warnings.
- `window.mixer` is the `SoundcraftUI` instance, e.g. `mixer.master.input(1).setFaderLevelDB(-10)`.

The mock keeps changes until it is restarted. Its meters stay silent until a test calls
`setMeter()`, and it has no players.

## Automated browser tests

`pnpm test:e2e` builds the app for the mock mixer and tests it on own ports (5299, and from 8110 one mock mixer per worker), so it never touches a running
dev server. If the browser is missing, run `pnpm test:e2e:install` first. Import `test` from `e2e/fixtures.ts`:

- `mixer`: a new mock for each test. Check `mixer.messages` and `mixer.state`, simulate another client with `mixer.set()`.
- `touch`: `down()`, `move()` and `up()` with any number of fingers. A mouse does not show touch problems.

Find a strip with `[data-channel="i.0"]`, and in it the buttons `SEL` and `ON` and the sliders `Fader`, `Gain` or `Pan` by
role and name. EQ knobs are sliders with names like `Band 2 Gain`. Take a look at a failed test with
`pnpm exec playwright show-report`.

Logic and single components belong in Vitest tests. Use Playwright for touch, layout, several windows and the connection.

## Real mixer

Only when the user asks for it (see "Safety" in AGENTS.md). Start with reading, then change a channel
that the user has named.
