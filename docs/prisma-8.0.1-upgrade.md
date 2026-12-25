# Upgrade from Prisma rc.17 to 8.0.1

Extension release `0.3.0` is for Prisma ORM `8.0.1` and later 8.x releases. Release `0.2.0` remains the rc.17 line. Upgrade Prisma and the extension together.

After this upgrade, [move to Prisma's own citext extension](move-to-prisma-citext.md), which replaces this package.

`0.3.0` refuses an enum on a citext column, which `0.2.0` accepted. Change such an enum to a text enum.

The codec id `citext/citext@1`, data type id `citext/citext`, contract-space id `citext` and install invariant are unchanged, and there is no new migration. Prisma changed how it computes contract hashes, so this extension's storage hash is different:

| Release | Storage hash                                                       |
| ------- | ------------------------------------------------------------------ |
| `0.2.0` | `69158a4e73384e0f0d3136de76d622629bd394a957da476646846811180fb094` |
| `0.3.0` | `93cc5e0e27a761739e03e47513896895591312b96076f85c0e26f84b4a84d151` |

## Fresh databases

Use the normal contract emit, migration plan and migration apply flow. Nothing below applies.

## Existing databases

There is no release of this extension between rc.17 and 8.0.1, so the upgrade is one jump. Prisma's own guides ask you to deploy `8.0.0-rc.29` to every database first, which this extension cannot do. The direct jump below was tested on a small rc.17 app with citext columns, a foreign key and existing rows, on PostgreSQL 17. Rehearse it on a copy of your own database first.

The guides are in Prisma's `prisma-8` agent skill, one per release step. You need those from `8.0.0-rc.17-to-8.0.0-rc.18` to `8.0.0-rc.30-to-8.0`. After you install Prisma `8.0.1`, `prisma skills sync` copies them into your project. Before that, read them [in the Prisma repository](https://github.com/prisma/orm/tree/main/skills/prisma-8/upgrading/app/upgrades).

### Before you install 8.0.1

1. Do what the guides ask for before the upgrade. In particular, run PostgreSQL 15 or later, and run the read-only checks in the `8.0.0-rc.25-to-8.0.0-rc.26` guide against each database.
2. Still on rc.17, apply every pending migration to every database.
3. Commit your work and take a backup of each database.

### Upgrade the project

1. Install Prisma `8.0.1` and this release together. List `@prisma/orm-framework`, `@prisma/orm-family-sql`, `@prisma/orm-target-postgres` and `@prisma/orm-toolchain` beside `@prisma/orm-postgres`, and remove the `arktype`, `@prisma/orm-*` and `@prisma/cli-engine` overrides that `0.2.0` needed.
2. Apply each guide's changes to your files, in order, without installing anything in between. In the `8.0.0-rc.25-to-8.0.0-rc.26` guide, the scripts `stored-files-format-version` and then `contract-hash-inputs` rewrite your stored contracts and migrations, including `migrations/citext/`. Run both before `prisma contract emit`. Skip what the guides say about Prisma's own citext package, `@prisma/orm-postgres-contrib/citext`: with this extension, `migrations/citext/` stays, and you don't need to declare `extension citext` in your contract.
3. Run `prisma contract emit`. Compare the `storageHash` it prints with the new hash that `contract-hash-inputs` printed for your contract. If they differ, your contract itself changed: plan one migration with `prisma migration plan` and review it.
4. Commit the result.

### Deploy

Against each existing database, sign first and then migrate:

```bash
prisma db sign --no-advance-ref
prisma db migrate
prisma db verify
```

If you planned a migration in step 3 above, give the first command the directory name of the migration before it, for example `prisma db sign --no-advance-ref 20261224T1037_init`. `db migrate` then applies the new one.

- In the other order, `db migrate` stops with `MIGRATION.SIGNATURE_NOT_IN_GRAPH`, because the database still records the old hashes.
- If the database's change policy permits only migrations, add `--force` to `db sign`. It still checks the schema.
- Your own tables do not change, but the first command moves Prisma's own tables from the schema `prisma_contract` to `prisma`, for good. From then on, do not run an older `prisma` against that database: it would apply every migration again. Move every deploy script and CI job to 8.0.1 at the same time.
- If your app connects with another role than the one that ran `db sign`, grant that role `USAGE` on the schema `prisma` and `SELECT` on `prisma.signatures`.
