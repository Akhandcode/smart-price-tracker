#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/13189f3277007873a9685a9b3453beac608114fe70c191ff6e5a2bfd5f1888e0/contract';
import startContract from '../../snapshots/13189f3277007873a9685a9b3453beac608114fe70c191ff6e5a2bfd5f1888e0/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/66dc55a6229c5999a9677c9de2e5191462305e7822f72c1c864cc112457aec6b/contract';
import endContract from '../../snapshots/66dc55a6229c5999a9677c9de2e5191462305e7822f72c1c864cc112457aec6b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'productMatch',
        columns: [
          col('confidenceScore', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('matchedProductId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('productId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('title', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'productMatch',
        constraint: 'productMatch_productId_matchedProductId_key',
        columns: ['productId', 'matchedProductId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'productMatch',
        index: 'productMatch_matchedProductId_idx_cabdb0c9',
        columns: ['matchedProductId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'productMatch',
        index: 'productMatch_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'productMatch',
        foreignKey: {
          name: 'productMatch_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'products', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'productMatch',
        foreignKey: {
          name: 'productMatch_matchedProductId_fkey',
          columns: ['matchedProductId'],
          references: { schema: 'public', table: 'products', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
