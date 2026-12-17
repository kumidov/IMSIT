import {type ReactNode, useEffect, useRef, useState} from "react"
import {CalendarDays,ChevronDown,Clock3,MapPin,UserRound,UsersRound,Trash2,X,Save,Check} from "lucide-react"
import {type Board,type Lesson,type Group,slots,rooms,pretty,kinds,weekdays,weekday,plus} from "../lib/schedule"
import type {Edit} from "../lib/editor"
import {Pill, SubjectIcon} from "./calendar"

export type ModalState=
 |{type:"login"|"news"|"groups"|"demo"|"date"|"manage"|"clear"}
 |{type:"form",item?:Lesson,day:string}
 |{type:"group",group?:Group}
 |{type:"info",item:Lesson}
 |{type:"delete",item:Lesson}
 |{type:"discard",group:Group}

export type Actions={save:(e:Edit)=>void,show:(m:ModalState|null)=>void,busy:boolean}
export function Dialog({title,children,close,busy,error,wide}:{title:string,children:ReactNode,close:()=>void,busy:boolean,error:string,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const el=ref.current!
  el.showModal()
  return ()=>el.close()
 },[])
 useEffect(()=>{if(error)ref.current?.querySelector(".error")?.scrollIntoView({block:'nearest'})},[error])
 return <dialog aria-label={title} className={wide?'wide':''} ref={ref} onCancel={e=>{e.preventDefault();if(!busy)close()}} onClick={e=>{if(e.target===ref.current&&!busy)close()}}>
  <div className="dialogBody"><div className="dialogHead"><h2>{title}</h2><button aria-label="Закрыть" className="iconbtn" disabled={busy} onClick={close}><X size={21}/></button></div>
  {children}
  {error&&<div className="error" role="alert">{error}</div>}</div>
 </dialog>
}
function Select({children,...props}:React.SelectHTMLAttributes<HTMLSelectElement>){
 return <span className="select"><select {...props}>{children}</select><ChevronDown size={16}/></span>
}
export function LessonForm({item,board,day,groupId,save,busy,show}:{item?:Lesson,board:Board,day:string,groupId:string}&Actions){
 const [group,setGroup]=useState(item?.groupId||groupId)
 const [date,setDate]=useState(day)
 const [count,setCount]=useState(1)
 const [start,setStart]=useState(item?.start||slots.find(pair=>!board.lessons.some(l=>l.groupId===group&&l.day===date&&l.start<pair[1]&&l.end>pair[0]))?.[0]||slots[0][0])
 const [end,setEnd]=useState(item?.end||slots.find(pair=>pair[0]===start)![1])
 const values=(key:'teacher'|'room'|'subject')=>[...new Set(board.lessons.map(l=>l[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'))
 return <form className="form" onSubmit={e=>{
  e.preventDefault()
  const data=new FormData(e.currentTarget)
  save({action:'lesson',id:item?.id,groupId:group,day:date,start,end,repeats:count,subject:String(data.get('subject')),teacher:String(data.get('teacher')),room:String(data.get('room')),kind:data.get('kind') as typeof kinds[number],note:String(data.get('note'))})
 }}>
 <div className="two"><label>Группа<Select required value={group} onChange={e=>setGroup(e.target.value)}>{board.groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</Select></label>
 <label>Дата<input required type="date" min="2000-01-01" max="2099-12-31" value={date} onChange={e=>setDate(e.target.value)}/></label></div>
 <label>Предмет<input required maxLength={120} list="subjects" name="subject" defaultValue={item?.subject} placeholder="Название дисциплины" autoComplete="off"/></label>
 <div className="two"><label>Вид занятия<Select name="kind" defaultValue={item?.kind}>{kinds.map(k=><option key={k}>{k}</option>)}</Select></label>
 <label>Аудитория<input required name="room" list="rooms" maxLength={60} defaultValue={item?.room} placeholder="Например, 304"/></label></div>
 <label>Преподаватель<input maxLength={100} list="teachers" name="teacher" defaultValue={item?.teacher} placeholder="Фамилия И. О. (если известна)"/></label>
 {(['subject','room','teacher'] as const).map(key=><datalist key={key} id={key+'s'}>{values(key).map(v=><option key={v} value={v}/>)}</datalist>)}
 <div className="times">
 <label>Пара<Select value={slots.findIndex(s=>s[0]===start&&s[1]===end)} onChange={e=>{const s=slots[+e.target.value];if(s){setStart(s[0]);setEnd(s[1])}else{setStart('');setEnd('')}}}>
 {slots.map((s,i)=><option key={i} value={i}>{i+1}-я пара</option>)}<option value="-1">Своя</option>
 </Select></label>
 <label>Начало<input required type="time" value={start} onChange={e=>setStart(e.target.value)}/></label><label>Конец<input required type="time" value={end} onChange={e=>setEnd(e.target.value)}/></label>
 </div>
 {!item&&<label>Повторять<Select value={count} onChange={e=>setCount(+e.target.value)}>{Array.from({length:24},(_,i)=><option key={i} value={i+1}>{!i?'Без повторения':'Раз в неделю, всего '+(i+1)+' зан.'+(date?' (до '+pretty(plus(date,i*7))+')':'')}</option>)}</Select></label>}
 <label>Примечание<textarea maxLength={600} name="note" defaultValue={item?.note} placeholder="Необязательно" rows={2}/></label>
 <div className="actions">{item&&<button type="button" className="dangerText" disabled={busy} onClick={()=>show({type:'delete',item})}><Trash2 size={17}/>Удалить</button>}<button disabled={busy} className="primary"><Save size={17}/>{busy?'Сохранение…':item?'Сохранить':'Опубликовать'}</button></div>
 </form>
}
export function GroupForm({group,save,show,busy}:{group?:Group}&Actions){
 return <form className="form" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);save({action:"group",id:group?.id,name:String(data.get("name")),course:String(data.get("course"))})}}>
 <label>Название группы<input required name="name" maxLength={30} defaultValue={group?.name} placeholder="26-ПИ-01"/></label>
 <label>Направление<input name="course" maxLength={100} defaultValue={group?.course} placeholder="Прикладная информатика"/></label>
 <div className="actions">{group&&<button className="dangerText" type="button" disabled={busy} onClick={()=>show({type:"discard",group})}><Trash2 size={17}/>Удалить</button>}<button className="primary" disabled={busy}><Check size={18}/>{group?'Сохранить':'Создать группу'}</button></div></form>
}
export function Details({item:l,group}:{item:Lesson,group?:Group}){
 return <><div className="infoTitle"><SubjectIcon subject={l.subject}/><div><h3>{l.subject}</h3><Pill kind={l.kind}/></div></div>
 <div className="details"><div><CalendarDays/>{weekdays[weekday(l.day)]}, {pretty(l.day,true)}</div><div><Clock3/>{l.start} – {l.end}</div><div><UsersRound/>{group?.name}</div><div><UserRound/>{l.teacher||'Не указан'}</div><div><MapPin/>{rooms(l.room)}</div></div>
 {l.note&&<p className="note">{l.note}</p>}
 {l.sample&&<p className="sampleText">Демонстрационное занятие</p>}</>
}
