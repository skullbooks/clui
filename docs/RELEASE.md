# Releases

| Event | What GitHub does |
| --- | --- |
| Push to any branch | Lint, types, unit tests, build and browser tests (`checks.yml`) |
| Push to `master` | The same checks, then the online version on GitHub Pages (`deploy.yml`) |
| Push of a tag `v1.2.3` | The same checks, then a release with a zip of the static files (`release.yml`) |

Development happens on `claude-dev`. `master` is always the version that is online.

## Needed once

Repository on GitHub: Settings > Pages > Source: "GitHub Actions". Without it, the deployment fails.

## New release

1. On `claude-dev`: set `version` in `package.json`, and add a section with the same version to `CHANGELOG.md`.
   It becomes the release notes. New functions: 1.1.0, only corrections: 1.0.1.
2. Try it: `tools/release.sh v1.2.3` creates `release/clui-1.2.3.zip` and `release/notes.md`, without publishing anything.
3. Push `claude-dev` and wait until the checks are green.
4. Merge and tag:

   ```bash
   git switch master
   git merge --ff-only claude-dev
   git push
   git tag v1.2.3
   git push origin v1.2.3
   git switch claude-dev
   ```

The tag must be the same as the version in `package.json`, otherwise the release stops.

## Updating the actions

The workflows use actions with a commit hash instead of a tag, because a tag can be moved to other code. Like for the packages, only use
versions that are at least 7 days old. The version of pnpm is in `.github/actions/setup/action.yml`.
