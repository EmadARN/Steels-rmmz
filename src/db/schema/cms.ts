import { pgTable, text, boolean, timestamp, integer } from "drizzle-orm/pg-core";

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
  group: text("group").notNull().default("general"),
});

export const cmsPages = pgTable("cms_pages", {
  slug: text("slug").primaryKey(),
  titleEn: text("title_en").notNull(),
  titleFa: text("title_fa").notNull(),
  titleZh: text("title_zh").notNull(),
  bodyEn: text("body_en").notNull().default(""),
  bodyFa: text("body_fa").notNull().default(""),
  bodyZh: text("body_zh").notNull().default(""),
  isPublished: boolean("is_published").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const faqs = pgTable("faqs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  questionEn: text("question_en").notNull(),
  questionFa: text("question_fa").notNull(),
  questionZh: text("question_zh").notNull(),
  answerEn: text("answer_en").notNull(),
  answerFa: text("answer_fa").notNull(),
  answerZh: text("answer_zh").notNull(),
  sort: integer("sort").notNull().default(0),
  isPublished: boolean("is_published").notNull().default(true),
});

export const contactRequests = pgTable("contact_requests", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  locale: text("locale").notNull().default("en"),
  status: text("status").notNull().default("new"), // new | handled
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
