# Development plan

Source: the feature list and test scenarios of the owner, and two pictures as a model: the surface of a Yamaha CL for
the fader view, and of an Allen & Heath iLive for the channel view. The folder `layout-ideen` with them is deleted. Work happens on the branch `claude-dev`.
Tick items here when they are done, and note decisions in the last section.

## Rules

1. **Real mixer:** Ui24R, address in `.env.development.local` (not committed), firmware 3.5.8328. It also holds real shows that must never be touched.
   Save, load, rename and delete only inside the show `CLUI`. The snapshot `Base` is the starting point: load it, never
   overwrite it. Tests save under their own names that start with `test-` and delete them afterwards.
2. This rule is enforced by code: all scripts and tests for the real mixer use one connection helper that rejects
   every show command for another show, and that refuses to write while another show than `CLUI` is loaded
   (`tools/real-mixer/`, start it with `pnpm real-mixer`).
   Settings, network, firmware and reset commands are always rejected.
3. **No backend:** the build is a folder of static files. Settings and layers are in `localStorage`, windows talk by
   `BroadcastChannel`. The mixer stays the single source of truth for everything that is audio.
4. Every feature gets unit tests for its logic and a Playwright test against the mock. What the mock does is
   first observed on the real mixer.
5. Never commit names of shows, channels or people from the real mixer. The repository only gets anonymous data.

## What the analysis found

| Topic | Result |
| --- | --- |
| Library | Covers faders, pan, mute, solo, sends, FX, EQ, delay, mute groups, shows (list, load, save), player, recorders, basic VU |
| Missing in the library | gate, compressor, de-esser, VCA, sub group and mute group assignment, patching, colours, gain reduction, RTA, create/rename/delete of shows and snapshots. All of it works with raw messages (`SETD`, `SETS`, `LOADSNAPSHOT^show^name`, ...) |
| Meters | `VU2` messages also contain gain reduction and gate state per channel, `RTA` the spectrum |
| RTA | There is one RTA for the whole mixer (`var.rta`). Showing it for a channel moves it for all other clients too |
| Mute | Measured, see `src/utils/muteState.ts`: `forceunmute` beats everything, also the channel's own mute. MUTE ALL affects every channel type. The mixer does not reset `forceunmute`, that is the job of the app |
| Snapshots | Do not contain mute group assignments and `safe`, these belong to the show. The system view must make that clear |
| VCA | A muted VCA mutes its channels, and VCAs can be in mute groups |
| Patching | `i.N.src` = `hw.N`, `li.N`, `none` ..., outputs in `hwoutaux`, `hwoutm`, `hwouthp`. Preamp gain belongs to the socket (`hw.N`), not to the channel |

## Milestones

Each milestone ends with a version that can be tried out, a short list of what to check, and all tests passing.

### 1. Solid base and live fader view

- [x] Guarded connection helper and `pnpm test:mixer`, which runs checks on the real mixer. Never part of `pnpm test`
- [x] Mock with meters, RTA, shows, snapshots and patching, compared with recordings of the real mixer
- [x] Mixer address can be set in the app and is stored in the browser (now it is fixed in the build)
- [x] Clear warning when the connection is lost, controls locked until the mixer state is back
- [x] Meter with peak, gate and compressor indication on each strip
- [x] Channel colour on each strip (the CUE button was removed again, see the decisions)
- [x] Mute logic corrected: channel, mute group, VCA, MUTE ALL, MUTE FX

Check: 8 faders at once, two windows, mute priorities, pulling the network cable.

### 2. Channel view

One page in the order of the iLive surface: preamp, gate, EQ, compressor, sends.

- [x] Name, colour, input meter, gain, phantom power, polarity, delay, patch, mute groups
- [x] Gate and compressor: LED knobs, curve, gain reduction meter
- [x] EQ with the live spectrum (RTA) behind the curve
- [x] AUX and FX sends with pre/post, assignment to VCA, sub group and mute groups
- [x] Suitable sections for AUX, FX, sub group, VCA and master

