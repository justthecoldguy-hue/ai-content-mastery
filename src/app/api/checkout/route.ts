export const runtime = "nodejs";
import {NextResponse} from "next/server";
import {z} from "zod";
import {supabaseServer} from "@/lib/supabase-server";
import {supabaseAdmin} from "@/lib/supabase-admin";
import {initializePaystack} from "@/lib/paystack";
const schema=z.object({courseId:z.string().uuid()});
export async function POST(req:Request){
 try{
  const sb=await supabaseServer();const {data:{user}}=await sb.auth.getUser();
  if(!user?.email)return NextResponse.json({error:"Sign in before checkout"},{status:401});
  let body:any={};const type=req.headers.get("content-type")||"";
  if(type.includes("application/json"))body=await req.json();else{const f=await req.formData();body={courseId:f.get("courseId")};}
  const parsed=schema.safeParse(body);if(!parsed.success)return NextResponse.json({error:"Invalid course"},{status:400});
  const db=supabaseAdmin();
  const {data:course}=await db.from("courses").select("id,title,price_minor,currency,published").eq("id",parsed.data.courseId).eq("published",true).single();
  if(!course||course.currency!=="NGN")return NextResponse.json({error:"Course unavailable"},{status:404});
  const {data:existing}=await db.from("enrollments").select("id,status").eq("user_id",user.id).eq("course_id",course.id).maybeSingle();
  if(existing?.status==="paid")return NextResponse.json({error:"Already enrolled"},{status:409});
  const reference=`acm_${crypto.randomUUID().replaceAll("-","")}`;
  const {data:enrollment,error}=await db.from("enrollments").upsert({user_id:user.id,course_id:course.id,provider:"paystack",provider_reference:reference,amount_minor:course.price_minor,currency:"NGN",status:"pending"},{onConflict:"user_id,course_id"}).select("id").single();
  if(error||!enrollment)throw error||new Error("Enrollment could not be created");
  const {error:attemptError}=await db.from("payment_attempts").insert({enrollment_id:enrollment.id,provider_reference:reference,amount_minor:course.price_minor,currency:"NGN",status:"initialized"});
  if(attemptError)throw attemptError;
  const payment=await initializePaystack(user.email,Number(course.price_minor),reference,`${process.env.NEXT_PUBLIC_SITE_URL}/checkout/complete?reference=${reference}`,{user_id:user.id,course_id:course.id});
  if(type.includes("application/json"))return NextResponse.json({authorizationUrl:payment.authorization_url,reference});
  return NextResponse.redirect(payment.authorization_url,303);
 }catch(e){console.error("checkout",e);return NextResponse.json({error:"Could not start checkout"},{status:500})}
}
