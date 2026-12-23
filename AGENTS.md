# clui

Touch-friendly web UI for a Soundcraft Ui24R digital mixer. The workflow is modelled on a Yamaha CL
or Allen & Heath dLive console instead of Soundcraft's own web app. It is used in one or two browser
windows at the same time. There is no backend: each browser connects directly to the mixer by websocket.

Stack: React 19, TypeScript, Vite, antd 6, PrimeReact 10 (only `Knob`), styled-components, RxJS and
[`soundcraft-ui-connection`](https://fmalcher.github.io/soundcraft-ui/) for the mixer protocol.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm start` | Dev server on port 3000, reachable from the network |
| `pnpm mock-mixer` | Simulated Ui24R on `ws://localhost:8088`, no hardware needed |
| `pnpm build` | Type check and production build to `build/` |
| `pnpm test` / `pnpm lint` / `pnpm typecheck` | Checks. Run all three and the build before you finish a change |

`VITE_MIXER_IP` sets the mixer address (default in `.env`, personal override in `.env.local`).

## Safety: the mixer may be live

The default address is a real mixer that can be connected to a PA. Every `set…()` call takes effect
immediately, for everyone. Use the mock mixer for development and automated checks, and only connect
to the real one when the user asks for it.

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
src/ui/eqControl.tsx        parametric EQ display
src/components/             display elements without mixer knowledge
tools/mock-mixer/           mock server and state dump of a real Ui24R
```

Data flow: config lists channel IDs -> `channelFinder` returns the library object -> components read it
with `useObservable(channel.xyz$)` and write with `channel.setXyz()`. The mixer is the single source of
truth. Do not copy mixer values into other React state.

Channel IDs are the zero-based ones of the mixer protocol: `i.0` input 1, `l` line, `p` player,
`f` FX return, `s` sub group, `a` AUX, `v` VCA, and `m` for the master (no index). `null` is an empty slot.

## Constraints

- Use pnpm, never npm or yarn. `pnpm-workspace.yaml` blocks every version that is younger than 7 days, to avoid
  compromised releases. If an install fails because of that, use an older version. Do not lower or bypass the
  limit, and only add a `minimumReleaseAgeExclude` entry when the user agrees.
- Commit `pnpm-lock.yaml`, and install with `pnpm install --frozen-lockfile` in CI.
- Stay on PrimeReact 10 (MIT). Version 11 needs a licence key and has a different Knob API.
- Stay on TypeScript 6.0 until `typescript-eslint` supports 7.
- Use `soundcraft-ui-connection` from npm. The old fork (`skullbooks/soundcraft-ui`) only added the
  parametric EQ, which is included since 7.1.0.
- Serve the app by http. Browsers block `ws://` connections from https pages.

## Known gaps

- The EQ view only displays values, and its labels are placeholders ("Knob 1").
- Custom keys only log to the console.
- The layout in `config.ts` is hard-coded. View, bank and selected channel are separate per window.
- The ON button is lit when a channel is muted. On a Yamaha console it is lit when the channel is on.
- There is no indication in the UI when the mixer connection is lost.

## Skills

Task guides are in `.agents/skills/<name>/SKILL.md`. Read the matching one before you start:

- `run-clui`: start the app with the mock mixer and check a change in the browser
- `mixer-connection`: read or control mixer values, library API and protocol
- `clui-ui`: change the layout, or add controls and views

`.claude/skills/` only has symlinks to these, and `CLAUDE.md` imports this file. Edit the originals.
