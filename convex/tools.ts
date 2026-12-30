import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUser, requireAdmin } from "./auth";
// Public: name/category/availability only — no owner details (data minimisation).
export const listPublic = query({args:{category:v.optional(v.string())},handler:async(ctx:any,args:any)=>{
  const rows = args.category ? await ctx.db.query("tools").withIndex("by_category",(q:any)=>q.eq("category",args.category)).collect() : await ctx.db.query("tools").collect();
  return rows.map((t:any)=>({_id:t._id,name:t.name,category:t.category,available:t.available}));
}});
export const listAll = query({args:{category:v.optional(v.string())},handler:async(ctx:any,args:any)=>{await requireUser(ctx);
  return args.category ? await ctx.db.query("tools").withIndex("by_category",(q:any)=>q.eq("category",args.category)).collect() : await ctx.db.query("tools").collect();}});
export const myListings = query({args:{},handler:async(ctx:any)=>{const u=await requireUser(ctx); return await ctx.db.query("tools").withIndex("by_owner",(q:any)=>q.eq("ownerId",u._id)).collect();}});
export const create = mutation({args:{name:v.string(),category:v.string(),condition:v.string(),description:v.string()},handler:async(ctx:any,a:any)=>{const u=await requireUser(ctx); return await ctx.db.insert("tools",{...a,ownerId:u._id,available:true});}});
export const update = mutation({args:{toolId:v.id("tools"),name:v.string(),category:v.string(),condition:v.string(),description:v.string()},handler:async(ctx:any,a:any)=>{const u=await requireUser(ctx);const t=await ctx.db.get(a.toolId); if(!t)throw new Error("Not found"); if(t.ownerId!==u._id&&u.role!=="admin")throw new Error("Forbidden"); const {toolId,...rest}=a; await ctx.db.patch(toolId,rest);}});
export const remove = mutation({args:{toolId:v.id("tools")},handler:async(ctx:any,a:any)=>{const u=await requireUser(ctx);const t=await ctx.db.get(a.toolId); if(!t)throw new Error("Not found"); if(t.ownerId!==u._id&&u.role!=="admin")throw new Error("Forbidden"); await ctx.db.delete(a.toolId);}});
