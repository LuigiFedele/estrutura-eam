import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

export const structureTable = sqliteTable('structures', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  structureDescription: text('structure_description').notNull(),
  typeStructure: text('type_structure').default('S').notNull(),
  parentId: integer('parent_id').notNull().default(0),
  parentType: text('parent_type').notNull().default('S'),
});