import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { Playlist } from "@/lib/playlists";
import { user } from "@bitbaum/accountkit/auth/schema";
export * from "@bitbaum/accountkit/auth/schema";
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};
export const modelKey = pgTable("model_keys", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  vendor: text("vendor").notNull(),
  model: text("model").notNull(),
  sealedKey: text("sealed_key").notNull(),
  hint: text("hint").notNull(),
  ...timestamps,
});

/** A person's playlists, as one document: what every one of their devices agrees on (lib/playlists.ts). */
export const playlistShelf = pgTable("playlist_shelves", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  lists: jsonb("lists").$type<Playlist[]>().notNull(),
  ...timestamps,
});

/**
 * A piece somebody made and gave a link to (lib/made.ts): the recipe, never sound. Anybody with the link may
 * open it and go on from there. It outlives the account of whoever made it.
 */
export const madePiece = pgTable("made_pieces", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  project: jsonb("project").$type<Record<string, unknown>>().notNull(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof user.$inferSelect;
export type ModelKey = typeof modelKey.$inferSelect;
