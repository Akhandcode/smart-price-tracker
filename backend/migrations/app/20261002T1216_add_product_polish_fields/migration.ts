#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/66dc55a6229c5999a9677c9de2e5191462305e7822f72c1c864cc112457aec6b/contract';
import startContract from '../../snapshots/66dc55a6229c5999a9677c9de2e5191462305e7822f72c1c864cc112457aec6b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/72d0407e12d7d3acc66f42fa98034ab74608b8a3e7aad5116539d02b81d8fa42/contract';
import endContract from '../../snapshots/72d0407e12d7d3acc66f42fa98034ab74608b8a3e7aad5116539d02b81d8fa42/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'price_alerts',
        column: col('is_public', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'price_alerts',
        column: col('slug', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('imageUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('isPublic', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('lastPrice', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('shareSlug', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'price_alerts',
        constraint: 'price_alerts_slug_key',
        columns: ['slug'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'products',
        constraint: 'products_shareSlug_key',
        columns: ['shareSlug'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'price_snapshots',
        index: 'price_snapshots_product_id_scraped_at_idx_6b856f14',
        columns: ['product_id', 'scraped_at'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