Not included: de-esser, and pan of the sends to a stereo AUX.
- [x] Gain reduction scale checked on the real mixer: 0.3 dB difference at ratios of 1.3, 2 and 4
- [x] Compressor curve on the real mixer, measured on 2026-12-29

Check: select in one window, edit in the other, and move another fader meanwhile.

### 3. Layers, sends on fader, groups and keys

- [x] Layers: assign any channel to any fader on the screen, name the banks. Same layers in all windows
- [x] Sends on fader for AUX and FX, clearly visible while active
- [x] Mute groups and VCAs: mute, and an assign dialog with a list of all channels
- [x] User keys: free assignment of mute groups, MUTE ALL, MUTE FX, tap tempo, sends on fader, snapshot load

Check: monitor mix with sends on fader, edit VCA and mute groups during a mix.

### 4. System view

- [x] Shows and snapshots: list, load, save, save as, rename, delete. Load and overwrite ask first
- [x] Input and output patching as a matrix, naming of all channels
- [x] App settings and layers: save by name in the browser, export and import as a file
- [x] Lock screen
- [x] Recorder and player: transport, time and track list
- [ ] Compare the commands for whole shows and the recorder with the real mixer. The mock follows the source of the
  Soundcraft app, and the guard blocks them on purpose, because the mixer has shows that are in use

Not included: cues, soundcheck, and sessions of the multitrack recorder.

Check: load an old snapshot, change, save as new, load old, load new, compare all values.

### 5. Ready for the stage

- [ ] All test scenarios as Playwright tests, and once on the real mixer
- [x] Check on the real mixer: sends on fader, assign, patch, tap tempo, left and right of the meters, and milestones 6 to 8. Not checked: slopes of the filters
- [X] Use on both touch screens: 8 fingers at once, two windows. The tests only simulate touch
- [x] Long use without problems: the owner has the app open with the real mixer all the time, so there is no separate two-hour run
- [x] Guide for hosting the static build and the two-screen setup: `docs/SETUP.md`
- [x] Checks, online version and releases with GitHub Actions: `docs/RELEASE.md`
- [X] Release 1.0.0: merge to `master` and tag, done by the owner

## Next milestones

Planned on 2026-12-29 from the open points of the owner and the ideas 1 and 2. Order: 6, 7, 8, then 5 (ready for the stage),
then 9. The FX settings of milestone 8 were done before milestone 7. Milestone 5 comes after the new functions, so that the long run and the checks on the real mixer include them.
Milestone 9 is not needed to mix a show. The rules above apply: tests for everything, and a stop for feedback after each one.

### 6. Fader view and channel view, small changes

Layout only, except for the slopes no new mixer values.

- [x] **Slope of HPF and LPF:** three small buttons 12, 24 and 36 dB/oct beside each knob. The EQ curve already follows the slope.
  The LPF only exists on inputs. AUX and master have no slope, the mixer does not offer it there
- [x] **Sends in the channel view:** ON and PRE/POST as smaller buttons side by side, in one line below the knob. The panels above
  get the free height
- [x] **Sidebar per view:** Sends, Assign and Setup only in the fader view. User keys in the fader and channel view, not in the
  system view
- [x] **Own user keys for the channel view:** a second set of 8 keys in the layout. Old saved layouts keep working, and get the
  default keys. The keys of both views are set in System > Settings, or directly while Setup is on in the fader view
- [x] **User keys FX 1 to 4:** each one jumps to the settings of its FX in the channel view
- [x] **Bank on the left switches the bank on the right:** each user bank of the left block can have a bank of the right block, "none" by
  default. Set with a button beside "Rename" in Setup. Pressing the left bank activates both, the right one can still be
  changed afterwards, and pressing the left one again brings it back

Check: set up a user bank with inputs on the left and the matching AUX or DCA bank on the right, and switch between two of them.

### 7. Stereo: link channels, pan to a stereo AUX

- [x] **Link and unlink** in the input section of the channel view, for inputs, line, player and AUX. The mixer has no link for
  FX and sub groups. Any two neighbours can be linked, also 2+3. The selected channel is the left one
