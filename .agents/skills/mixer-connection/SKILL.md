---
name: mixer-connection
description: Read or control Soundcraft Ui24R values through soundcraft-ui-connection. Use when adding mixer functions (sends, EQ, solo, mute groups, FX, VU, shows), working with raw protocol messages, or updating the library.
---

# Working with the mixer

Library docs: https://fmalcher.github.io/soundcraft-ui/. The exact API of the installed version is in
`node_modules/soundcraft-ui-connection/**/*.d.ts`. Check there before you write raw messages.

## API

Methods count from 1, IDs in clui and in the protocol from 0.

| Access | Meaning |
| --- | --- |
| `mixer.master` | Master bus: fader, pan, dim. It has no mute |
| `mixer.master.input(n)`, `.line .player .fx .sub .aux .vca` | Channel on the master bus |
| `mixer.aux(b).input(n)`, `mixer.fx(b).input(n)` | Send from a channel to AUX or FX bus `b` |
| `mixer.hw(n)` | Preamp: gain, phantom power |
| `channel.eq` | `band(1..4)`, `hpf`, `lpf` (inputs only), `bypass$` |

- `xyz$` observables emit the current value on subscription, once the mixer has sent it.
- Faders, gain and pan are linear from 0 to 1. Most have a `DB` variant.
- On/off values are booleans.
- Objects are cached by the library, so calling `mixer.master.input(1)` on every render is fine.
- Writes go to stereo-linked channels too. Do not add that in clui.

## Pitfalls

- `channel.eq` throws for AUX and VCA channels, and the master has none. Use `getEqById()`.
- `eq.lpf` throws for everything except inputs.
- `frequency$` and `q$` are in Hz and Q. Knob positions need `frequencyToFaderValue()` / `qToFaderValue()`.
- Call `connect()` once. Reconnecting is done by the library.
- `status$` does not replay: subscribe before `connect()`.

## Values the library does not support

All state is a flat list of paths, e.g. `i.0.eq.b1.freq`. Search `tools/mock-mixer/state-ui24r.json`
for the path, then:

```ts
const [threshold, setThreshold] = useParam(mixer, `${channelId}.gate.thresh`, 0)
const [bypass, toggleBypass] = useSwitch(mixer, `${channelId}.gate.bypass`)
```

These also write to the other side of a stereo link, which `mixer.conn.setd()` does not. Conversions to dB or ms are in the
original app (search for `VtoTHRESH` and similar in its source). The spectrum uses `var.rta`, which is shared by all clients.

## Finding out how the mixer behaves

1. Search the original app: `curl http://<mixer>/mixer.html` has the whole source inline. Many rules (mute groups, solo,
   linked channels) are code of the client, not of the mixer.
2. Try it on the mixer through the guard, see "Safety" in `AGENTS.md`. `TestClient` in `tools/mock-mixer/contract.ts` shows
   the raw messages. An open preamp has enough noise to measure levels: `hw.0.gain` to 1, then read the meters.
   Wait 1.3 s after a change, because reverb needs time to fade. `dyn.outgain` = 1 makes the noise 48 dB louder. The compressor
   of a channel is before its EQ. `tools/real-mixer/functions.mixer.ts` has examples for levels, spectrum and echo times.
3. Add what you found to the mock, and to `contract.ts` or a `*.mixer.ts` test, so that both stay the same.

| Topic | Behaviour |
| --- | --- |
| Changes | Go to all clients except the sender |
| `SAVESNAPSHOT^show^name` | Answer: `UPDATE_SHOWS` and the new `var.currentSnapshot` |
| `LOADSNAPSHOT^show^name` | Only sends the values that differ from the current state |
| Not in a snapshot | Mute group assignments (`mgmask`), `safe` and settings. Channels with `safe` = 1 are not changed by loading one |
| `RENAMESNAPSHOT^show^old^show^new` | The show is there twice. Wrong arguments are ignored without an error |
| `RTA` | About 30 messages per second, also without a signal |
| `VU2` | Only when a level changes |

## Updating the library

Read the breaking changes in its CHANGELOG first, then run typecheck, tests and the `run-clui` check.

## Shows, playlists and patching

- The library requests the show list only once. Use `useShows()`, which does it again when the mixer sends `UPDATE_SHOWS`.
- Commands that the library does not have are in `src/utils/showCommands.ts`: `CREATESHOW^name`, `RENAMESHOW^old^new`,
  `RENAMESNAPSHOT^show^old^show^new`, `SAVESHOW^show` (mute group members and safe channels). After renaming the loaded show
  or snapshot, the client has to set `var.currentShow` or `var.currentSnapshot`.
- Errors arrive as `MSG^$ERR_<command>`. Names that start with `*` belong to the mixer. Replace `^` in names (`cleanName()`).
- The reply to `MEDIA_GET_PLISTS` is `PLISTS^...`, and to `MEDIA_GET_PLIST_TRACKS^list` it is `PLIST_TRACKS^list^...`.
- Patching sets the source on the target: `i.0.src` = `hw.4`, `hwoutaux.0.src` = `m.0`, or `none`. The Soundcraft app does not
  allow it while the multitrack recorder is running.
