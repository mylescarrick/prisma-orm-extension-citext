# prisma-orm-extension-citext

An npm package that adds case-insensitive PostgreSQL `citext` columns to Prisma ORM 8. Prisma's own
`@prisma/orm-postgres-contrib/citext` replaces it, so do not add features here. `README.md` is
the user documentation, `docs/PLAN.md` records the design decisions, and `package.json` holds the
supported Prisma version.

## Layout

- `src/core/`: the codec, data type and pack metadata. `src/exports/` has one file per public entry
  point, matching `exports` in `package.json`.
- `src/contract.json`, `src/contract.d.ts` and `migrations/`: the extension's own contract and the
  migration that runs `CREATE EXTENSION citext`. They are generated and linked by hashes, so follow
  "Changing the contract space" in `README.md` instead of editing them by hand.
- `test/`: unit tests, no database.
- `e2e/fixture/`: a small Prisma app that installs the packed tarball and queries a real Postgres.

## Check your work

Run all three before you push. Together they cover everything CI does, in under a minute.

```bash
bun run prepublishOnly   # lint, typecheck, unit tests, build, packed files
bun run format:check     # `bun run format` fixes it
bun run e2e:local        # recreates the local citext_e2e database, then runs the e2e suite
```

Run one unit test file with `bun test test/codec.test.ts`. The e2e run warns that Prisma agent skills
are out of date. That is about the fixture app, which has none, so ignore it.

A change to how citext behaves in queries needs a check in `e2e/fixture/live-roundtrip.ts`. Unit
tests cannot show that Postgres compared the values without case.

## Rules

- Never change the codec, data type, space or invariant ids. They are stored in users' contracts and
  migration history.
- Keep parameters cast to `::citext`. A `::text` cast silently makes comparisons case-sensitive.
- Never run `bun run e2e` with a `DATABASE_URL` you did not create for it. Use `bun run e2e:local`,
  which ignores that variable.
- Prisma 8 changes often. Read the `prisma-8` skill before changing code that uses its interfaces,
  and `references/upgrade-extension.md` in that skill before moving to a new Prisma version. If the
  skill's `library_version` differs from the installed version, run `bunx prisma skills sync`.
- Read the diff of an outside pull request, including its `package.json` scripts and lockfile, before
  you install or run it. Code in an orb can read every secret the orb has.

## In an Amp orb

`.agents/setup` installs the dependencies and a local Postgres, which systemd keeps running at
`postgresql://postgres:pg@localhost:5432`. If something is missing, run `.agents/setup` again: it is
safe to repeat and prints what failed. `~/.cache/amp/logs/setup.log` holds only the output from when
Amp ran it. No secrets are needed to build or test.

## Release

Releasing needs Myles's approval. Orbs hold no npm credentials, so don't run `npm publish` from one.

1. In a pull request, bump `version` in `package.json` and update the README and any upgrade guide.
2. After it merges and CI passes on `main`, tag that commit: `git tag -a v1.2.3 -m v1.2.3`, then
   `git push origin v1.2.3`.
3. `.github/workflows/release.yml` runs CI again and stages the package on npm.
4. Myles approves the staged version with 2FA, under Staged Packages on npmjs.com.
5. Check `npm view prisma-orm-extension-citext version`, then write the notes with
   `gh release create v1.2.3`.

Step 3 needs a trusted publisher on npm: GitHub Actions, `mylescarrick/prisma-orm-extension-citext`,
workflow `release.yml`. npm drops a new one that has not published within 2 days, so Myles should add
it just before the first release.
