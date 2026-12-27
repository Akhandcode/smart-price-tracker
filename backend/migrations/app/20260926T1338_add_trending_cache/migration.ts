#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/13189f3277007873a9685a9b3453beac608114fe70c191ff6e5a2bfd5f1888e0/contract';
import endContract from '../../snapshots/13189f3277007873a9685a9b3453beac608114fe70c191ff6e5a2bfd5f1888e0/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/dfcea21c760b1ac038f6d52df11c36f0bf37b19a44e65d54a58198fd3876336d/contract';
import startContract from '../../snapshots/dfcea21c760b1ac038f6d52df11c36f0bf37b19a44e65d54a58198fd3876336d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'trendingCache',
        columns: [
          col('computedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('dropPercent7d', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('productId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'trendingCache',
        constraint: 'trendingCache_productId_key',
        columns: ['productId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'trendingCache',
        foreignKey: {
          name: 'trendingCache_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'products', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
