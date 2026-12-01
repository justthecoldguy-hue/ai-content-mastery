"use client";
import {useState,type FormEvent} from "react";
import {supabaseBrowser} from "@/lib/supabase-browser";
import {useRouter} from "next/navigation";
export default function AuthForm({mode}:{mode:"login"|"signup"}){
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState(""),[busy,setBusy]=useState(false),[msg,setMsg]=useState("");
 const router=useRouter();
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMsg("");
  const supabase=supabaseBrowser();
  const referral=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("ref"):null;
  const result=mode==="signup"?await supabase.auth.signUp({email,password,options:{data:{display_name:name,referral_code:referral||undefined}}}):await supabase.auth.signInWithPassword({email,password});
  setBusy(false);if(result.error){setMsg(result.error.message);return}
  if(mode==="signup"&&!result.data.session){setMsg("Check your email to confirm your account, then sign in.");return}
  router.push("/dashboard");router.refresh();
 }
 return <form className="authcard" onSubmit={submit}><div className="eyebrow">{mode==="signup"?"Create your account":"Welcome back"}</div><h1>{mode==="signup"?"Join the masterclass":"Sign in"}</h1><p className="muted">Access your learning space and creator dashboard.</p>{mode==="signup"&&<><label>Your name</label><input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></>}<label>Email address</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/><label>Password</label><input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signup"?"new-password":"current-password"}/>{msg&&<p className="error">{msg}</p>}<div className="spacer"/><button className="btn wide" disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create account":"Sign in"}</button><p className="notice">{mode==="signup"?"Already registered? ":"New here? "}<a className="gold" href={mode==="signup"?"/login":"/signup"}>{mode==="signup"?"Sign in":"Create an account"}</a></p></form>
}
