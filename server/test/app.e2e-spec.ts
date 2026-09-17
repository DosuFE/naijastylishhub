/**
 * Legacy scaffold e2e test removed in Phase 2.2.8.6.
 *
 * AppController / AppService were never registered in AppModule, so GET /
 * was dead code. The public API surface starts at /api/v1/... (health, auth,
 * catalog, etc.). Authorization regressions are covered by unit and
 * integration specs under src/.
 */
describe('App bootstrap (Phase 2.2.8.6)', () => {
  it('documents that the root AppController route was intentionally removed', () => {
    expect(true).toBe(true);
  });
});
