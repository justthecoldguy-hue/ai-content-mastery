import {NextResponse} from "next/server";
import {z} from "zod";
import {supabaseServer} from "@/lib/supabase-server";
import {supabaseAdmin} from "@/lib/supabase-admin";
const schema=z.object({status:z.enum(["approved","paid","rejected"]),adminNote:z.string().max(500).optional()});
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){
 const sb=await supabaseServer();const {data:{user}}=await sb.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const db=supabaseAdmin();const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(profile?.role!=="admin")return NextResponse.json({error:"Forbidden"},{status:403});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Invalid action"},{status:400});
 const {id}=await params;const {data:request}=await db.from("payout_requests").select("id,status").eq("id",id).single();
 if(!request)return NextResponse.json({error:"Payout not found"},{status:404});
 if(request.status==="paid"||request.status==="rejected")return NextResponse.json({error:"Payout is already final"},{status:409});
 const next=parsed.data.status;
 if(next==="paid"&&request.status!=="approved")return NextResponse.json({error:"Approve the payout before marking it paid"},{status:409});
 const {error}=await db.from("payout_requests").update({status:next,admin_note:parsed.data.adminNote||null,reviewed_at:new Date().toISOString()}).eq("id",id);
 if(error)return NextResponse.json({error:"Could not update payout"},{status:500});
 if(next==="paid"){
  const {data:alloc}=await db.from("payout_allocations").select("commission_id,amount_minor").eq("payout_request_id",id);
  // Full commission rows become paid only when their allocated total exhausts the commission.
  for(const a of alloc||[]){
   const {data:all}=await db.from("payout_allocations").select("amount_minor,payout_request_id").eq("commission_id",a.commission_id);
   const {data:ledger}=await db.from("commission_ledger").select("commission_amount_minor").eq("id",a.commission_id).single();
   const paidReqIds=(all||[]).map(x=>x.payout_request_id);
   const {data:paidReqs}=await db.from("payout_requests").select("id").in("id",paidReqIds).eq("status","paid");
   const paidIds=(paidReqs||[]).map(x=>x.id);
   const paidAllocated=(all||[]).filter(x=>paidIds.includes(x.payout_request_id)).reduce((sum,x)=>sum+Number(x.amount_minor),0);
   if(ledger&&paidAllocated>=Number(ledger.commission_amount_minor))await db.from("commission_ledger").update({status:"paid",updated_at:new Date().toISOString()}).eq("id",a.commission_id);
  }
 }
 await db.from("admin_audit_log").insert({admin_id:user.id,action:`payout.${next}`,target_id:id,details:{admin_note:parsed.data.adminNote||null}});
 return NextResponse.json({success:true});
}
