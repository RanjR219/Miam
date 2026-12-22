/**
 * All database tables, one file per table (or small group of related tables).
 *
 * This "barrel" file re-exports them so the rest of the code imports from one place:
 *   import { kitchen } from '../db/schema/index.ts';
 *
 * drizzle-kit reads this file (see drizzle.config.ts) to generate migrations, so every
 * new table file must be exported here.
 */
export * from './kitchen.ts';
