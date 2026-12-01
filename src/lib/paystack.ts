import { createHmac, timingSafeEqual } from "node:crypto";
export async function initializePaystack(email:string,amount:number,reference:string,callback_url:string,metadata:Record<string,string>){
 const key=process.env.PAYSTACK_SECRET_KEY;if(!key)throw new Error("Missing Paystack key");
 const r=await fetch("https://api.paystack.co/transaction/initialize",{method:"POST",headers:{"Authorization":`Bearer ${key}`,"Content-Type":"application/json"},body:JSON.stringify({email,amount,reference,callback_url,currency:"NGN",metadata}),cache:"no-store"});
 const j=await r.json();if(!r.ok||!j.status)throw new Error("Paystack initialization failed");return j.data as {authorization_url:string};
}
export function verifyPaystackSignature(raw:string,signature:string|null){
 const key=process.env.PAYSTACK_SECRET_KEY;if(!key||!signature)return false;
 const expected=createHmac("sha512",key).update(raw).digest("hex");
 try{return timingSafeEqual(Buffer.from(expected),Buffer.from(signature))}catch{return false}
}
