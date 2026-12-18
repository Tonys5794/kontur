import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const records = sqliteTable("crm_records",{
  id:text("id").primaryKey(),
  kind:text("kind").notNull(),
  data:text("data").notNull(),
  updated:integer("updated").notNull()
});
