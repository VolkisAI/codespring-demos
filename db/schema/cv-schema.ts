import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * CVsTable Schema
 * Stores CV uploads with extracted text and AI analysis for authenticated users
 * Location: /db/schema/cv-schema.ts
 */
export const cvsTable = pgTable("cvs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(), // Foreign key to user (profiles.user_id)
  name: text("name").notNull(), // Original CV filename or custom name
  extractedText: text("extracted_text"), // Text extracted from PDF via OCR
  newCvText: text("new_cv_text"), // Processed/enhanced CV text content
  cvAnalysis: text("cv_analysis"), // AI-generated analysis and feedback
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date())
}, (table) => {
  return {
    // Enable RLS on this table
    rls: sql`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`,
    
    // 1. Allow users to read only their own CVs
    readPolicy: sql`
      CREATE POLICY "Users can only view their own CVs" 
      ON ${table}
      FOR SELECT 
      USING (auth.uid()::text = user_id);
    `,
    
    // 2. Allow users to insert their own CVs
    insertPolicy: sql`
      CREATE POLICY "Users can insert their own CVs" 
      ON ${table}
      FOR INSERT 
      WITH CHECK (auth.uid()::text = user_id);
    `,
    
    // 3. Allow users to update their own CVs
    updatePolicy: sql`
      CREATE POLICY "Users can update their own CVs" 
      ON ${table}
      FOR UPDATE
      USING (auth.uid()::text = user_id)
      WITH CHECK (auth.uid()::text = user_id);
    `,
    
    // 4. Allow users to delete their own CVs
    deletePolicy: sql`
      CREATE POLICY "Users can delete their own CVs" 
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
  };
});

export type InsertCV = typeof cvsTable.$inferInsert;
export type SelectCV = typeof cvsTable.$inferSelect; 