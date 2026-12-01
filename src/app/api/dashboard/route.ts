import {NextResponse} from "next/server";
import {supabaseServer} from "@/lib/supabase-server";
import {supabaseAdmin} from "@/lib/supabase-admin";
export async function GET(){
 const sb=await supabaseServer();const {data:{user}}=await sb.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const db=supabaseAdmin();
 const [{data:profile},{data:enrollments},{data:commissions},{data:payouts}] = await Promise.all([
 db.from("profiles").select("display_name,referral_code").eq("id",user.id).maybeSingle(),
 db.from("enrollments").select("id,status,amount_minor,currency,created_at").eq("user_id",user.id),
 db.from("commission_ledger").select("commission_amount_minor,currency,status,created_at").eq("referrer_id",user.id),
 db.from("payout_requests").select("amount_minor,currency,status,created_at").eq("user_id",user.id)
 ]);
 return NextResponse.json({profile,enrollments:enrollments||[],commissions:commissions||[],payouts:payouts||[]});
}
