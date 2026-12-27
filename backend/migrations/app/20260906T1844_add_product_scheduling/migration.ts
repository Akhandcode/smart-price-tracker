#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/523f4e121fdf3d42c7be7240658f45a984a53ba669d43ec1e52e8172e450c4fc/contract';
import endContract from '../../snapshots/523f4e121fdf3d42c7be7240658f45a984a53ba669d43ec1e52e8172e450c4fc/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/5cd75dcb0ce759b85eb7d63f6ee1a2cb49b0a439a1ea3700ff1351ad62ec6701/contract';
import startContract from '../../snapshots/5cd75dcb0ce759b85eb7d63f6ee1a2cb49b0a439a1ea3700ff1351ad62ec6701/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, placeholder } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('active', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('check_interval', 'int4', {
          notNull: true,
          default: lit(360),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('last_checked_at', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'products',
        column: col('next_check_at', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('createdAt', 'timestamptz', {
          notNull: true,
          default: fn('now()'),
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('password', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.dataTransform(endContract, 'backfill-users-password', {
        check: () => placeholder('backfill-users-password:check'),
        run: () => placeholder('backfill-users-password:run'),
      }),
      this.setNotNull({ schema: 'public', table: 'users', column: 'password' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
