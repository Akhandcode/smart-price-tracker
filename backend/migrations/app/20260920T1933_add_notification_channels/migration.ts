#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/2baefd7e98330c313c95a8046993f8d149f1cdcc2f87879308c13bbf7abe5e82/contract';
import startContract from '../../snapshots/2baefd7e98330c313c95a8046993f8d149f1cdcc2f87879308c13bbf7abe5e82/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/705b98b5ff89d6bb441e258d67282459f5167ce4c63d0d7064688dbd2f966d7b/contract';
import endContract from '../../snapshots/705b98b5ff89d6bb441e258d67282459f5167ce4c63d0d7064688dbd2f966d7b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'notificationChannel',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('destination', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'notificationChannel_type_check_932c062e',
            "\"type\" IN ('EMAIL', 'DISCORD', 'TELEGRAM', 'WEBHOOK')",
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'notificationChannel',
        constraint: 'notificationChannel_userId_type_destination_key',
        columns: ['userId', 'type', 'destination'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
