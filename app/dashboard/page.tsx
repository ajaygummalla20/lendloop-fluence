"use client";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect, useState } from "react";
export default function Dashboard(){
  const ensure=useMutation(api.users.ensure);
  const me=useQuery(api.users.me);
  const tools=useQuery(api.tools.listAll,{});
  const mine=useQuery(api.tools.myListings);
  const myReq=useQuery(api.requests.myRequests);
  const incoming=useQuery(api.requests.incoming);
  const activity=useQuery(api.automation.recentActivity);
  const createTool=useMutation(api.tools.create);
  const removeTool=useMutation(api.tools.remove);
  const createReq=useMutation(api.requests.create);
  const decide=useMutation(api.requests.decide);
  const returned=useMutation(api.requests.markReturned);
  const [form,setForm]=useState({name:"",category:"garden",condition:"good",description:""});
  const [dates,setDates]=useState({startDate:"",endDate:""});
  useEffect(()=>{ensure({}).catch(()=>{});},[ensure]);
  return <><h1>Dashboard</h1><p>Role: {me?.role ?? "…"} {me?.trustedLender?"· Trusted Lender":""}</p>
  <section><h2>List a tool</h2>
    {(["name","condition","description"] as const).map(k=><label key={k}>{k}<input value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}
    <label>category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["power tools","garden","kitchen","camping","other"].map(c=><option key={c}>{c}</option>)}</select></label>
    <button onClick={()=>createTool(form)}>List tool</button></section>
  <section><h2>All tools</h2>
    <label>From<input type="date" onChange={e=>setDates({...dates,startDate:e.target.value})}/></label>
    <label>To<input type="date" onChange={e=>setDates({...dates,endDate:e.target.value})}/></label>
    <div className="grid">{tools?.map((t:any)=><article className="card" key={t._id}><h3>{t.name}</h3><p>{t.category} · {t.condition}</p><p>{t.description}</p><p>{t.available?"Available":"Unavailable"}</p>
    <button disabled={!t.available} onClick={()=>createReq({toolId:t._id,...dates,idempotencyKey:crypto.randomUUID()})}>Request to borrow</button></article>)}</div></section>
  <section><h2>My listings</h2>{mine?.map((t:any)=><p key={t._id}>{t.name} <button onClick={()=>removeTool({toolId:t._id})}>Remove</button></p>)}</section>
  <section><h2>My requests</h2>{myReq?.map((r:any)=><p key={r._id}>{r.startDate}→{r.endDate} · {r.status} {r.status==="approved"&&<button onClick={()=>returned({requestId:r._id})}>Mark returned</button>}</p>)}</section>
  <section><h2>Incoming requests</h2>{incoming?.map((r:any)=><p key={r._id}>{r.startDate}→{r.endDate} · {r.status} {r.status==="pending"&&<><button onClick={()=>decide({requestId:r._id,approve:true})}>Approve</button><button onClick={()=>decide({requestId:r._id,approve:false})}>Decline</button></>}</p>)}</section>
  <section><h2>Automation activity</h2>{activity?.map((e:any)=><p key={e._id}>{e.kind}: {e.detail} · {new Date(e.createdAt).toLocaleString()}</p>)}</section>
  </>;
}
