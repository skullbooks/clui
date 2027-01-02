# Set up clui

clui is a web page. It needs no installation and no server program, the browser talks directly to the mixer. The computer
or tablet must be in the same network as the mixer. Use Chrome, or another browser that is based on it.

**Every change takes effect on the mixer immediately, for everyone who is connected.** Try it for the first time without an audience.

## Which way to start it

| | Online version | Own copy |
| --- | --- | --- |
| Address | https://skullbooks.github.io/clui/ | for example `http://localhost:8080` |
| Good for | a quick look, rehearsals | shows |
| Internet | needed each time the page loads | not needed |
| Version | the latest one | stays until you replace it |

### Online version

1. Open the page. Chrome 147 or newer asks if the page may access devices in your local network. Allow it, otherwise the browser
   blocks the connection to the mixer.
2. Enter the IP address of the mixer. It must be the number, for example `192.168.1.50`. A name only works if it ends with `.local`.

If you blocked the access by accident: click on the icon to the left of the address in the browser, and allow the local network there.

### Own copy

1. Download `clui-<version>.zip` from the [releases](https://github.com/skullbooks/clui/releases) and unpack it.
2. Start a web server in the unpacked folder. A double click on `index.html` does not work, the page stays empty. Three simple ways:

   ```bash
   python3 -m http.server 8080          # Windows: py -m http.server 8080
   ```

   ```bash
   docker run -d --restart unless-stopped -p 8080:80 -v "$PWD":/usr/share/nginx/html:ro nginx:alpine
   ```

   ```bash
   npx serve -l 8080                    # needs Node.js
   ```

   Any other web server works too, for example on a NAS or a Raspberry Pi.
3. Open `http://localhost:8080` on the same computer, or `http://<IP of the computer>:8080` on the others.
4. Enter the IP address of the mixer.

The browser remembers the address, and every mixer it was connected to. The arrow beside the address shows them.

Use `http`, not `https`, for your own copy.

## Two touch screens

Both screens must belong to the same computer and the same browser.

1. Open clui on the first screen.
2. Press System, then "Open channel window" at the top right.
3. Move the new window to the second screen.
4. Press F11 in both windows for full screen.

SEL on the first screen now selects the channel on the second one. The windows stay linked after a reload, so you can save both as bookmarks.

## Several mixers

System > Settings > Mixer shows all mixers of former connections. Give them names like "Church" or "Rehearsal room" there, and change between them.
All windows of the browser change together.

## Layouts

Banks, user keys and the list of mixers are stored in the browser, separately for each address of the web page. The online version and your own copy do not share them.
To move banks and user keys: System > Settings > Export file, and Import file on the other side.

## MIDI controller

For controllers with motor faders and the Mackie Control protocol (MCU), for example an Asparion D700. **In this version the controller has no effect on
the mixer yet.** You can only check the connection.

1. Connect the controller to the computer where the browser runs, and select its preset for Mackie Control. On the D700 it is called "Mackie".
2. Close other programs that use it, for example a DAW.
3. Open clui with `http://localhost:8080` or the online version. The browser has no MIDI with `http://<IP of the computer>:8080`.
4. System > Settings > MIDI controller: press "Allow MIDI", and allow it in the browser.
5. Move a fader and press some keys: the list shows what arrives. "Test" moves the faders to a stair, lights the keys, and shows the channel numbers
   on the display for 3 seconds.

https is not needed for this. To use a controller on another computer than the one with the web server, start a web server there, too.

## Before a show

- Use your own copy and a network cable.
- Give the mixer a fixed IP address.
- Switch off the screen saver, the energy saving and automatic updates of the computer.
- Load the page and check that the meters move. A page that is open does not need the web server any more, only a reload does.
- Keep the app of Soundcraft ready on a second device.

## If something does not work

| Problem | Reason |
| --- | --- |
| "Connection lost" or no connection | Wrong address, another network (guest Wi-Fi), or the access to the local network is blocked |
| The page stays empty | Opened by double click instead of a web server. With Python on Windows, a wrong file type for `.js` in the registry has the same effect, use another web server then |
| "MIDI only works when..." | The address of the page is an IP address. Use `http://localhost:...` on the computer with the controller |
| The controller is not in the list | Not connected to this computer, or the browser was started before its driver was installed |
| The second window does not follow | Another browser, a private window, or another address |
