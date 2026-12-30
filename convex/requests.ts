import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUser } from "./auth";
export const create = mutation({args:{toolId:v.id("tools"),startDate:v.string(),endDate:v.string(),idempotencyKey:v.string()},handler:async(ctx:any,a:any)=>{
  const u=await requireUser(ctx);
  const dup=await ctx.db.query("requests").withIndex("by_idempotency",(q:any)=>q.eq("idempotencyKey",a.idempotencyKey)).unique();
  if(dup) return dup._id; // idempotent retry
  const tool=await ctx.db.get(a.toolId); if(!tool||!tool.available)throw new Error("Tool unavailable");
  if(tool.ownerId===u._id)throw new Error("Cannot borrow your own tool");
  if(a.endDate<a.startDate)throw new Error("Invalid date range");
  const id=await ctx.db.insert("requests",{...a,borrowerId:u._id,lenderId:tool.ownerId,status:"pending"});
  await ctx.scheduler.runAfter(0,"automation:notifyRequest",{requestId:id,status:"pending"});
  return id;
}});
export const myRequests = query({args:{},handler:async(ctx:any)=>{const u=await requireUser(ctx);return await ctx.db.query("requests").withIndex("by_borrower",(q:any)=>q.eq("borrowerId",u._id)).collect();}});
export const incoming = query({args:{},handler:async(ctx:any)=>{const u=await requireUser(ctx);return await ctx.db.query("requests").withIndex("by_lender",(q:any)=>q.eq("lenderId",u._id)).collect();}});
export const decide = mutation({args:{requestId:v.id("requests"),approve:v.boolean()},handler:async(ctx:any,a:any)=>{
  const u=await requireUser(ctx); const r=await ctx.db.get(a.requestId); if(!r)throw new Error("Not found");
  if(r.lenderId!==u._id&&u.role!=="admin")throw new Error("Forbidden: only lender/admin decides");
  if(r.status!=="pending")throw new Error("Already decided");
  await ctx.db.patch(r._id,{status:a.approve?"approved":"declined"});
  if(a.approve){ await ctx.db.patch(r.toolId,{available:false});
    await ctx.db.insert("loans",{requestId:r._id,toolId:r.toolId,borrowerId:r.borrowerId,lenderId:r.lenderId,dueDate:r.endDate,reminderCount:0}); }
  await ctx.scheduler.runAfter(0,"automation:notifyRequest",{requestId:r._id,status:a.approve?"approved":"declined"});
}});
export const markReturned = mutation({args:{requestId:v.id("requests")},handler:async(ctx:any,a:any)=>{
  const u=await requireUser(ctx); const r=await ctx.db.get(a.requestId); if(!r)throw new Error("Not found");
  if(r.lenderId!==u._id&&r.borrowerId!==u._id&&u.role!=="admin")throw new Error("Forbidden");
  await ctx.db.patch(r._id,{status:"returned"}); await ctx.db.patch(r.toolId,{available:true});
  const loans=await ctx.db.query("loans").collect(); const loan=loans.find((l:any)=>l.requestId===r._id);
  if(loan)await ctx.db.patch(loan._id,{returnedAt:Date.now()});
}});
export const allLoansAdmin = query({args:{},handler:async(ctx:any)=>{const u=await requireUser(ctx); if(u.role!=="admin")throw new Error("Admin only"); return await ctx.db.query("loans").collect();}});
