# Upgrade from Prisma rc.17 to 8.0.1

Extension release `0.3.0` is for Prisma ORM `8.0.1` and later 8.x releases. Release `0.2.0` remains the rc.17 line. Upgrade Prisma and the extension together.

The codec id `citext/citext@1`, data type id `citext/citext`, contract-space id `citext` and install invariant are unchanged, and there is no new migration. Prisma changed how it computes contract hashes, so this extension's storage hash is different:

| Release | Storage hash                                                       |
| ------- | ------------------------------------------------------------------ |
| `0.2.0` | `69158a4e73384e0f0d3136de76d622629bd394a957da476646846811180fb094` |
| `0.3.0` | `93cc5e0e27a761739e03e47513896895591312b96076f85c0e26f84b4a84d151` |

## Fresh databases

Use the normal contract emit, migration plan and migration apply flow.

## Existing databases

1. While still on rc.17, apply every pending migration to every database. Commit your work and keep a database recovery point.
2. Install Prisma `8.0.1` and this release, and remove the `arktype`, `@prisma/orm-*` and `@prisma/cli-engine` overrides that `0.2.0` needed.
3. Run `prisma skills sync`, then follow the application upgrade guides in the synced `prisma-8` skill, one step at a time, from `8.0.0-rc.17-to-8.0.0-rc.18` to `8.0.0-rc.30-to-8.0`. Two scripts in the `8.0.0-rc.25-to-8.0.0-rc.26` step, `stored-files-format-version` and `contract-hash-inputs`, rewrite your stored contracts and migrations, including `migrations/citext/`.
4. Sign each existing database with `prisma db sign`, as that step describes. Signing checks the schema and records the new hashes. It changes no table.
