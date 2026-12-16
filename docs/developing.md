# Developing bracketeer

Run `make check` for formatting, lint, type, unit and Rust checks.
Run `make test` for the full suite, including both browser engines and budgets.

## Automatic releases

If the release workflow is disabled on GitHub, enable `release.yml` in the
Actions UI once before pushing release notes.

For a release, update the existing package, Tauri and Cargo version copies
(and Cargo.lock), update the manual version where applicable, and add
`release-notes/<version>.md` with 1–5 `- ` bullets and at most 600 characters.
Run `make test` and `node scripts/check-version.mjs`, then push to `main`.
Only pushes changing `release-notes/` trigger a release; ordinary pushes and
pull requests do not. An existing tag or published release cleanly skips.
The workflow runs full tests and native builds in parallel at the exact
commit SHA. It verifies updater signatures against the committed public key
and assembles seven assets: `bracketeer.exe`, `bracketeer.html`, the macOS
arm64 DMG, updater tar.gz, its signature, `latest.json` and `SHA256SUMS.txt`.
Only `darwin-aarch64` goes in the feed, preserving installed-app updates.
It uploads every asset to a draft at that SHA, publishes as latest, and
retries the live feed check at most 12 times. Leftover drafts are found in
the paginated release list for recovery. The body uses the committed notes
and known contributor logins since the previous tag, excluding the owner,
bots, unknown accounts and claude.

Configure exactly three repository Actions secrets:

- `APPLE_CERTIFICATE`: base64 p12 with the `UPb Lab Code Signing`
  certificate and private key.
- `APPLE_CERTIFICATE_PASSWORD`: the p12 password.
- `TAURI_SIGNING_PRIVATE_KEY`: this app's updater key matching the committed
  public key in `src-tauri/tauri.conf.json`, with an empty password.

Publishing requires all three. The macOS runner imports and trusts the
certificate in a temporary keychain and cleans up on every exit. Both the
app and the unpacked updater must verify with codesign, the expected version
and identifier, `Authority=UPb Lab Code Signing` and designated requirement
certificate root prefix `27c0e699`.

To dry-run, use Actions → release → Run workflow and keep `dry_run` true,
or run `gh workflow run release.yml -f dry_run=true`. It builds and tests
everything and uploads review artifacts without publishing. Without the
certificate secrets it warns and signs ad hoc. Without the updater key it
warns, builds an unsigned updater archive, and omits only its signature and
`latest.json`; checksums still cover every produced asset. With the key it
verifies the complete feed normally. Publishing dispatches (`dry_run=false`)
are accepted only on `main`. Version bumps and release notes are never
created by CI.

Windows builds natively on the Windows runner and ships the portable exe;
there is no Windows installer or updater platform. The web HTML is the same
single-file build checked by the full suite. `make site` validates the manual
version and local links before publication.