- [x] Dialog before linking, with both names: the right channel gets all settings of the left one. Name, colour, patch, gain, 48V
  and polarity stay. The delay is copied like in the Soundcraft app, but can be changed for each side afterwards. As in the Soundcraft app the pair is panned hard left and right, also in the AUX sends
- [x] Dialog before unlinking: both keep their settings and their pan, the pan of the AUX sends goes to the centre
- [x] Linked strips show that they belong together, without changing the layout
- [x] **Pan to a stereo AUX:** both sends of a linked AUX pair have the same level, so the left knob becomes the pan and the right
  one the level, like on a Yamaha CL. The same with sends on fader: the strips show the pan of the send at the "Pan" option

Technical: `stereoIndex` 0 (left), 1 (right), -1 (not linked). `src/utils/linkedPaths.ts` already writes to both sides.

Check: link two channels and an AUX pair, make a stereo in-ear mix, unlink again.

### 8. FX settings, copy and paste, de-esser

- [x] **FX settings** (done first, the owner needs them): a panel in the channel view of the 4 FX, right of the input section. The EQ gets narrower there
  - Effect type, only what the mixer allows: FX 1 reverb, FX 2 reverb or delay, FX 3 delay or chorus, FX 4 room or delay.
    A change asks first, because it resets the settings of the effect
  - Reverb and room: time, HF damping, bass, LPF, HPF, pre-delay
  - Delay: time in ms or as a note value (1/4, 1/8, ...), feedback, LPF, tempo and tap
  - Chorus: detune, density, LPF
- [x] **Copy and paste:** two new functions for user keys, and the first two default keys of the channel view
  - Copy keeps the settings of the selected channel in the browser, also for the second window
  - Paste shows source and target, and buttons for the parts: EQ, gate, compressor, de-esser, AUX sends, FX sends. EQ, gate and compressor are
    selected by default. Parts that the target does not have are not offered
  - Never copied: name, patch, gain, 48V, fader, mute and groups
  - "Undo paste" until the next paste, because a wrong target is a bad surprise during a show
- [x] **De-esser:** on, frequency (2 to 15 kHz), threshold and ratio, as another column beside the EQ bands. Only on inputs,
  other channels have none

Technical: `f.N.fxtype`, `f.N.par1` to `par6` (6 is the pre-delay), `f.N.bpm`, `i.N.deesser.*`. The scales are taken from the
source of the Soundcraft app and are compared with the real mixer.

The delay times are checked with the real mixer, reverb times and frequencies are not. The presets of the Soundcraft app ("Cathedral", ...) are not included.

Check: change reverb time and delay time while the singer is on, copy the EQ from one tom to the others, undo it.

### 9. Recorder, soundcheck, cues

- [ ] **Multitrack sessions:** list, select, rename, delete (asks first)
- [ ] **Soundcheck:** a key in the recorder page that plays the recording through the channels. It asks first and stays clearly
  visible while it is on, because the microphones are off then
- [ ] **Cues:** list, load, save, rename, delete in the shows page, and as a user key. First find out on the real mixer what a
  cue contains compared with a snapshot. If it adds nothing, leave it out

Needs a USB drive with a test recording in the mixer. The guard must learn the commands first, and must keep existing sessions safe.

Check: record a short session, play it through the channels with soundcheck, back to the microphones.

### Checks that need the owner

Part of milestone 5.

- [x] Compressor curve: measured with narrow noise through SUB 1. The mixer divides the amplitude above the threshold by the ratio, not the dB.
  The reduction is never larger than the ratio itself (2:1 = 6 dB). The app now shows the measured curve
  Checked again on 2026-12-29 with a fixed threshold of -50 dB and a rising input, because the curve looks wrong at first: from -31 to
  -8 dB at the input, the output rises by 19 dB at 2:1 (a normal compressor: 11.5 dB) and stays at -49.4 dB at ∞:1. Attack and
  release make no difference
