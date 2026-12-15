import { relations } from "drizzle-orm";
import { boolean, date, doublePrecision, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const memberStatus = pgEnum("member_status", ["pending", "approved", "declined"]);
export const memberRole = pgEnum("member_role", ["member", "staff"]);
export const country = pgEnum("country", ["AU", "NZ", "GB", "IE", "ZA", "CA", "US", "OTHER"]);
export const intent = pgEnum("intent", ["host", "guest", "both"]);
export const listingType = pgEnum("listing_type", ["room", "home"]);
export const matchStatus = pgEnum("match_status", ["requested", "introduced", "agreement", "payment", "confirmed", "declined"]);
export const reviewRole = pgEnum("review_role", ["guest", "host"]);
export const connectionKind = pgEnum("connection_kind", ["friend", "flatmate", "uni", "colleague", "family", "teammate"]);
export const conversationKind = pgEnum("conversation_kind", ["direct", "match"]);

export type Signature = { name: string; at: string };
/** A chapter of someone's life: "Studied in Paris, 2016–2018". */
export type Chapter = { place: string; what: string; from: number; to: number };

const createdAt = () => timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow();

export const members = pgTable(
  "members",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    from: country("from").notNull(),
    area: text("area").notNull(),
    occupation: text("occupation").notNull(),
    instagram: text("instagram"),
    intent: intent("intent").notNull(),
    about: text("about").notNull().default(""),
    applicationLink: text("application_link"),
    status: memberStatus("status").notNull().default("pending"),
    /** "staff" can use the Kiki team desk. */
    role: memberRole("role").notNull().default("member"),
    /** scrypt hash, see lib/auth.ts. Null until the member sets a password. */
    passwordHash: text("password_hash"),
    /** Member id of whoever vouched for them, or "kiki" when the team approved an application. */
    vouchedBy: text("vouched_by"),
    inviteCode: text("invite_code").notNull(),
    // ---- trust layer: who you are, for mutual-friend matching
    hometown: text("hometown"),
    university: text("university"),
    chapters: jsonb("chapters").$type<Chapter[]>().notNull().default([]),
    /** Gyms, run clubs, cafés, teams they're a regular at. */
    spots: text("spots").array().notNull().default([]),
    /** Places they want to try or join. */
    wishlist: text("wishlist").array().notNull().default([]),
    interests: text("interests").array().notNull().default([]),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("members_email_idx").on(t.email), uniqueIndex("members_invite_code_idx").on(t.inviteCode), index("members_status_idx").on(t.status)],
);

export const listings = pgTable(
  "listings",
  {
    id: text("id").primaryKey(),
    hostId: text("host_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    type: listingType("type").notNull(),
    title: text("title").notNull(),
    area: text("area").notNull(),
    bedrooms: integer("bedrooms").notNull().default(1),
    flatmates: integer("flatmates").notNull().default(0),
    nightlyRate: integer("nightly_rate").notNull(), // GBP
    availableFrom: date("available_from", { mode: "string" }).notNull(),
    availableTo: date("available_to", { mode: "string" }).notNull(),
    description: text("description").notNull(),
    houseNotes: text("house_notes").notNull().default(""),
    amenities: text("amenities").array().notNull().default([]),
    photos: text("photos").array().notNull().default([]),
    /** Approximate location (street level, never the exact door). */
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("listings_host_idx").on(t.hostId), index("listings_area_idx").on(t.area)],
);

export const matches = pgTable(
  "matches",
  {
    id: text("id").primaryKey(),
    listingId: text("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
    guestId: text("guest_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    hostId: text("host_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    guestNote: text("guest_note").notNull(),
    kikiNote: text("kiki_note"),
    status: matchStatus("status").notNull().default("requested"),
    guestOk: boolean("guest_ok").notNull().default(false),
    hostOk: boolean("host_ok").notNull().default(false),
    guestSignature: jsonb("guest_signature").$type<Signature>(),
    hostSignature: jsonb("host_signature").$type<Signature>(),
    paidAt: timestamp("paid_at", { withTimezone: true, mode: "string" }),
    createdAt: createdAt(),
  },
  (t) => [index("matches_guest_idx").on(t.guestId), index("matches_host_idx").on(t.hostId), index("matches_status_idx").on(t.status)],
);

export const reviews = pgTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    matchId: text("match_id").references(() => matches.id, { onDelete: "set null" }),
    authorId: text("author_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    subjectId: text("subject_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    authorRole: reviewRole("author_role").notNull(),
    area: text("area").notNull(),
    nights: integer("nights").notNull(),
    body: text("body").notNull(),
    /** Short guest book tags, e.g. "Left it spotless". */
    highlights: text("highlights").array().notNull().default([]),
    createdAt: createdAt(),
  },
  (t) => [index("reviews_subject_idx").on(t.subjectId), uniqueIndex("reviews_match_author_idx").on(t.matchId, t.authorId)],
);

/** Signed-in sessions. The cookie holds a random token; only its SHA-256 hash is stored. */
export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    memberId: text("member_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_member_idx").on(t.memberId)],
);

/** People who know each other outside Kiki. Stored once per pair with aId < bId. */
export const connections = pgTable(
  "connections",
  {
    aId: text("a_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    bId: text("b_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    kind: connectionKind("kind").notNull().default("friend"),
    how: text("how").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.aId, t.bId] }), index("connections_b_idx").on(t.bId)],
);

export const conversations = pgTable(
  "conversations",
  {
    id: text("id").primaryKey(),
    kind: conversationKind("kind").notNull(),
    matchId: text("match_id").references(() => matches.id, { onDelete: "cascade" }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("conversations_match_idx").on(t.matchId)],
);

export const conversationMembers = pgTable(
  "conversation_members",
  {
    conversationId: text("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    memberId: text("member_id").notNull().references(() => members.id, { onDelete: "cascade" }),
    lastReadAt: timestamp("last_read_at", { withTimezone: true, mode: "string" }),
  },
  (t) => [primaryKey({ columns: [t.conversationId, t.memberId] }), index("conversation_members_member_idx").on(t.memberId)],
);

export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    /** null = sent by Kiki. */
    authorId: text("author_id").references(() => members.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId, t.createdAt)],
);

// ---- relations (for db.query.* with `with`) --------------------------------

export const membersRelations = relations(members, ({ many }) => ({ listings: many(listings) }));

export const listingsRelations = relations(listings, ({ one }) => ({
  host: one(members, { fields: [listings.hostId], references: [members.id] }),
}));

export const matchesRelations = relations(matches, ({ one }) => ({
  listing: one(listings, { fields: [matches.listingId], references: [listings.id] }),
  guest: one(members, { fields: [matches.guestId], references: [members.id], relationName: "guest" }),
  host: one(members, { fields: [matches.hostId], references: [members.id], relationName: "host" }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  author: one(members, { fields: [reviews.authorId], references: [members.id], relationName: "author" }),
  subject: one(members, { fields: [reviews.subjectId], references: [members.id], relationName: "subject" }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  match: one(matches, { fields: [conversations.matchId], references: [matches.id] }),
  members: many(conversationMembers),
  messages: many(messages),
}));

export const conversationMembersRelations = relations(conversationMembers, ({ one }) => ({
  conversation: one(conversations, { fields: [conversationMembers.conversationId], references: [conversations.id] }),
  member: one(members, { fields: [conversationMembers.memberId], references: [members.id] }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, { fields: [messages.conversationId], references: [conversations.id] }),
  author: one(members, { fields: [messages.authorId], references: [members.id] }),
}));
