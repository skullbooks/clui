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
| `pnpm test:mixer` | Checks on the real mixer (`tools/**/*.mixer.ts`), through the guard. Only while the owner allows it |
| `pnpm real-mixer` | Guarded access to the real mixer for the app and scripts, see below |
| `pnpm lint` / `pnpm typecheck` | Static checks |

Run lint, typecheck, both kinds of tests and the build before you finish a change.

`VITE_MIXER_IP` sets a default mixer address. It is empty in `.env`, because this file is part of the published app, and set in
`.env.development.local` for the dev server of the owner. `pnpm real-mixer` and `pnpm test:mixer` use the same file. Never commit an address there. Without a default, the app asks. An address that is
entered in the app is stored in the browser (`localStorage`) and wins.

## Safety: the mixer may be live

The address of the dev server is a real mixer that can be connected to a PA, and it stores shows that are in use. Every `set…()`
call takes effect immediately, for everyone. Use the mock mixer for development and automated checks.

When a check needs the real mixer, never connect to it directly. Use `pnpm real-mixer` (a guarded proxy on
`ws://localhost:8098`) or `pnpm test:mixer`. The guard only allows changes while the show `CLUI` is loaded, and only saves
under names that start with `test-`. Loading the snapshot `Base` afterwards is not
enough, because mute group assignments are not part of it: use `remember()` and `restore()` of `TestClient`. The checks do not start while somebody
uses the mixer (player running, signal, or changes by others). `startGuardedProxy()` has the option `allowPlayerStop` for a script
that stops the player, only use it when the owner agreed for this time. Do not weaken any of this to get a check done.

Every push runs the checks on GitHub, `master` is published as the online version, and a tag creates a release: `docs/RELEASE.md`.
Push, merge and tag only when the owner asks for it.

The development plan with rules, milestones and decisions is `docs/PLAN.md`. Work on the branch `claude-dev`.

## Structure

