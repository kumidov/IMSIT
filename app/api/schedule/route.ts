import {permission,readBoard,saveBoard} from "../../../db/timetable"
import {requestSchema,applyEdit,InputError} from "../../../lib/editor"
export const dynamic = 'force-dynamic'
function json(data:unknown,status=200){return Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}})}
export async function GET(){return json({board:await readBoard(),access:await permission()})}
export async function POST(request:Request){
 if(await permission()!=="owner")return json({error:"Доступ только для администратора"},403)
 if(request.headers.get("x-imsit-editor")!=="1"||!request.headers.get("content-type")?.startsWith("application/json")||request.headers.get("sec-fetch-site")==="cross-site")return json({error:"Недопустимый запрос"},403)
 const parse=requestSchema.safeParse(await request.json().catch(()=>null))
 if(!parse.success)return json({error:"Проверьте заполнение полей и дату занятия"},400)
 const {version,edit}=parse.data
 const current=await readBoard()
 const stale="Расписание изменилось. Обновите страницу и повторите действие."
 if(version!==current.version)return json({error:stale},409)
 try{
  const result=applyEdit(current,edit)
  await saveBoard(current,result)
  return json({board:result})
 }catch(e){
  if(e instanceof InputError)return json({error:e.message},422)
  if(/unique constraint failed/i.test(String(e)))return json({error:stale},409)
  console.error("Schedule save error",e)
  return json({error:"Не удалось сохранить изменения. Повторите попытку."},500)
 }
}
