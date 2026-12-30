"use client";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useState } from "react";
const categories = ["all","power tools","garden","kitchen","camping","other"];
export default function Home() {
  const [category,setCategory]=useState("all");
  const tools = useQuery(api.tools.listPublic, category==="all" ? {} : { category });
  return <><h1>LendLoop</h1><p>Borrow what you need. Lend what you don&apos;t.</p>
  <label>Category <select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
  {tools===undefined ? <p>Loading tools…</p> : <div className="grid">{tools.map((t:any)=><article className="card" key={t._id}><h2>{t.name}</h2><p>{t.category}</p><p>{t.available?"Available":"Unavailable"}</p></article>)}</div>}
  </>;
}