- [ ] Commands for whole shows and the recorder: a separate OK, the guard blocks them now
- [x] Linking and unlinking with the app on the real mixer. The pan to a stereo AUX works, and has no effect without a link
- [x] De-esser: cuts at the shown frequency, more with a lower threshold and a higher ratio
- [x] Patch, assign, tap tempo, sends on fader, copy and paste with the app on the real mixer
- [x] Delay: the note 1/1 is one beat. The time knob shows the resulting time in ms
- [x] Left and right of the master meter: follows the two sides of the player (2026-12-29, only reading)

## Improvements

### Set 1.0.1

- [ ] FX User Keys -> untoggle them selects the last selected before toggle them
- [ ] Update RELEASE.md - The claude-dev branch was just for the initial coding. we should have feature branches and PRs.
- [ ] Blinking of Mute/On buttons should be in sync
- [ ] System -> Names: The Groups and the DCAs should be have their own line. so just break after the 6 groups
- [ ] The Main Bar should also hold a small Logo next to the Name CL Ui
- [ ] When opening "System" we should directly open Recorder or Settings, not Shows
- [ ] Gate State (Open Closing Closed)

### Set 1.1.0

- [ ] Browser Midi Support
  https://security.snyk.io/package/npm/webmidi
  https://webmidijs.org/docs/getting-started/basics/
  https://www.npmjs.com/package/jzz
  https://support.soundtrap.com/hc/en-us/articles/18337565817746-How-to-Enable-MIDI-Access-on-Chrome-for-Soundtrap

- [ ] HUI 
  https://github.com/Bannsaenger/ioBroker.x-touch
  https://github.com/mo-thunderz/dawcontroller
  https://github.com/bjoluc/cubase-mcu-midiremote/blob/main/src/midi/index.ts

- [ ] Connect my Asparion D700

Steps, the owner tests each one with the D700:

- [x] 1. Access to MIDI, list of the devices, list of everything a controller sends, and a test of its faders, keys and display. No effect on the mixer yet
- [ ] 2. Motor faders, ON, SEL and banks in both directions. A fader never moves while it is touched. The first unit follows the left block,
  a second one the right block
- [ ] 3. Names, levels and meters on the controller
- [ ] 4. Encoders (gain or pan, the same as in the fader view) and user keys

Rules: without a connection to the mixer the controller does nothing, "Lock" also locks it, and only the window with the faders is controlled by it.

## Ideas

Not planned yet. FX settings, and copy and paste are in milestone 8.

1. "Safe" per channel, so that loading a snapshot does not change it
2. Channel presets in the browser, e.g. "Kick" or "Vocal". Can use the copy and paste of milestone 8
3. Undo for the last change, e.g. after a double tap has reset a knob

## Test scenarios

| Scenario | Milestone |
| --- | --- |
| Move faders with 8 touch points | 1 |
| Two windows: select and edit, and move another fader meanwhile | 1, 2 |
| Mute group, VCA mute and channel mute: what wins when | 1 |
| Sends on fader | 3 |
| Edit VCA groups | 3 |
| Edit mute groups and mute | 3 |
| Load old, change, save new, load old, load new | 4 |

## Assumptions

Used unless the owner says otherwise:

- "Tab Delay" is tap tempo for the delay effects.
- "Lock console" locks the touch screen of all linked windows against accidental touches. It is no password protection.
- Layers and keys are stored per browser, and moved to another computer by export and import.
- The player and recorder come last, because of the question mark in the list.
- Interface language is English, as now.

## Decisions

- 2026-12-28: Tests may change everything on the real mixer while the show `CLUI` is loaded, including phantom power.
  Load the snapshot `Base` again afterwards.
- 2026-12-28: Work stops after each milestone for feedback of the owner. No questions in between.
- 2026-12-28: ON on a channel that is muted by a mute group or VCA opens the channel (`forceunmute`), as in the original app.
- 2026-12-28: Sends on fader: a mode key plus SEL on the AUX or FX (Yamaha CL), and mixes can also be put on user keys.
- 2026-12-28: No CUE buttons, because the headphone outputs of the mixer are not used for soloing.
- 2026-12-28: Meters show both levels in one bar like the Soundcraft app: grey-blue before the fader, green, yellow and red
  after it. They are in the upper quarter of the fader.
