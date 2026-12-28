---
name: clui-ui
description: Change the clui user interface. Use when editing the fader layout or banks, adding a control to the channel strip or the channel view, adding a view, or styling components.
---

# Changing the UI

## Layout and banks

Users change banks and user keys in the app ("Setup"). `src/statics/config.ts` has the default: `mixerUiConfig.faderBlocks`
defines the blocks from left to right, `defaultLayout` the banks of each block and the user keys. The main sidebar is
placed left of a last block of type `master`.

`parseLayout()` in `src/utils/layoutStore.ts` checks everything that comes from `localStorage`, and takes the default for
what is missing or wrong. Extend it, its test and `UserKeyPicker` when you add a function for user keys (`UserKeyAction`).

## Modes

`appState.mode` changes what faders or SEL buttons do. It is the same in all linked windows. The key of a mode must be
lit while it is active. A mode must not move the controls. When a control gets another target, give it another `key`: a finger that is still on it would otherwise
send the old value to the new target.

## Adding a control

```tsx
const solo = useObservable(channel.solo$, false);
<Button lit={solo} color='yellow' onPress={() => channel.setSolo(!solo)}>SOLO</Button>
```

- Read with `useObservable(source$, initial)`. Pass `undefined` as source if the channel does not have the value.
- Do not subscribe in render, and do not keep a second copy of the value in `useState`.
- `useObservable` keeps the last value when the source changes. Give a component that can switch to
  another channel a `key` with the channel ID, like in `faderBlock.tsx`.
- `channel` can be a `MasterBus`. Check with `'mute$' in channel` before using something it does not have.
- Add a test to `src/App.test.tsx` that checks the message sent to the mixer.

## Components

Use the ones in `src/components/`. They know nothing about the mixer and get plain values and callbacks.

- `Knob`: value from 0 to 1, plus a formatted text. `leds` selects how the ring shows the value
  (see `src/utils/knobLeds.ts`: gain `center`, frequency `point`, Q `width`, HPF `fill`, LPF `fillFromTop`), `resetValue` for double tap,
  `small` for the channel strip.
- `Fader`: only the cap can be dragged.
- `Button`: LED button with `lit`, `color`, `blink`. `hold` for functions that can do harm, `immediate` when the time matters.
  Uses `onPress`, not `onClick`: browsers send no click while another
  finger is on the screen.
- `ButtonGroup`: column of buttons with a title, for banks, views and modes.

## Conventions

- Touch first: at least 48 px (`--touch-size`), nothing that needs hover, right click or a keyboard.
- Use `useDrag` for everything else that can be dragged. It needs `touch-action: none`, which has no effect on elements
  inside of an `<svg>`: set it on the `<svg>` itself.
- Colours are CSS variables in `src/clui.css`. There is only a dark look.
- For text fields and dialogs use the native `<input>` and `<dialog>`.
- The page is served by http, so `crypto.randomUUID()` and other secure context APIs are not available.

For behaviour questions, follow the Yamaha CL / A&H dLive workflow: select a channel, then edit it.
