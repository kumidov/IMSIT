import {settings} from "../../admin-auth"
import {credentialsMatch,issueSession,SESSION_COOKIE,SESSION_SECONDS} from "../../../lib/access"

export const dynamic="force-dynamic"
function json(data:unknown,status=200,cookie?:string){
 return Response.json(data,{status,headers:{"Cache-Control":"no-store",...(cookie?{"Set-Cookie":cookie}:{})}})
}
export async function POST(request:Request){
 const url=new URL(request.url)
 if(request.headers.get("x-imsit-auth")!=="1"||!request.headers.get("content-type")?.startsWith("application/json")||request.headers.get("sec-fetch-site")==="cross-site"||
    (request.headers.has("origin")&&request.headers.get("origin")!==url.origin)){
  return json({error:"Недопустимый запрос"},403)
 }
 const secure=url.protocol==="https:"?"; Secure":""
 const body=await request.json().catch(()=>null)
 const data=body!==null&&typeof body==="object"?body as Record<string,unknown>:null
 if(data?.action==="logout")return json({access:"guest"},200,`${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict${secure}`)
 const config=settings(url.host)
 if(!config)return json({error:"Вход администратора не настроен"},503)
 if(typeof data?.username!=="string"||typeof data?.password!=="string"||data.username.length>128||data.password.length>256||
    !await credentialsMatch(config,data.username,data.password))return json({error:"Неверный логин или пароль"},401)
 const token=await issueSession(config)
 return json({access:"owner"},200,`${SESSION_COOKIE}=${token}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; SameSite=Strict${secure}`)
}
