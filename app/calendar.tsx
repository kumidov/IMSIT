import {useState} from 'react'
import {ChevronLeft, ChevronRight, CalendarDays, CalendarOff, Clock3, Coffee, MapPin, Pencil, UserRound, BookOpen, CodeXml, Sigma, Languages, Monitor, Dumbbell, Landmark, ChartNoAxesCombined, Database, UsersRound, GraduationCap, Scale} from 'lucide-react'
import {type Lesson,type Group, weekRange, month, dayNum, pretty,monthStart,monday,weekday,plus,months,short,pairs,period,cycleWeek,weekdays,rooms,minutes} from '../lib/schedule'

type DateProps={day:string,today:string,choose:(v:string)=>void,items:Lesson[]}
export function Arrows({move,unit}:{move:(n:number)=>void,unit:string}){
 return <div className="arrows">
 <button aria-label={'Назад на '+unit} onClick={()=>move(-1)}><ChevronLeft/></button>
 <button aria-label={'Вперёд на '+unit} onClick={()=>move(1)}><ChevronRight/></button></div>
}

export function Calendar({day,today,choose,items}:DateProps){
 const [view,setView]=useState(monthStart(day))
 const start=monday(view),length=Math.max(35,Math.ceil((weekday(view)+dayNum(plus(monthStart(view,1),-1)))/7)*7)
 const active=new Set(items.map(l=>l.day))
 return <section className="card calendar">
  <div className="cardhead"><h2>{months[month(view)]} {view.slice(0,4)}</h2><Arrows unit="месяц" move={n=>setView(monthStart(view,n))}/></div>
  <div className="numbers">
  {short.map(n=><span key={n}>{n}</span>)}
  {Array.from({length},(_,i)=>{
   const d=plus(start,i)
   return <button key={d} aria-label={pretty(d,true)+(active.has(d)?', есть занятия':'')} aria-pressed={d===day} className={[(month(d)!==month(view)?'muted':''),d===today?'today':'',active.has(d)?'has':''].join(' ')} onClick={()=>{choose(d);setView(monthStart(d))}}><span>{dayNum(d)}</span></button>
  })}
  </div>
  {(today!==day||view!==monthStart(today))&&<button aria-label="Вернуться к сегодняшней дате" className="backToday" onClick={()=>{choose(today);setView(monthStart(today))}}>Сегодня</button>}
 </section>
}

export function WeekBars({day,items,choose}:DateProps){
 const counts=short.map((_,i)=>items.filter(l=>l.day===plus(monday(day),i)).length)
 return <section className="card load">
   <div className="cardhead"><h2>За неделю</h2><span className="counter">{pairs(counts.reduce((a,b)=>a+b,0))}</span></div>
   <div className="chart">{counts.map((n,i)=><button key={i} aria-label={weekdays[i]+', '+pairs(n)} aria-pressed={i===weekday(day)} onClick={()=>choose(plus(monday(day),i))}>
    <span className="value">{n}</span><span className="bar" style={{height:(n?Math.round(n/Math.max(...counts)*53):4)+'px'}}/><span>{short[i]}</span>
   </button>)}</div>
 </section>
}

export function Hero({day,today,items}:{day:string,today:string,items:Lesson[]}){
 const p=period(day)
 return <section className="hero">
 <div className="semester"><CalendarDays size={17}/>Неделя {cycleWeek(day)} <b/> {p.week}-я учебная неделя <b/> {p.semester} семестр</div>
 <div className="dateTitle">{weekdays[weekday(day)]}, {pretty(day)}{day.slice(0,4)!==today.slice(0,4)?' '+day.slice(0,4):''}</div>
 <div className="heroStats"><BookOpen/>{items.length?pairs(items.length):'Нет занятий'}{items.length>0&&<><i/><Clock3/>{items[0].start} – {items[items.length-1].end}</>}</div>
 </section>
}
export function SubjectIcon({subject}:{subject:string}){
 let Icon=BookOpen,tone='blue'
 if(/математ|алгеб|геометр|теория вероя/i.test(subject)){Icon=Sigma;tone='blue'}
 else if(/алгоритм|программ|кодиров/i.test(subject)){Icon=CodeXml;tone='purple'}
 else if(/язык|коммуникац/i.test(subject)){Icon=Languages;tone='orange'}
 else if(/информ|технол/i.test(subject)){Icon=Monitor;tone='green'}
 else if(/физич|спорт/i.test(subject)){Icon=Dumbbell;tone='green'}
 else if(/истор/i.test(subject)){Icon=Landmark;tone='orange'}
 else if(/эконом|финанс/i.test(subject)){Icon=ChartNoAxesCombined;tone='purple'}
 else if(/базы дан/i.test(subject)){Icon=Database;tone='green'}
 else if(/право/i.test(subject)){Icon=Scale;tone='purple'}
 return <span className={'symbol '+tone}><Icon/></span>
}
export function Pill({kind}:{kind:string}){return <span className={'pill '+({Лекция:'blue',Практика:'purple',Семинар:'orange',Лабораторная:'green',Экзамен:'rose',Зачёт:'rose'}[kind]||'blue')}>{kind}</span>}
export function Agenda({items,open,now,selected,groups,edit,emptyText}:{items:Lesson[],open:(l:Lesson)=>void,now:string,selected?:'room'|'teacher'|'groupId',groups:Group[],edit?:boolean,emptyText?:string}){
 if(items.length===0)return <div className="empty"><CalendarOff/><strong>Занятий нет</strong><span>{emptyText||"Выберите другую дату в календаре"}</span></div>
 return <div className="agenda">{items.map((l,i)=>{
  const live=l.day===now.slice(0,10)&&now.slice(11,16)>=l.start&&now.slice(11,16)<l.end
  const gap=i?minutes(l.start)-minutes(items[i-1].end):0
  return <div key={l.id} className={'lineWrap'+(gap>=25?' afterBreak':'')}>{gap>=25&&<div className="break"><span/><Coffee size={16}/>Перерыв {gap} мин<span/></div>}
  <button className={'event'+(live?' live':'')} onClick={()=>open(l)}>
   <span className="when"><strong>{l.start}</strong><span>{l.end}</span></span>
   <SubjectIcon subject={l.subject}/>
   <span className="lessonInfo">
    <strong>{l.subject}</strong>
    <span className="subline">
    {selected==='teacher'?<span><UsersRound/>{groups.find(g=>g.id===l.groupId)?.name}</span>:<span><UserRound/>{l.teacher||'Не указан'}</span>}
    {selected==='room'?<span><UsersRound/>{groups.find(g=>g.id===l.groupId)?.name}</span>:<span><MapPin/>{rooms(l.room)}</span>}
    </span>
    {live&&<small>Идёт сейчас</small>}
   </span>
   <Pill kind={l.kind}/>{edit&&<Pencil size={16} className="editMark"/>}
  </button></div>
 })}</div>
}
export function WeekNav({day,today,choose}:Omit<DateProps,'items'>){
 return <div className="weeknav"><strong>{weekRange(day)} · Неделя {cycleWeek(day)}</strong><div><button className="outline small" onClick={()=>choose(today)}>Сегодня</button><Arrows unit="неделю" move={n=>choose(plus(day,n*7))}/></div></div>
}
export function DirectoryIcon({section}:{section:string}){
 const Icon=section==='teacher'?GraduationCap:section==='room'?MapPin:UsersRound
 return <span className="symbol blue"><Icon/></span>
}
