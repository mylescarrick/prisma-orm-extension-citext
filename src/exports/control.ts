/**
 * Control-plane descriptor, registered in `prisma.config.ts`.
 *
 * It carries this package's contract space: the emitted `src/contract.json`, the baseline migration
 * that runs `CREATE EXTENSION IF NOT EXISTS citext`, and the head ref. `prisma db init`,
 * `db update` and `db migrate` in a consuming app apply that migration before any table that uses
 * a citext column. The JSON is imported rather than read from disk so it travels through the app's
 * module resolver and bundler.
 *
 * SQL type names are registered by the pack's dataTypes.
 */

import type { Contract } from '@prisma/orm-framework/contract/types';
import type { SqlControlExtensionDescriptor } from '@prisma/orm-family-sql/family/control';
import type { SqlStorage } from '@prisma/orm-family-sql/contract/types';
import { contractSpaceFromJson } from '@prisma/orm-toolchain/migration-tools/spaces';
import baselineMetadata from '../../migrations/20261001T0000_install_citext_extension/migration.json' with { type: 'json' };
import baselineOps from '../../migrations/20261001T0000_install_citext_extension/ops.json' with { type: 'json' };
import headRef from '../../migrations/refs/head.json' with { type: 'json' };
import baselineEndContract from '../../migrations/snapshots/93cc5e0e27a761739e03e47513896895591312b96076f85c0e26f84b4a84d151/contract.json' with { type: 'json' };
import contractJson from '../contract.json' with { type: 'json' };
import {
  CITEXT_BASELINE_MIGRATION_NAME,
  CITEXT_CODEC_ID,
  CITEXT_SPACE_ID,
} from '../core/constants.ts';
import { citextPackMeta } from '../core/pack-meta.ts';

const citextContractSpace = contractSpaceFromJson<Contract<SqlStorage>>({
  spaceId: CITEXT_SPACE_ID,
  contractJson,
  migrations: [
    {
      dirName: CITEXT_BASELINE_MIGRATION_NAME,
      metadata: baselineMetadata,
      ops: baselineOps,
      endContractJson: baselineEndContract,
    },
  ],
  headRef,
});

export const citextExtensionDescriptor: SqlControlExtensionDescriptor<'postgres'> = {
  ...citextPackMeta,
  id: CITEXT_SPACE_ID,
  types: {
    ...citextPackMeta.types,
    codecTypes: {
      ...citextPackMeta.types.codecTypes,
      // The value existing rows get when a required citext column is added, as for text.
      controlPlaneHooks: { [CITEXT_CODEC_ID]: { resolveIdentityValue: () => "''" } },
    },
  },
  contractSpace: citextContractSpace,
  create: () => ({
    familyId: 'sql' as const,
    targetId: 'postgres' as const,
  }),
};

export default citextExtensionDescriptor;
