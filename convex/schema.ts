import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
export default defineSchema({
  users: defineTable({ clerkId: v.string(), email: v.optional(v.string()), role: v.union(v.literal("admin"), v.literal("user")), trustedLender: v.boolean() }).index("by_clerk", ["clerkId"]),
  tools: defineTable({ ownerId: v.id("users"), name: v.string(), category: v.string(), condition: v.string(), description: v.string(), available: v.boolean() }).index("by_owner", ["ownerId"]).index("by_category", ["category"]),
  requests: defineTable({ toolId: v.id("tools"), borrowerId: v.id("users"), lenderId: v.id("users"), startDate: v.string(), endDate: v.string(), status: v.union(v.literal("pending"),v.literal("approved"),v.literal("declined"),v.literal("returned")), idempotencyKey: v.string() }).index("by_borrower",["borrowerId"]).index("by_lender",["lenderId"]).index("by_idempotency",["idempotencyKey"]),
  loans: defineTable({ requestId: v.id("requests"), toolId: v.id("tools"), borrowerId: v.id("users"), lenderId: v.id("users"), dueDate: v.string(), returnedAt: v.optional(v.number()), lastReminderAt: v.optional(v.number()), reminderCount: v.number() }).index("by_due",["dueDate"]),
  automationEvents: defineTable({ loanId: v.optional(v.id("loans")), requestId: v.optional(v.id("requests")), kind: v.string(), detail: v.string(), createdAt: v.number(), idempotencyKey: v.string() }).index("by_idempotency",["idempotencyKey"]),
});
