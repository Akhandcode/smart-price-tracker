#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/705b98b5ff89d6bb441e258d67282459f5167ce4c63d0d7064688dbd2f966d7b/contract';
import startContract from '../../snapshots/705b98b5ff89d6bb441e258d67282459f5167ce4c63d0d7064688dbd2f966d7b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/dfcea21c760b1ac038f6d52df11c36f0bf37b19a44e65d54a58198fd3876336d/contract';
import endContract from '../../snapshots/dfcea21c760b1ac038f6d52df11c36f0bf37b19a44e65d54a58198fd3876336d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'savingsLog',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('priceAtAlert', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('priceWhenTracked', 'float8', {
            notNull: true,
            codecRef: { codecId: 'pg/float8@1' },
          }),
          col('productId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('savingsAmount', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
