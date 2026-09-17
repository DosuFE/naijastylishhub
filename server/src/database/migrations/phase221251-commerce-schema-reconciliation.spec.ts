import { QueryRunner } from 'typeorm';

import { Phase221251CommerceSchemaReconciliation1735123456793 } from './1735123456793-Phase221251CommerceSchemaReconciliation';

describe('Phase221251CommerceSchemaReconciliation', () => {
  const migration = new Phase221251CommerceSchemaReconciliation1735123456793();

  const createQueryRunner = () => {
    const queries: string[] = [];

    return {
      queries,
      queryRunner: {
        query: jest.fn((sql: string) => {
          queries.push(sql.trim());
          return Promise.resolve(undefined);
        }),
      } as unknown as QueryRunner,
    };
  };

  it('runs idempotently — second execution uses IF NOT EXISTS and ADD VALUE IF NOT EXISTS', async () => {
    const { queryRunner, queries } = createQueryRunner();

    await migration.up(queryRunner);
    await migration.up(queryRunner);

    expect(queries.length).toBeGreaterThan(0);

    const indexStatements = queries.filter((sql) => sql.startsWith('CREATE'));
    expect(indexStatements.length).toBeGreaterThan(0);
    expect(
      indexStatements.every(
        (sql) =>
          sql.includes('IF NOT EXISTS') ||
          sql.includes('ADD VALUE IF NOT EXISTS'),
      ),
    ).toBe(true);

    expect(queries.some((sql) => sql.includes('idx_carts_expires'))).toBe(true);
    expect(queries.some((sql) => sql.includes('idx_cart_items_unique'))).toBe(
      true,
    );
    expect(queries.some((sql) => sql.includes('idx_wishlist_unique'))).toBe(
      true,
    );
    expect(queries.some((sql) => sql.includes('idx_payments_reference'))).toBe(
      true,
    );
    expect(queries.some((sql) => sql.includes('orders_status_enum'))).toBe(
      true,
    );
  });

  it('does not issue destructive DDL', async () => {
    const { queryRunner, queries } = createQueryRunner();

    await migration.up(queryRunner);

    const forbidden = ['DROP TABLE', 'DROP COLUMN', 'DROP INDEX', 'DROP TYPE'];

    for (const sql of queries) {
      for (const clause of forbidden) {
        expect(sql.toUpperCase()).not.toContain(clause);
      }
    }
  });
});
