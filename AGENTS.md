# clui

Touch-friendly web UI for a Soundcraft Ui24R digital mixer. The workflow is modelled on a Yamaha CL
or Allen & Heath dLive console instead of Soundcraft's own web app. It is used in one or two browser
windows at the same time, typically on two 22 inch touch screens during live shows. There is no backend: each browser connects directly to the mixer by websocket.

Stack: React 19, TypeScript, Vite, RxJS, plain CSS with own components, and
[`soundcraft-ui-connection`](https://fmalcher.github.io/soundcraft-ui/) for the mixer protocol.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm start` | Dev server on port 5200, reachable from the network |
| `pnpm mock-mixer` | Simulated Ui24R on `ws://localhost:8088`, no hardware needed |
| `pnpm build` | Type check and production build to `build/` |
| `pnpm test` | Unit and component tests with Vitest (`src/**/*.test.ts(x)`), `pnpm test:watch` while working |
| `pnpm test:e2e` | Browser tests with Playwright (`e2e/*.spec.ts`), including multi-touch |
| `pnpm test:e2e:install` | Installs the browser for Playwright, needed once per (rebuilt) container |
| `pnpm lint` / `pnpm typecheck` | Static checks |

Run lint, typecheck, both kinds of tests and the build before you finish a change.

`VITE_MIXER_IP` sets the mixer address (default in `.env`, personal override in `.env.local`).

## Safety: the mixer may be live

The default address is a real mixer that can be connected to a PA. Every `set…()` call takes effect
immediately, for everyone. Use the mock mixer for development and automated checks, and only connect
to the real one when the user asks for it.

The real mixer (192.168.101.196) also stores shows that are in use. Save, load, rename or delete only inside the show
`CLUI`, and never overwrite its snapshot `Base`. The development plan with all rules and milestones is `docs/PLAN.md`.

## Structure

```
src/index.tsx               creates the one SoundcraftUI instance
src/App.tsx                 connects, holds the UI state, switches between the two views
src/statics/config.ts       layout: mixerUiConfig (blocks, sizes), userUiConfig (channels per bank)
src/interfaces/states.ts    types for the config and the shared AppState
src/utils/channelFinder.ts  channel ID -> library object (channel, preamp, EQ)
src/hooks/useObservable.ts  mixer value (RxJS) -> React state
src/ui/faderBlock.tsx       group of channel strips with a bank switch
src/ui/mixChannel.tsx       one channel strip: gain/pan knob, SEL, name, ON, fader
src/ui/soloChannel.tsx      "Channel" view of the selected channel
src/ui/eqControl.tsx        parametric EQ: LED knobs per band, filters, EQ ON
src/ui/eqCurve.tsx          frequency response with a touch point per band
src/hooks/useLinkedSelection.ts  selected channel, shared between linked windows
src/hooks/useDrag.ts        relative multi-touch dragging
src/hooks/useMute.ts        mute state including mute groups and VCAs
src/ui/gainKnob.tsx         preamp gain, used in both views
src/components/             Knob, Fader, Button, ButtonGroup: own touch components, without mixer knowledge
src/clui.css                all styles, colours are variables at the top
tools/mock-mixer/           mock server and state dump of a real Ui24R
e2e/                        browser tests, fixtures.ts provides the mock mixer and touch input
```

Data flow: config lists channel IDs -> `channelFinder` returns the library object -> components read it
with `useObservable(channel.xyz$)` and write with `channel.setXyz()`. The mixer is the single source of
truth. Do not copy mixer values into other React state.

Channel IDs are the zero-based ones of the mixer protocol: `i.0` input 1, `l` line, `p` player,
`f` FX return, `s` sub group, `a` AUX, `v` VCA, and `m` for the master (no index). `null` is an empty slot.

## Design decisions of the owner

- Fader view: like a Yamaha CL. Keep the current layout.
- Channel view: like the knobs and LEDs of an Allen & Heath dLive, plus graphical elements like the EQ curve.
- Dark look only.
- Controls never jump to the touched position. Touching the fader track does nothing, only the cap moves.
- All controls work at the same time with several fingers, e.g. mute while holding a fader.
- SEL selects the channel in all linked windows, but never switches the view of a window.
- ON button: red when the channel is muted, blinking red when it is only muted by a mute group or VCA.
- Planned: "sends on fader" to control the AUX mixes with the main faders.

## Linked windows

The "2nd" button opens the channel view in a second window. Windows with the same `link` ID in the URL share
the selected channel by `BroadcastChannel`, so this works within one browser, not between devices.

## Constraints

- Use pnpm, never npm or yarn. `pnpm-workspace.yaml` blocks every version that is younger than 7 days, to avoid
  compromised releases. If an install fails because of that, use an older version. Do not lower or bypass the
  limit, and only add a `minimumReleaseAgeExclude` entry when the user agrees.
- Commit `pnpm-lock.yaml`, and install with `pnpm install --frozen-lockfile` in CI.
- No UI library. antd and PrimeReact were removed on purpose: their controls jump to the touched position or ignore
  a second finger. Build on `src/components/` instead, and ask the user before adding a runtime dependency.
- Stay on TypeScript 6.0 until `typescript-eslint` supports 7.
- Use `soundcraft-ui-connection` from npm. The old fork (`skullbooks/soundcraft-ui`) only added the
  parametric EQ, which is included since 7.1.0.
- Serve the app by http. Browsers block `ws://` connections from https pages.

## Known gaps

- The channel view only has gain and EQ. Gate, compressor and sends are missing.
- `src/utils/muteState.ts`: which channels MUTE ALL and MUTE FX affect is an assumption, not checked with a real mixer.
- The EQ curve is calculated with standard formulas and may differ slightly from the mixer.
- Custom keys only log to the console.
- The layout in `config.ts` is hard-coded. View and bank are separate per window.
- There is no indication in the UI when the mixer connection is lost.

## Skills

Task guides are in `.agents/skills/<name>/SKILL.md`. Read the matching one before you start:

- `run-clui`: start the app with the mock mixer and check a change in the browser
- `mixer-connection`: read or control mixer values, library API and protocol
- `clui-ui`: change the layout, or add controls and views

`.claude/skills/` only has symlinks to these, and `CLAUDE.md` imports this file. Edit the originals.
