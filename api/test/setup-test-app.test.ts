// Proves that setupTestApp() undoes each test's database changes.
// Vitest runs the tests in a file in order, so test B runs after test A.
import { describe, expect, it } from 'vitest';
import { count } from 'drizzle-orm';
import { kitchen } from '../src/db/schema/index.ts';
import { setupTestApp } from './helpers.ts';

describe('setupTestApp', () => {
  const app = setupTestApp();

  const countKitchens = async () => {
    const [row] = await app.db.select({ total: count() }).from(kitchen);
    return row?.total;
  };

  it('A: a test can add rows...', async () => {
    await app.ready(); // load plugins, so app.db exists

    await app.db.insert(kitchen).values({ name: 'Added by test A' });

    expect(await countKitchens()).toBe(2);
  });

  it('B: ...and the next test does not see them', async () => {
    await app.ready();

    expect(await countKitchens()).toBe(1); // only the seed: A's row was rolled back
  });
});
