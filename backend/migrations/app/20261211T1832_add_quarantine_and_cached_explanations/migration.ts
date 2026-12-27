#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/72d0407e12d7d3acc66f42fa98034ab74608b8a3e7aad5116539d02b81d8fa42/contract';
import startContract from '../../snapshots/72d0407e12d7d3acc66f42fa98034ab74608b8a3e7aad5116539d02b81d8fa42/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/92367f92befad721ca0bb8e5f5604bc1b0251063042a7e36d86ad8f146718342/contract';
import endContract from '../../snapshots/92367f92befad721ca0bb8e5f5604bc1b0251063042a7e36d86ad8f146718342/contract.json' with { type: 'json' };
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
      this.createIndex({
        schema: 'public',
        table: 'notificationChannel',
        index: 'notificationChannel_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'savingsLog',
        index: 'savingsLog_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'savingsLog',
        index: 'savingsLog_userId_idx_a489d58a',
        columns: ['userId'],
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
        table: 'notificationChannel',
        foreignKey: {
          name: 'notificationChannel_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'savingsLog',
        foreignKey: {
          name: 'savingsLog_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'products', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'savingsLog',
        foreignKey: {
          name: 'savingsLog_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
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