- 2026-12-28: Master, sub groups and FX have separate meters for left and right. Inputs, line, player and AUX have one strip per side.
- 2026-12-28: The 8 user keys switch the 6 mute groups, MUTE FX and MUTE ALL until they can be assigned (milestone 3).
- 2026-12-28: The spectrum (RTA) is switched on by hand, because it changes for all clients. Then it follows the selection.
- 2026-12-28: 48V must be held for a moment. Double tap on a knob or a band of the graphic EQ sets it to its neutral value.
- 2026-12-28: Setup of faders, user keys and bank names is done on the screen ("Setup"), and stored in the browser.
- 2026-12-28: 8 banks per block, the last 4 are empty for the user. 8 user keys are enough.
- 2026-12-28: Colours of the sends in the channel view: AUX pre fader green, AUX post fader yellow, FX blue.
- 2026-12-28: A drag ends when the fader gets another function, so that no send jumps to the level of the channel.
- 2026-12-28: "New" creates an empty show, but does not load it like the Soundcraft app does, so the mix stays as it is.
- 2026-12-28: The patch matrix is locked until "Edit" is pressed, and has an undo. A wrong tap would cut a channel.
- 2026-12-28: "Lock" covers all linked windows, meters stay visible. It is released by holding a button, without password.
- 2026-12-28: No extra line or column for modes and groups. "Sends" can always be switched,
  and shows the mix of the selected AUX, FX, sub group or DCA. "Assign" opens
  a dialog to pick a DCA, sub group or mute group, and then its channels. The user keys start with the mute groups and tap tempo.
- 2026-12-28: Input section of the channel view in two columns: 48V, polarity, pan and delay on the left, ON and fader on
  the right, below a big gain knob over both columns. "<" and ">" below step through all channels in the order of the channel picker, and stop at both ends.
- 2026-12-29: Only the 4 user banks on the left can switch the bank on the right.
- 2026-12-29: Default user keys of the channel view: Copy, Paste, FX 1 to 4, Mute ALL, tap tempo.
  They are set in System > Settings.
- 2026-12-29: The space between two sends is much bigger than inside of one, and there is a space between the banks of the
  mixer and the user banks.
- 2026-12-29: MIT license. The published app has no mixer address, it asks for it. Mixers of former connections are remembered in the browser and can
  get a name in System > Settings. Changing the mixer changes all windows.
- 2026-12-29: No two-hour run, the owner uses the app with the real mixer all the time. Version 1.0.0 comes before milestone 9.
- 2026-12-29: The gain reduction bar goes to 60 dB instead of 20 dB, with more space for small values. The LEDs go to 45 dB.
- 2026-12-29: The compressor graph shows the measured curve as a line, and the normal curve of the ratio thin and dotted.
- 2026-12-29: The gate and compressor graphs have labels in dB: output -60, -20, -10 and 0 on the left, input -60, -20 and 0 at the bottom.
- 2026-12-29: The menu of the browser is switched off, except on the "CL Ui" logo.
- 2026-12-29: The EQ graph shows the de-esser while it is on. Two fingers change the Q of the held band, or of the band between them.
- 2026-12-29: SEL is yellow in the fader view. Dialogs that overwrite a channel are short: source, target, what is overwritten, what stays.
- 2026-12-29: The user keys of the channel view can also be changed while Setup is on in the fader view.
- 2026-12-29: Stereo AUX: the left send knob becomes the pan, the right one stays the level (milestone 7).
- 2026-12-29: Sends, Assign and Setup are only in the fader view, and the system view has no user keys.
- 2027-01-02: MIDI controllers: only Mackie Control (the D700 has a preset for it), no HUI, no messages for one device, and no library, because the browser has all that is needed.
- 2026-12-28: The master block has one fader. The channel window is opened from the system view.
