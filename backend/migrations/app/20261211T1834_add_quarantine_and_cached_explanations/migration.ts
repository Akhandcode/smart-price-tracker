#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/92367f92befad721ca0bb8e5f5604bc1b0251063042a7e36d86ad8f146718342/contract';
import endContract from '../../snapshots/92367f92befad721ca0bb8e5f5604bc1b0251063042a7e36d86ad8f146718342/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b86d84d787148a0fcd03a381606bdb52ae5a28bb4dfb68e065e06868dc145507/contract';
import startContract from '../../snapshots/b86d84d787148a0fcd03a381606bdb52ae5a28bb4dfb68e065e06868dc145507/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'price_snapshots',
        column: col('isSuspect', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'price_snapshots',
        column: col('recheckAttempted', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'price_snapshots',
        column: col('suspectReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'product_stats',
        column: col('explanationConfidence', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'product_stats',
        column: col('explanationHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'product_stats',
        column: col('explanationHeadline', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'product_stats',
        column: col('explanationReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'product_stats',
        column: col('suspectReadingsCount', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
