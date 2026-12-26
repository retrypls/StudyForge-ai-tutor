import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const profile = pgTable(
  "profile",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    grade: text("grade").notNull().default("10"),
    board: text("board").notNull().default("CBSE"),
    name: text("name"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("profile_userId_idx").on(table.userId)],
);

export const material = pgTable(
  "material",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    sourceType: text("source_type").notNull().default("text"),
    subject: text("subject").notNull().default("General"),
    text: text("text").notNull(),
    files: jsonb("files").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("material_userId_idx").on(table.userId)],
);

export const worksheet = pgTable(
  "worksheet",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    materialId: uuid("material_id").references(() => material.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    subject: text("subject").notNull().default("General"),
    difficulty: text("difficulty").notNull().default("medium"),
    mode: text("mode").notNull().default("practice"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("worksheet_userId_idx").on(table.userId)],
);

export const question = pgTable(
  "question",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worksheetId: uuid("worksheet_id")
      .notNull()
      .references(() => worksheet.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    type: text("type").notNull(),
    prompt: text("prompt").notNull(),
    options: jsonb("options").$type<string[]>().notNull().default([]),
    answer: jsonb("answer").$type<Record<string, unknown>>().notNull(),
    explanation: text("explanation"),
    hint: text("hint"),
  },
  (table) => [index("question_worksheetId_idx").on(table.worksheetId)],
);

export const attempt = pgTable(
  "attempt",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    worksheetId: uuid("worksheet_id")
      .notNull()
      .references(() => worksheet.id, { onDelete: "cascade" }),
    mode: text("mode").notNull().default("practice"),
    score: integer("score").notNull().default(0),
    total: integer("total").notNull().default(0),
    correct: integer("correct").notNull().default(0),
    answers: jsonb("answers")
      .$type<Record<string, unknown>[]>()
      .notNull()
      .default([]),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("attempt_userId_idx").on(table.userId)],
);

export type Profile = typeof profile.$inferSelect;
export type Material = typeof material.$inferSelect;
export type Worksheet = typeof worksheet.$inferSelect;
export type Question = typeof question.$inferSelect;
export type Attempt = typeof attempt.$inferSelect;
