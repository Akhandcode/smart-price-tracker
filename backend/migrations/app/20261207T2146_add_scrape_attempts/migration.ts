#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/474e76bdea7402641abf51d354a42a48d7dba7bd17530ec792f949c34489723e/contract';
import startContract from '../../snapshots/474e76bdea7402641abf51d354a42a48d7dba7bd17530ec792f949c34489723e/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b86d84d787148a0fcd03a381606bdb52ae5a28bb4dfb68e065e06868dc145507/contract';
import endContract from '../../snapshots/b86d84d787148a0fcd03a381606bdb52ae5a28bb4dfb68e065e06868dc145507/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'scrape_attempts',
        columns: [
          col('attempt', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('durationMs', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('outcome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('productId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('site', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'scrape_attempts_outcome_check_f7cb992e',
            "\"outcome\" IN ('SUCCESS', 'CAPTCHA', 'E002', 'UNAVAILABLE', 'SELECTOR_ERROR', 'TIMEOUT', 'OTHER')",
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'scrape_attempts',
        index: 'scrape_attempts_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'scrape_attempts',
        index: 'scrape_attempts_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'scrape_attempts',
        index: 'scrape_attempts_site_createdAt_idx_81119071',
        columns: ['site', 'createdAt'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'scrape_attempts',
        foreignKey: {
          name: 'scrape_attempts_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'products', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