```
public/                     logo.svg (the ring is the C, with "Ui" in it, the last red dot is the dot of the i), PNG copies of it for tablets, and icon.svg, bolder for the browser tab
src/index.tsx               creates the one SoundcraftUI instance
src/App.tsx                 connects, holds the UI state, switches between the three views
src/statics/config.ts       fader blocks, and the default layout (banks and user keys)
src/interfaces/states.ts    types for the layout, the modes and the shared AppState
src/utils/channelFinder.ts  channel ID -> library object (channel, preamp, EQ)
src/hooks/useObservable.ts  mixer value (RxJS) -> React state
src/ui/faderBlock.tsx       group of channel strips with a bank switch
src/ui/mixChannel.tsx       one channel strip: gain/pan knob, SEL, name, ON, fader
src/ui/system/              system view: shows, patch, names, recorder, settings (layouts, mixer address and MIDI controller)
src/ui/dialogs.tsx          dialogs to confirm something or to enter a name
src/ui/lockOverlay.tsx      blocks the touch screens of all linked windows
src/utils/showCommands.ts   commands for shows and snapshots that the library does not have
src/utils/patch.ts          sources and targets of the patch matrix
src/utils/configStore.ts    layouts saved by name, and as a file
src/utils/settings.ts       mixer address, and the known mixers with their names
src/utils/storage.ts        localStorage that components can follow
src/midi/mackie.ts          messages of the Mackie Control protocol, as pure functions
src/midi/midiAccess.ts      permission and list of the MIDI devices, also when one is plugged in later
src/midi/monitor.ts         list of the messages of a controller in words, shown by src/ui/system/controllerPanel.tsx
src/ui/channel/             channel view: channelView.tsx places one panel per section
src/hooks/useLinkedState.ts selected channel and mode, shared between linked windows
src/utils/layoutStore.ts    current layout of the user, `useLayout()` in components
src/ui/assignDialog.tsx     members of DCAs, sub groups and mute groups: pick the group, then toggle the channels
src/ui/pickers.tsx          dialogs of the setup: channel of a fader, function of a user key, bank name
src/ui/channelFader.tsx     ON, level and fader, of a channel or of a send
src/utils/sends.ts          paths and mute rules for sends on fader
src/utils/groups.ts         members of DCAs, sub groups and mute groups
src/utils/tapTempo.ts       tap tempo with the limits of the Soundcraft app
src/hooks/useDrag.ts        relative multi-touch dragging
src/hooks/useCurveGestures.ts   points in a graph: move with one finger, pinch with two
src/hooks/useMixerState.ts  values and actions that depend on several mixer values
src/hooks/useConnection.ts  connecting, online or lost
src/utils/muteState.ts      rules for mute, mute groups and VCAs, measured with the real mixer
src/utils/meters.ts         level, gain reduction and gate from the VU2 messages
src/utils/watchdogWebSocket.ts  notices a dead connection after 3 seconds
src/ui/vuMeter.tsx          meter of a strip (left and right for master, sub groups and FX), writes to the DOM without React
src/ui/userKey.tsx          user keys: mute group, tap tempo, copy and paste, go to FX, sends on fader or snapshot
src/utils/copyPaste.ts      settings of a channel in the browser: copy, paste parts of it, undo. Keys and dialog in src/ui/copyPasteKeys.tsx
src/ui/channelTransfer.tsx  source, target and short facts for dialogs that overwrite a channel
src/ui/connectionOverlay.tsx    locks the controls without connection, sets the mixer address
src/ui/gainKnob.tsx         gain of the patched preamp, used in both views
src/hooks/useParam.ts       read and write any mixer value by its path, also on linked channels
src/statics/channelFeatures.ts  what each channel type has (gate, sends, groups, ...)
src/utils/effects.ts        types and values of the FX (reverb, delay, chorus, room), shown by src/ui/channel/effectPanel.tsx
src/utils/dynamics.ts       gate and compressor values in dB, ms and ratio
src/utils/linkedPaths.ts    which values are the same on both sides of a stereo link
src/utils/stereoLink.ts     link and unlink a pair, and which values are copied to the other channel
src/components/             Knob, Fader, Button, ButtonGroup: own touch components, without mixer knowledge
src/clui.css                all styles, colours are variables at the top
tools/mock-mixer/           mock server and state dump of a real Ui24R
tools/mock-mixer/contract.ts    protocol test that the mock and the real mixer must pass
tools/real-mixer/           guard, proxy and checks for the real mixer
tools/release.sh            zip and notes of a release, also used by .github/workflows/release.yml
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
- The menu of the browser is switched off, except on the "CL Ui" logo.
- Controls never jump to the touched position. Touching the fader track does nothing, only the cap moves.
- All controls work at the same time with several fingers, e.g. mute while holding a fader.
- SEL selects the channel in all linked windows, but never switches the view of a window.
- ON button: green border and text when the channel is on, red when it is muted, blinking red when it is only muted by a
  mute group or VCA. Pressing it then opens the channel (`forceunmute`), like the Soundcraft app.
- No mode may move or cover the controls, e.g. by an additional line. A finger could be on them.
- Sends on fader: the "Sends" key can always be switched, and SEL always selects the channel for the channel view, too.
  While both are true, "Sends" is on and an AUX or FX is selected, the faders control the sends to this mix. With any other
  channel selected they control the main mix, and the key stays on. The strips are coloured, and the master fader controls
  the output of the mix. Strips without a send to it keep their normal function.
- The Ui24R has no send level to a sub group or DCA. With one of them selected, "Sends" highlights the members and dims
  the other channels. The faders stay the channel faders, because they are the level in the group.
- Colours of the sends in the channel view: AUX pre fader green, AUX post fader yellow, FX blue.
- Channel view: the first column has the same size for all channels, so that "<" and ">" stay below the finger. Otherwise
  a fast tap could hit a control of the next channel.
- Load, replace and delete always ask first. Mute group members are not part of a snapshot, "Save mute groups" saves them.
- "Assign" opens a dialog: first pick a DCA, sub group or mute group, then toggle its channels in a list.
- The space beside the faders is for the faders: no additional columns. Mute groups, tap tempo and so on are on the user
  keys, which the user can configure.
- The fader view and the channel view have their own user keys. "Setup", "Sends" and "Assign" are only in the fader view, but
  Setup changes the keys of both views, also in the other window. System > Settings has all keys, too. The system view has none.
- SEL is yellow in the fader view.
- EQ graph: one finger moves a band. Two fingers change the Q of the held band, or of the band between them. The de-esser is
  shown while it is on, and its point "D" can be moved, too.
- Copy & paste: name, patch, gain, 48V, fader, mute and groups are never copied. Paste shows source and target, lets the user choose
  the parts, and can be undone until the next paste.
- Dialogs that overwrite a channel show it as "source → target" with short lists instead of sentences.
- Linking a stereo pair always asks first. The labels of a pair are joined, and "∞" marks each side.
- Sends to a stereo AUX: the left knob is the pan, the right one the level. With sends on fader, the "Pan" option is the pan of the send.
- A user bank on the left can switch the bank on the right, too. The other banks on the left cannot.
- Mixers of former connections are kept in the browser, with an optional name. When one window connects to another mixer, all windows of the
  browser follow, so that linked windows never control two mixers.
- MIDI controllers: only the Mackie Control protocol, so that every controller with motor faders works. No messages for one device, no HUI, and no MIDI library.
- User keys that load a snapshot must be held, and only work while the show of the snapshot is loaded.

## Linked windows

"Open channel window" at the top right of the system view opens the channel view in a second window. Windows with the same `link` ID in the URL share
the selected channel and the mode by `BroadcastChannel`, so this works within one browser, not between devices. The layout is in `localStorage`
and is the same in all windows of the browser. The active bank is separate per window.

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
- An own copy is served by http. The online version (GitHub Pages) is https: Chrome from 147 on still allows `ws://` to an IP address of the local
  network or a `.local` name, after the user agreed. Tested with Chromium 160. Other host names and other browsers may be blocked.
- Web MIDI only exists on https and `http://localhost`, so a controller must be connected to the computer that serves the page. It is missing on `http://<IP>`.
  Browser tests use a controller without hardware, see `e2e/midi.spec.ts`.
- The app must work in any folder of a web server, so use no absolute paths like `/logo.png`.

## Known gaps

The next milestones and ideas for new functions are in `docs/PLAN.md`.

- Settings of the master and between a graphic and a parametric EQ cannot be copied.
- The compressor curve is measured with the real mixer (`getReductionDB()`) and differs from the drawing in the Soundcraft app,
  which is shown as a dotted line.
  Only the soft knee is an estimate.
- Delay notes with 3 s (2/1 at 40 BPM) gave no echo on the real mixer, up to 2 s they work.
- The EQ curve is calculated with standard formulas and may differ slightly from the mixer.
- Commands for whole shows (`SAVESHOW`, `CREATESHOW`, ...) and the recorder are taken from the source of the Soundcraft
  app, and only tested with the mock. The guard blocks them on the real mixer.
- No cues, no soundcheck, and no list of multitrack sessions.
- The number of faders, banks and user keys is fixed in `config.ts`.

## Skills

Task guides are in `.agents/skills/<name>/SKILL.md`. Read the matching one before you start:

- `run-clui`: start the app with the mock mixer and check a change in the browser
- `mixer-connection`: read or control mixer values, library API and protocol
- `clui-ui`: change the layout, or add controls and views

`.claude/skills/` only has symlinks to these, and `CLAUDE.md` imports this file. Edit the originals.
