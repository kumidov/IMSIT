import {z} from 'zod'
import {type Board,type Lesson,type Group,type Update, kinds,pretty,plus,moscowNow} from "./schedule"

const field=(max:number)=>z.string().trim().min(1).max(max)
const time=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const date=z.string().regex(/^20\d\d-\d\d-\d\d$/).refine(v=>Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v)
const id=field(80)
export const command=z.discriminatedUnion("action",[
 z.object({action:z.literal("lesson"),id:id.optional(),groupId:id,day:date,start:time,end:time,kind:z.enum(kinds),subject:field(120),teacher:z.string().trim().max(100),room:field(60),note:z.string().trim().max(600),repeats:z.number().int().min(1).max(24).optional()}),
 z.object({action:z.literal("deleteLesson"),id}),
 z.object({action:z.literal("group"),id:id.optional(),name:field(30),course:z.string().trim().max(100)}),
 z.object({action:z.literal("deleteGroup"),id}),
 z.object({action:z.literal("clearDemo")}),
])
export const requestSchema=z.object({version:z.number().int().nonnegative(),edit:command})
export type Edit=z.infer<typeof command>
export class InputError extends Error{}
const norm=(s:string)=>s.toLowerCase().replace(/ё/g,"е").replace(/[.\s–—-]+/g,"")
const roomKey=(s:string)=>norm(s).replace(/^(аудитория|ауд|кабинет|каб)№?/,"")
function conflict(all:Lesson[],item:Lesson){
 for (const l of all){
  if(l.id===item.id||l.day!==item.day||l.end<=item.start||l.start>=item.end)continue
  const reason=l.groupId===item.groupId?"У группы уже есть занятие":norm(item.teacher)&&norm(l.teacher)===norm(item.teacher)?"Преподаватель занят":roomKey(l.room)===roomKey(item.room)&&!['онлайн','дистанционно'].includes(roomKey(item.room))?"Аудитория занята":""
  if(reason)throw new InputError(reason+' '+pretty(l.day)+', '+l.start+'–'+l.end+' («'+l.subject+'»). Выберите другое время.'+(l.sample?' Можно убрать демозанятия в панели администратора.':''))
 }
}
export function applyEdit(board:Board,edit:Edit):Board{
 let groups=[...board.groups],lessons=[...board.lessons]
 const version=board.version+1
 const event:Update={version,at:moscowNow(),title:"",message:"",day:"",groupId:""}
 const group=(id:string)=>{const g=groups.find(g=>g.id===id);if(!g)throw new InputError("Группа не найдена");return g}
 function describe(l:Lesson){event.message=l.subject+' · '+group(l.groupId).name+' · '+pretty(l.day)+' в '+l.start;event.day=l.day;event.groupId=l.groupId}
 switch(edit.action){
  case "clearDemo":{
   lessons=lessons.filter(l=>!l.sample)
   groups=groups.filter(g=>!g.sample||lessons.some(l=>l.groupId===g.id)).map(g=>g.sample?{...g,sample:false}:g)
   if(!groups.length)groups=[{...board.groups[0],sample:false}]
   event.title="Демоданные удалены"
   event.message="В расписании остались только ваши занятия."
   break
  }
  case "group":{
   if(groups.some(g=>g.id!==edit.id&&norm(g.name)===norm(edit.name)))throw new InputError("Группа с таким названием уже есть")
   if(edit.id)group(edit.id)
   const g:Group={id:edit.id||crypto.randomUUID(),course:edit.course,name:edit.name,sample:false}
   groups=edit.id?groups.map(a=>a.id===edit.id?g:a):[...groups,g]
   event.title=edit.id?"Группа изменена":"Группа добавлена";event.message=g.name;event.groupId=g.id
   break
  }
  case "deleteGroup":{
   const g=group(edit.id)
   if(groups.length===1)throw new InputError("Оставьте хотя бы одну группу")
   if(lessons.some(l=>l.groupId===edit.id))throw new InputError("Сначала перенесите или удалите все занятия этой группы")
   groups=groups.filter(a=>a.id!==edit.id)
   event.title="Группа удалена";event.message=g.name;break
  }
  case "lesson":{
   const {repeats=1,action,id,...fields}=edit
   if(id&&!lessons.some(l=>l.id===id))throw new InputError("Занятие уже удалено")
   if(edit.start>=edit.end)throw new InputError("Окончание должно быть позже начала")
   if(id&&repeats>1)throw new InputError("Повтор доступен при добавлении занятия")
   group(fields.groupId)
   for(let i=0;i<repeats;i++){
    const l:Lesson={...fields,id:id||crypto.randomUUID(),day:plus(fields.day,i*7),sample:false}
    if(!l.day.startsWith('20'))throw new InputError("Дата выходит за пределы календаря")
    conflict(lessons,l)
    if(i===0)describe(l)
    lessons=id?lessons.map(a=>a.id===id?l:a):[...lessons,l]
   }
   event.title=id?"Занятие изменено":repeats>1?"Добавлены занятия на "+repeats+" нед.":"Занятие добавлено"
   break
  }
  case "deleteLesson":{
   const l=lessons.find(a=>a.id===edit.id)
   if(!l)throw new InputError("Занятие не найдено")
   event.title="Занятие отменено";describe(l)
   lessons=lessons.filter(a=>a.id!==edit.id);break
  }
 }
 return {groups,lessons,changes:[event,...board.changes].slice(0,30),version}
}
