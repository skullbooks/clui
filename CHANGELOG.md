# Changelog

The release notes on GitHub are the section of the version from this file.

## 1.0.1

Small improvements after the first use.

- The user keys FX 1 to 4 work in both directions: press the key of the selected FX again to go back to the channel you had before
- All ON buttons that are muted by a mute group or DCA blink together, also on two screens
- The gate state "OPEN" or "CLOSED" in the channel view is a bigger block of colour, so that you can see it from a distance
- System opens with the recorder instead of the shows
- System > Names: the DCAs start on their own line below the sub groups
- The logo is beside the name in the main bar

## 1.0.0

First release: a touch control surface for the Soundcraft Ui24R in the browser, with the workflow of a large console.

**Fader view**

- Two blocks of 8 faders with 8 banks each, 4 of them free for your own order, and a master fader that is always visible
- Every control works at the same time with several fingers, and never jumps to the touched position
- Meters before and after the fader, with gain reduction, gate and peak
- Sends on fader for AUX and FX, and display of the members of sub groups and DCAs
- User keys for mute groups, tap tempo, copy and paste, FX, sends and snapshots

**Channel view**

- Name, colour, gain, 48V, polarity, delay, patch, filters, gate, compressor, de-esser, parametric and graphic EQ, sends and groups on one page
- EQ graph with spectrum: move the bands with one finger, change the Q with two
- Settings of the four FX
- Copy and paste between channels, with undo
- Link and unlink stereo pairs, with pan to a stereo AUX
- Opens in a second window for a second touch screen, and follows the selected channel

**System view**

- Load, save, rename and delete shows and snapshots, always with a question first
- Patch, names, player and recorder
- Layouts saved by name or as a file
- Remembers the mixers of former connections, with names
- Lock against accidental touches

**Known limits**

- Commands for whole shows and the recorder are only tested with a simulated mixer
- No cues, no soundcheck, no list of multitrack sessions
- Tested with Chrome and firmware 3.5.8328
