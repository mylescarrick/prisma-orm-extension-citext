# prisma-orm-extension-citext

> **Use Prisma's own citext extension instead.** Prisma now maintains one in
> [`@prisma/orm-postgres-contrib`](https://www.npmjs.com/package/@prisma/orm-postgres-contrib), with
> the same `citext.Citext` column type. See
> [its setup guide](https://github.com/prisma/orm/tree/main/packages/9-public/@prisma/orm-postgres-contrib#using-citext).
>
> - **New projects:** run `bun add @prisma/orm-postgres-contrib`. Do not install this package.
> - **Existing users:** [move to Prisma's extension](https://github.com/mylescarrick/prisma-orm-extension-citext/blob/main/docs/move-to-prisma-citext.md).
>   Your data and queries do not change.
>
> `0.3.0` exists so that apps on `0.2.0` can reach Prisma ORM 8.0.1 and then move. No new features are
> planned.

Case-insensitive text columns for [Prisma ORM 8](https://www.prisma.io/docs/orm), stored as
PostgreSQL [`citext`](https://www.postgresql.org/docs/current/citext.html).

`Alice@Example.com` and `alice@example.com` are the same value: equality, `in`, `like`, unique
constraints, foreign keys, ordering, `include` and `distinctOn` all ignore case, and every value
reads back exactly as it was written. The extension's migration runs
`CREATE EXTENSION IF NOT EXISTS citext` for you.

Release `0.3.0` works with Prisma ORM `8.0.1` and later 8.x releases, on PostgreSQL 15 or later.
If you already use `0.2.0` on Prisma `8.0.0-rc.17`, follow
[the upgrade procedure](https://github.com/mylescarrick/prisma-orm-extension-citext/blob/main/docs/prisma-8.0.1-upgrade.md) before re-emitting contracts or applying
migrations. From `0.1.0`, first move to `0.2.0` with
[the rc.17 procedure](https://github.com/mylescarrick/prisma-orm-extension-citext/blob/main/docs/prisma-8-rc17-upgrade.md).

## Install

```bash
bun add prisma-orm-extension-citext
```

Your app also needs `@prisma/orm-framework`, `@prisma/orm-family-sql`,
`@prisma/orm-target-postgres` and `@prisma/orm-toolchain` in its `package.json`, at the same version
as `@prisma/orm-postgres`. `prisma orm init` adds them for you.

## Set up

Register the extension in two places.

`prisma.config.ts`:

```ts
import 'dotenv/config';
import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import citext from 'prisma-orm-extension-citext/control';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    extensions: [citext],
    migrations: { dir: './migrations' },
    db: { connection: process.env['DATABASE_URL']! },
  }),
});
```

`src/prisma/db.ts`:

```ts
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import citext from 'prisma-orm-extension-citext/runtime';
import type { Contract } from './contract.d';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

export const db = postgres({
  contract,
  url: process.env['DATABASE_URL']!,
  extensions: [citext],
});
```

## Declare citext columns

In PSL, use `citext.Citext()`. The parentheses are optional.

```prisma
// use prisma-8

capabilities {
  +postgres18
  +postgresDriver
}

model User {
  id    Int             @id @default(autoincrement())
  email citext.Citext() @unique
  name  citext.Citext() @default("anonymous")
}
```

Use the `postgres15` to `postgres18` list that matches the oldest PostgreSQL version you run on.

With the TypeScript contract builder, use the `citext()` column helper and register the pack:

```ts
import { defineContract, postgres18, postgresDriver } from '@prisma/orm-postgres/contract-builder';
import { citext } from 'prisma-orm-extension-citext/column-types';
import citextPack from 'prisma-orm-extension-citext/pack';

export const contract = defineContract(
  {
    requiredCapabilities: [...postgres18, ...postgresDriver],
    extensions: { citext: citextPack },
  },
  ({ field, gen, model, type }) => ({
    models: {
      User: model('User', {
        fields: {
          id: field.column(type.UuidString()).id().onCreate(gen.uuid(7)),
          email: field.column(citext()).unique(),
        },
      }),
    },
  }),
);
```

## Apply

```bash
npx prisma contract emit                       # copies this extension's migration into migrations/citext/
npx prisma migration plan --name add-citext
npx prisma db migrate                          # or db init on a new database
```

Commit `migrations/citext/` with your other migrations.

## Query

Citext columns are `string` in TypeScript and take every string operator:

```ts
await db.orm.public.User.create({ email: 'Alice@Example.com' });

const user = await db.orm.public.User.where({ email: 'alice@example.com' }).first();
user?.email; // 'Alice@Example.com', as written

await db.orm.public.User.where((u) => u.email.like('ALICE%')).all(); // case-insensitive
await db.orm.public.User.create({ email: 'ALICE@EXAMPLE.COM' }); // rejected by @unique
```

Every query parameter compared with a citext column is cast to `::citext`, which is what keeps the
comparison case-insensitive.

## Limits

- **Enums cannot use a citext column.** Its CHECK ignores case, so it would admit values that are not
  members. Use a text enum.
- **The database role needs permission to create the extension.** citext is a trusted extension
  since PostgreSQL 13, so a role with `CREATE` on the database can install it without being a
  superuser.
- **`CREATE EXTENSION` installs into the first schema on `search_path`**, normally `public`. If your
  role's `search_path` does not include that schema, the `citext` type is not found. If the role that
  migrates is named `prisma`, that first schema is Prisma's own `prisma` schema: create the extension in
  `public` yourself before the first migration.

## Development

```bash
bun install
bun run lint           # oxlint
bun run format:check   # oxfmt (bun run format to fix)
bun run typecheck
bun run test
bun run build && bun run verify:package
DATABASE_URL=postgresql://postgres:pg@localhost:5432/citext bun run e2e
```

The e2e needs an empty database created with C collation, so plain text compares case-sensitively
and only citext can pass:

```bash
docker run -d --name citext-pg -e POSTGRES_PASSWORD=pg -e POSTGRES_DB=citext \
  -e POSTGRES_INITDB_ARGS="--locale=C --encoding=UTF8" -p 5432:5432 postgres:17-alpine
```

### Changing the contract space

`src/contract.ts` registers the `citext` storage type for this package's own contract space. If it
changes:

1. `bun run build:contract-space` to re-emit `src/contract.{json,d.ts}`.
2. Add a new migration that ends at the new `storageHash`. Do not edit or re-run a published one:
   consumers have its hash recorded.
3. Copy the contract into `migrations/snapshots/<hash>/`, set `hash` in `migrations/refs/head.json`,
   and add the migration and its snapshot to `src/exports/control.ts`.
4. `bun run test`. The contract-space tests fail if any of these hashes disagree.

Never change the codec id, data type id, space id or invariant id after publishing. They are
recorded in every consumer's contract and migration history.

## License

MIT
