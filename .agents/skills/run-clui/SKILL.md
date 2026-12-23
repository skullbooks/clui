---
name: run-clui
description: Start clui against the mock mixer and verify a change in a browser. Use when asked to run, demo, screenshot or manually test the app, or to debug connection problems.
---

# Run and check clui

1. Start the mock mixer: `pnpm mock-mixer` (other port: `pnpm mock-mixer 9000`)
2. In a second process: `VITE_MIXER_IP=localhost:8088 pnpm start`
3. Open http://localhost:3000

`localhost` is resolved by the browser. To test from a tablet, use the IP of the development machine
in `VITE_MIXER_IP`. In a dev container, port 8088 must also be forwarded.

## What to check

- The mock prints every `SETD`/`SETS` it receives. That is the quickest proof that a control works.
  `unknown path` means that a real Ui24R does not have this value: usually a wrong path or index.
- Open two windows and move a control in one. The other one must follow.
- The browser console should have no warnings. antd reports deprecated props there.
- `window.mixer` is the `SoundcraftUI` instance, e.g. `mixer.master.input(1).setFaderLevelDB(-10)`.

The mock keeps changes until it is restarted. It has no VU meters, players or shows.

## Automated browser check

Playwright is not a project dependency. Install it outside of the repo if you need it. Faders have the class
`<channelId>-channelFader`, buttons `<channelId>-selectBtn` and `<channelId>-muteBtn`. The dots in the ID
need escaping, `[class~="i.0-channelFader"]` avoids that.

## Real mixer

Only when the user asks for it (see "Safety" in AGENTS.md). Start with reading, then change a channel
that the user has named.
