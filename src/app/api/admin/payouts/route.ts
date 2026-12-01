import {NextResponse} from "next/server";
import {supabaseServer} from "@/lib/supabase-server";
import {supabaseAdmin} from "@/lib/supabase-admin";
export async function GET(){
 const sb=await supabaseServer();const {data:{user}}=await sb.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const {data:profile}=await supabaseAdmin().from("profiles").select("role").eq("id",user.id).single();
 if(profile?.role!=="admin")return NextResponse.json({error:"Forbidden"},{status:403});
 const {data,error}=await supabaseAdmin().from("payout_requests").select("*").order("created_at",{ascending:false}).limit(100);
 if(error)return NextResponse.json({error:"Could not load payouts"},{status:500});return NextResponse.json({payouts:data});
}
