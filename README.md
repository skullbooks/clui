# clui

The idea of a Yamaha CL1 like UI for Soundcraft's Ui24R.

**Use it:** [docs/SETUP.md](docs/SETUP.md) explains the online version, an own copy for shows, and two touch screens.
What is new is in [CHANGELOG.md](CHANGELOG.md).

## Development

Requires Node.js 22.12 and pnpm 12 or newer.

```bash
pnpm install
pnpm start         # http://localhost:5200
```

The app asks for the address of the mixer and stores it in the browser. For a default address on your computer, create
`.env.development.local`:

```
VITE_MIXER_IP=192.168.1.50
```

Without a mixer, start the simulated one with `pnpm mock-mixer` and connect to `localhost:8088`.

## Tests

```bash
pnpm test                # unit and component tests
pnpm test:e2e:install    # once: browser for the next command
pnpm test:e2e            # browser tests with a simulated mixer
pnpm test:mixer          # checks on the real mixer, only changes the show CLUI
```

[docs/RELEASE.md](docs/RELEASE.md) describes the checks on GitHub and how to make a release.

Structure, conventions and known gaps are described in [AGENTS.md](AGENTS.md).

## Thanks

clui talks to the mixer with [soundcraft-ui-connection](https://github.com/fmalcher/soundcraft-ui) by Ferdinand Malcher. The library
handles the connection and most of the mixer's functions, and it is well [documented](https://fmalcher.github.io/soundcraft-ui/). Thank you, Ferdinand,
for building it and sharing it as open source! Without it, this project would not exist.

## License

[MIT](LICENSE). This project is not connected to Soundcraft, Yamaha or Allen & Heath.
