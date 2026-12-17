export const SESSION_COOKIE = "imsit_admin"
export const SESSION_SECONDS = 8 * 60 * 60
export type AdminSettings = {username:string,password:string,secret:string}

export function isLoopbackHost(host:string){
 try{return ["localhost","127.0.0.1","[::1]"].includes(new URL("http://"+host).hostname)}
 catch{return false}
}

const encode = (s:string)=>new TextEncoder().encode(s)
function hex(bytes:Uint8Array){return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("")}
async function key(secret:string){
 return crypto.subtle.importKey("raw",encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])
}

export function adminSettings(dev:boolean,host:string,env:{username?:string,password?:string,secret?:string},localSecret:string):AdminSettings|null{
 if(env.password && env.secret && env.password.length>=12 && env.secret.length>=32 && env.password!=="admin"){
  return {username:env.username||"admin",password:env.password,secret:env.secret}
 }
 if(dev && isLoopbackHost(host) && !env.password && !env.secret){
  return {username:"admin",password:"admin",secret:localSecret}
 }
 return null
}

export async function credentialsMatch(settings:AdminSettings,user:string,password:string){
 const k=await key(settings.secret)
 const sig=await crypto.subtle.sign("HMAC",k,encode(JSON.stringify([settings.username,settings.password])))
 return crypto.subtle.verify("HMAC",k,sig,encode(JSON.stringify([user,password])))
}

export async function issueSession(settings:AdminSettings,now=Date.now()){
 const body=String(now+SESSION_SECONDS*1000)+"."+crypto.randomUUID()
 const sig=await crypto.subtle.sign("HMAC",await key(settings.secret),encode(body))
 return body+"."+hex(new Uint8Array(sig))
}

export async function sessionValid(settings:AdminSettings,token:string|undefined,now=Date.now()){
 if(!token)return false
 const [expiry,nonce,sig,...rest]=token.split(".")
 if(rest.length||!/^\d{13}$/.test(expiry||"")||!/^[-a-f0-9]{36}$/.test(nonce||"")||!/^[a-f0-9]{64}$/.test(sig||"")||Number(expiry)<=now)return false
 const bytes=Uint8Array.from(sig.match(/../g)!,x=>parseInt(x,16))
 return crypto.subtle.verify("HMAC",await key(settings.secret),bytes,encode(expiry+"."+nonce))
}
