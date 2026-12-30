import { pgTable, varchar, uuid, boolean, timestamp, integer } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  username: varchar({ length: 50 }).unique().notNull(),
  email: varchar({ length: 255 }).unique().notNull(),
  password: varchar({ length: 255 }).notNull(),
  isEmailVerified: boolean().notNull().default(false),
  tokenVersion: integer("token_version").notNull().default(0),
  emailVerificationToken: varchar({ length: 255 }).unique(), // will be generate later
  emailVerificationTokenExpiry: timestamp({ withTimezone: true }),
  forgotPasswordToken: varchar({ length: 255 }).unique(), // will be generate later
  forgotPasswordTokenExpiry: timestamp({ withTimezone: true }),
  refreshToken: varchar({ length: 255 }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// infered types
export type IUser = typeof usersTable.$inferSelect;
export type INewUser = typeof usersTable.$inferInsert;
