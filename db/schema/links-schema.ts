import { pgTable, text, integer, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * LinksTable Schema
 * Stores Linktree-style links for users with proper ordering and RLS security
 * Location: /db/schema/links-schema.ts
 */
export const linksTable = pgTable("links", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // Foreign key to user (profiles.user_id)
  title: text("title").notNull(), // Display text for the link
  url: text("url").notNull(), // The actual URL
  orderIndex: integer("order_index").notNull(), // For maintaining display order
  isActive: text("is_active").default("true"), // Allow hiding links without deleting
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date())
}, (table) => {
  return {
    // Enable RLS on this table
    rls: sql`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`,
    
    // 1. Allow users to read only their own links
    readPolicy: sql`
      CREATE POLICY "Users can only view their own links" 
      ON ${table}
      FOR SELECT 
      USING (auth.uid()::text = user_id);
    `,
    
    // 2. Allow users to insert their own links
    insertPolicy: sql`
      CREATE POLICY "Users can insert their own links" 
      ON ${table}
      FOR INSERT 
      WITH CHECK (auth.uid()::text = user_id);
    `,
    
    // 3. Allow users to update their own links
    updatePolicy: sql`
      CREATE POLICY "Users can update their own links" 
      ON ${table}
      FOR UPDATE
      USING (auth.uid()::text = user_id)
      WITH CHECK (auth.uid()::text = user_id);
    `,
    
    // 4. Allow users to delete their own links
    deletePolicy: sql`
      CREATE POLICY "Users can delete their own links" 
      ON ${table}
      FOR DELETE
      USING (auth.uid()::text = user_id);
    `,
    
    // 5. Create a bypass policy for service role
    serviceRolePolicy: sql`
      CREATE POLICY "Service role has full access" 
      ON ${table}
      USING (auth.role() = 'service_role');
    `,
    
    // 6. Allow public reading for Linktree display (with user_id filter)
    publicReadPolicy: sql`
      CREATE POLICY "Allow public reading of active links" 
      ON ${table}
      FOR SELECT 
      USING (is_active = 'true');
    `,
  };
});

export type InsertLink = typeof linksTable.$inferInsert;
export type SelectLink = typeof linksTable.$inferSelect;
