#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/474e76bdea7402641abf51d354a42a48d7dba7bd17530ec792f949c34489723e/contract';
import endContract from '../../snapshots/474e76bdea7402641abf51d354a42a48d7dba7bd17530ec792f949c34489723e/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/72d0407e12d7d3acc66f42fa98034ab74608b8a3e7aad5116539d02b81d8fa42/contract';
import startContract from '../../snapshots/72d0407e12d7d3acc66f42fa98034ab74608b8a3e7aad5116539d02b81d8fa42/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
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
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
