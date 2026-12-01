import {NextResponse} from "next/server";
import {z} from "zod";
import {supabaseServer} from "@/lib/supabase-server";
import {supabaseAdmin} from "@/lib/supabase-admin";
const schema=z.object({amountMinor:z.number().int().positive(),payoutMethod:z.string().min(2).max(40),payoutDetails:z.record(z.string(),z.string()).refine(v=>Object.keys(v).length<=8)});
export async function POST(req:Request){
 const sb=await supabaseServer();const {data:{user}}=await sb.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Invalid payout request"},{status:400});
 const min=Number(process.env.PAYOUT_MIN_MINOR||500000);if(parsed.data.amountMinor<min)return NextResponse.json({error:`Minimum payout is ₦${(min/100).toLocaleString("en-NG")}`},{status:400});
 const db=supabaseAdmin();const {error}=await db.rpc("request_commission_payout",{p_user_id:user.id,p_amount_minor:parsed.data.amountMinor,p_payout_method:parsed.data.payoutMethod,p_payout_details:parsed.data.payoutDetails});
 if(error)return NextResponse.json({error:error.message.includes("INSUFFICIENT")?"Insufficient approved commission balance":"Could not submit payout request"},{status:400});
 return NextResponse.json({success:true,message:"Payout request submitted for admin review."});
}
