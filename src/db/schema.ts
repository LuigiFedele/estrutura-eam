import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

export const structures = sqliteTable('structures', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  structureDescription: text('structure_description').notNull(),
  typeStructure: text('type_structure').default('S').notNull(),
  parentId: integer('parent_id').references(() => structures.id).notNull(),
  parentType: text('parent_type').references(() => structures.type).notNull()
});