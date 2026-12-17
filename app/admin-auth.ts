import {env} from "cloudflare:workers"
import {cookies,headers} from "next/headers"
import {adminSettings,sessionValid,SESSION_COOKIE} from "../lib/access"
import type {Access} from "../lib/schedule"

// Ephemeral signing key for the loopback-only development account.
let localSecret:string|undefined
export function settings(host:string){
 return adminSettings(import.meta.env.DEV,host,{
  username:env.SCHEDULE_ADMIN_USER||process.env.SCHEDULE_ADMIN_USER,
  password:env.SCHEDULE_ADMIN_PASSWORD||process.env.SCHEDULE_ADMIN_PASSWORD,
  secret:env.SCHEDULE_SESSION_SECRET||process.env.SCHEDULE_SESSION_SECRET
 },env.SCHEDULE_DEV_SESSION_SECRET||(localSecret??=crypto.randomUUID()+crypto.randomUUID()))
}
export async function adminPermission():Promise<Access>{
 const config=settings((await headers()).get("host")||"")
 const token=(await cookies()).get(SESSION_COOKIE)?.value
 return config&&await sessionValid(config,token)?"owner":"guest"
}
