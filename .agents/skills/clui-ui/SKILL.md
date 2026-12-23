---
name: clui-ui
description: Change the clui user interface. Use when editing the fader layout or banks, adding a control to the channel strip or the channel view, adding a view, or styling components.
---

# Changing the UI

## Layout and banks

Edit `src/statics/config.ts`. `mixerUiConfig.faderBlocks` defines the blocks from left to right,
`userUiConfig.faderBlocks[identifier].banks` the channels in each bank. `bankCount` must not be larger
than the number of banks. Unused slots stay empty. The main sidebar is placed left of a last block of type `master`.

## Adding a control

```tsx
const solo = useObservable(channel.solo$, false);
<Button type={solo ? 'primary' : 'default'} onClick={() => channel.setSolo(!solo)}>SOLO</Button>
```

- Read with `useObservable(source$, initial)`. Pass `undefined` as source if the channel does not have the value.
- Do not subscribe in render, and do not keep a second copy of the value in `useState`.
- `useObservable` keeps the last value when the source changes. Give a component that can switch to
  another channel a `key` with the channel ID, like in `faderBlock.tsx`.
- `channel` can be a `MasterBus`. Check with `'mute$' in channel` before using something it does not have.
- Add a test to `src/App.test.tsx` that checks the message sent to the mixer.

## Conventions

- Touch first: large targets, nothing that needs hover, right click or a keyboard.
- Colours come from the antd theme (`theme.useToken()`), so that dark mode works.
- Labels in the collapsed sidebar menus must be strings. antd shows nothing for numbers.
- `clui.css` depends on antd class names (`.ant-space-item`, `.ant-slider-handle`). Compare screenshots
  after an antd update.
- Use `LedKnob` for new knobs in the channel view. The PrimeReact `Knob` jumps to the touched position.
- Use `useDrag` for everything that can be dragged. It needs `touch-action: none`, which has no effect on elements
  inside of an `<svg>`: set it on the `<svg>` itself. Test with touch events, a mouse does not show this problem.
- The page is served by http, so `crypto.randomUUID()` and other secure context APIs are not available.

For behaviour questions, follow the Yamaha CL / A&H dLive workflow: select a channel, then edit it.
