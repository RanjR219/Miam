import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const kitchen = pgTable('kitchen', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Kitchen = typeof kitchen.$inferSelect;
