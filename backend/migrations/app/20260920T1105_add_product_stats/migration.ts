#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2baefd7e98330c313c95a8046993f8d149f1cdcc2f87879308c13bbf7abe5e82/contract';
import endContract from '../../snapshots/2baefd7e98330c313c95a8046993f8d149f1cdcc2f87879308c13bbf7abe5e82/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/523f4e121fdf3d42c7be7240658f45a984a53ba669d43ec1e52e8172e450c4fc/contract';
import startContract from '../../snapshots/523f4e121fdf3d42c7be7240658f45a984a53ba669d43ec1e52e8172e450c4fc/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropColumn({ schema: 'public', table: 'products', column: 'target_price' }),
      this.dropConstraint({
        schema: 'public',
        table: 'products',
        constraint: 'products_user_id_fkey',
        kind: 'foreignKey',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'products',
        index: 'products_user_id_idx_6c952402',
      }),
      this.dropColumn({ schema: 'public', table: 'products', column: 'user_id' }),
      this.createTable({
        schema: 'public',
        table: 'price_alerts',
        columns: [
          col('last_notified_price', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('product_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('target_price', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['user_id', 'product_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'product_stats',
        columns: [
          col('avg_30d', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('computed_at', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('highest_ever', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('label', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('lowest_ever', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('product_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('std_dev_30d', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('volatility_score', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('currency', 'text', {
          notNull: true,
          default: lit('INR'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('site', 'text', {
          notNull: true,
          default: lit('amazon'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'product_stats',
        constraint: 'product_stats_product_id_key',
        columns: ['product_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'products',
        constraint: 'products_url_key',
        columns: ['url'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'price_alerts',
        index: 'price_alerts_product_id_idx_22a2b7d2',
        columns: ['product_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'price_alerts',
        index: 'price_alerts_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'price_alerts',
        foreignKey: {
          name: 'price_alerts_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'price_alerts',
        foreignKey: {
          name: 'price_alerts_product_id_fkey',
          columns: ['product_id'],
          references: { schema: 'public', table: 'products', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'product_stats',
        foreignKey: {
          name: 'product_stats_product_id_fkey',
          columns: ['product_id'],
          references: { schema: 'public', table: 'products', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
