// config/schema.ts
import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").unique().notNull(),
  credits: integer("credits").default(10).notNull(),
});

// Session chat table to store per-session chat metadata & messages
export const sessionChatTable = pgTable("session_chats", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  userId: integer("user_id"), // reference to users.id (optional FK declaration)
  // store messages as JSONB array of message objects: [{role:"user", text:"..."}, ...]
  messages: jsonb("messages").default("[]").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
