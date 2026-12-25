import { defineContract, postgres17, postgresDriver } from '@prisma/orm-postgres/contract-builder';
import { citext } from 'prisma-orm-extension-citext/column-types';
import citextPack from 'prisma-orm-extension-citext/pack';

export const contract = defineContract(
  {
    requiredCapabilities: [...postgres17, ...postgresDriver],
    extensions: { citext: citextPack },
  },
  ({ field, gen, model, type }) => ({
    models: {
      Account: model('Account', {
        fields: {
          id: field.column(type.UuidString()).id().onCreate(gen.uuid(7)),
          email: field.column(citext()).unique(),
          handle: field.column(citext()).default('anonymous'),
        },
      }),
    },
  }),
);
