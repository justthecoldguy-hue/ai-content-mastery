export const runtime = "nodejs";
import {NextResponse} from "next/server";
import {supabaseAdmin} from "@/lib/supabase-admin";
import {verifyPaystackSignature} from "@/lib/paystack";
export async function POST(req:Request){
 const raw=await req.text();
 if(!verifyPaystackSignature(raw,req.headers.get("x-paystack-signature")))return NextResponse.json({error:"Invalid signature"},{status:401});
 let event:any;try{event=JSON.parse(raw)}catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}
 if(event.event!=="charge.success")return NextResponse.json({received:true});
 const reference=String(event.data?.reference||"");if(!reference)return NextResponse.json({error:"Missing reference"},{status:400});
 const key=process.env.PAYSTACK_SECRET_KEY;if(!key)return NextResponse.json({error:"Payment configuration missing"},{status:500});
 const verify=await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,{headers:{Authorization:`Bearer ${key}`},cache:"no-store"});
 const result=await verify.json();if(!verify.ok||!result.status||result.data.status!=="success")return NextResponse.json({error:"Payment not verified"},{status:400});
 const db=supabaseAdmin();
 const {data:attempt,error}=await db.from("payment_attempts").select("id,enrollment_id,amount_minor,currency,status").eq("provider_reference",reference).maybeSingle();
 if(error||!attempt)return NextResponse.json({error:"Payment attempt not found"},{status:404});
 if(Number(result.data.amount)!==Number(attempt.amount_minor)||String(result.data.currency).toUpperCase()!=="NGN"||attempt.currency!=="NGN")return NextResponse.json({error:"Amount or currency mismatch"},{status:400});
 // Atomic DB function ensures duplicate webhook deliveries cannot create duplicate commissions.
 const {error:finalizeError}=await db.rpc("finalize_paid_enrollment",{p_enrollment_id:attempt.enrollment_id,p_provider_event_id:`paystack_${reference}_charge.success`});
 if(!finalizeError)await db.from("payment_attempts").update({status:"paid"}).eq("id",attempt.id);
 if(finalizeError){console.error(finalizeError);return NextResponse.json({error:"Could not finalize payment"},{status:500})}
 return NextResponse.json({received:true});
}
