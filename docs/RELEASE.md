# Releases

| Event | What GitHub does |
| --- | --- |
| Push to any branch | Lint, types, unit tests, build and browser tests (`checks.yml`) |
| Push to `master` | The same checks, then the online version on GitHub Pages (`deploy.yml`) |
| Push of a tag `v1.2.3` | The same checks, then a release with a zip of the static files (`release.yml`) |

`master` is always the version that is online. Nobody works on it directly.

## Branches

Each feature or version has its own branch from `master`: `feature/<name>`, or `release/1.2.3` for a version with several small changes.
It comes back to `master` with a pull request, when the checks are green. Every push to the branch runs them. Delete the branch after the merge.

## Needed once

Repository on GitHub: Settings > Pages > Source: "GitHub Actions". Without it, the deployment fails.

## New release

1. Create a branch `release/1.2.3` from `master`, or use the feature branch if it is the only change of the version.
2. Set `version` in `package.json`, and add a section with the same version to `CHANGELOG.md`.
   It becomes the release notes. New functions: 1.1.0, only corrections: 1.0.1.
3. Try it: `tools/release.sh v1.2.3` creates `release/clui-1.2.3.zip` and `release/notes.md`, without publishing anything.
4. Push the branch, open a pull request to `master`, and merge it when the checks are green. Delete the branch.
5. Tag the merged version:

   ```bash
   git switch master
   git pull
   git tag v1.2.3
   git push origin v1.2.3
   ```

   Or on GitHub: Releases > "Draft a new release" with the new tag `v1.2.3` on `master`. Leave the description empty, the workflow
   adds the notes from `CHANGELOG.md` and the zip.

If a step fails, open the run under "Actions". After the reason is fixed, "Re-run failed jobs" repeats it. It uses the workflow of the
tagged commit, so a correction of the workflow itself only helps for the next tag.

The tag must be the same as the version in `package.json`, otherwise the release stops.

## Updating the actions

The workflows use actions with a commit hash instead of a tag, because a tag can be moved to other code. Like for the packages, only use
versions that are at least 7 days old. The version of pnpm is in `.github/actions/setup/action.yml`.
