import type { connections, conversationMembers, conversations, listings, matches, members, messages, reviews } from "@/db/schema";

export type { Chapter, Signature } from "@/db/schema";

export type Member = typeof members.$inferSelect;
export type Listing = typeof listings.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Connection = typeof connections.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;

export type MemberStatus = Member["status"];
export type Country = Member["from"];
export type ListingType = Listing["type"];
export type MatchStatus = Match["status"];
export type ConnectionKind = Connection["kind"];

/** Shape of the demo seed (insert rows). */
export type SeedData = {
  members: (typeof members.$inferInsert)[];
  listings: (typeof listings.$inferInsert)[];
  matches: (typeof matches.$inferInsert)[];
  reviews: (typeof reviews.$inferInsert)[];
  connections: (typeof connections.$inferInsert)[];
  conversations: (typeof conversations.$inferInsert)[];
  conversationMembers: (typeof conversationMembers.$inferInsert)[];
  messages: (typeof messages.$inferInsert)[];
};
