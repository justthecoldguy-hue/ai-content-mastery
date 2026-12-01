import {redirect} from "next/navigation";
import Link from "next/link";
import {supabaseServer} from "@/lib/supabase-server";
import {supabaseAdmin} from "@/lib/supabase-admin";
export default async function AdminPayouts(){
 const sb=await supabaseServer();const {data:{user}}=await sb.auth.getUser();if(!user)redirect("/login");
 const db=supabaseAdmin();const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).single();if(profile?.role!=="admin")redirect("/dashboard");
 const {data:payouts}=await db.from("payout_requests").select("id,user_id,amount_minor,currency,status,payout_method,payout_details,created_at").order("created_at",{ascending:false}).limit(100);
 return <><header className="shell nav"><Link className="brand" href="/">AI <span>CONTENT</span> MASTERY</Link><Link className="btn ghost" href="/dashboard">Student dashboard</Link></header><main className="shell content"><div className="eyebrow">Administration</div><h1>Payout review</h1><p className="muted">Review affiliate payout requests. Approving a request does not send money; mark it paid only after you complete the transfer.</p>{(payouts||[]).map(p=><section className="panel" key={p.id}><div className="rowitem"><b>₦{(Number(p.amount_minor)/100).toLocaleString("en-NG")}</b><span className="gold">{p.status.toUpperCase()}</span></div><p className="notice">User: {p.user_id} · Method: {p.payout_method||"Not specified"} · {new Date(p.created_at).toLocaleString()}</p><pre style={{whiteSpace:"pre-wrap",color:"#aaa"}}>{JSON.stringify(p.payout_details,null,2)}</pre><p className="notice">Review action endpoint: PATCH /api/admin/payouts/{p.id} with JSON status approved, paid or rejected. A transfer must be made manually before marking it paid.</p></section>)}{!payouts?.length&&<p className="muted">No payout requests yet.</p>}</main></>
}
