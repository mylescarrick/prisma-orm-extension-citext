# Move to Prisma's citext extension

Prisma maintains its own citext extension in [`@prisma/orm-postgres-contrib`](https://www.npmjs.com/package/@prisma/orm-postgres-contrib). Use it instead of this package. The column type is still `citext.Citext`, your queries stay the same, and the move changes no tables or rows.

The two packages register the same name, so an app uses one or the other. They store different ids in your contract, so the move needs one empty migration.

These steps were tested on Prisma `8.0.1` and PostgreSQL 17, with PSL and TypeScript contracts, on databases with existing rows and on empty ones. Try them on a copy of your database first.

## Before you start

Be on Prisma `8.0.1` or later with version `0.3.0` of this package, and apply every pending migration to every database. If you are on `0.2.0`, first follow [the upgrade to 0.3.0](prisma-8.0.1-upgrade.md) and deploy it.

If your app registers this extension but has no citext columns, follow [the shorter steps](#if-you-have-no-citext-columns) instead.

## Change the project

1. Swap the packages:

   ```bash
   bun remove prisma-orm-extension-citext
   bun add @prisma/orm-postgres-contrib@^8.0.1
   ```

2. Change the imports in `prisma.config.ts`, `db.ts` and any TypeScript contract. Leave the files under `migrations/` alone.

   | From                                       | To                                                 |
   | ------------------------------------------ | -------------------------------------------------- |
   | `prisma-orm-extension-citext/control`      | `@prisma/orm-postgres-contrib/citext/control`      |
   | `prisma-orm-extension-citext/runtime`      | `@prisma/orm-postgres-contrib/citext/runtime`      |
   | `prisma-orm-extension-citext/pack`         | `@prisma/orm-postgres-contrib/citext/pack`         |
   | `prisma-orm-extension-citext/column-types` | `@prisma/orm-postgres-contrib/citext/column-types` |

3. Declare the PostgreSQL extension in your contract, because Prisma's package does not create it for you. In PSL, add this above your models:

   ```prisma
   extension citext {}
   ```

   In a TypeScript contract, import `extension` from `@prisma/orm-postgres/contract-builder` and add it beside `extensions`:

   ```ts
   extensions: { citext: citextPack },
   entities: [extension('citext')],
   ```

   Both forms expect the extension in the schema `public`. To see where yours is, run `SELECT extnamespace::regnamespace FROM pg_extension WHERE extname = 'citext'`. If it is in another schema on your `search_path`, write this in PSL instead:

   ```prisma
   namespace unbound {
     extension citext {}
   }
   ```

4. Emit the contract. This also deletes `migrations/citext/`. Keep `migrations/snapshots/`.

   ```bash
   npx prisma contract emit
   ```

5. Add the empty migration, starting from the directory name of your latest migration in `migrations/app/`. Do not use `migration plan` here: it fails with `CONTRACT.CODEC_DESCRIPTOR_MISSING`, because the old column id is no longer registered.

   ```bash
   npx prisma migration new --name move_to_prisma_citext --from <latest migration>
   ```

6. Add a baseline for new databases. Your older migrations relied on this package to create the PostgreSQL extension, so without a baseline they fail on an empty database with `type "citext" does not exist`. Existing databases do not run it.

   ```bash
   npx prisma migration plan --name baseline --from @empty
   ```

7. Commit everything, including the deleted `migrations/citext/`.

## Deploy

Run this against each database:

```bash
npx prisma db migrate
npx prisma db verify
```

`db migrate` reports `0 operation(s)` and removes this extension's record from Prisma's own tables. The PostgreSQL extension, your columns and your rows stay as they are.

## If you have no citext columns

Remove the package, take its imports out of `prisma.config.ts` and `db.ts`, and run `npx prisma contract emit`. Commit the deleted `migrations/citext/`. No migration is needed. `npx prisma db sign` then removes the extension's record from a database.
