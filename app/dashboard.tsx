"use client"
import {useEffect,useState} from "react"
import {LayoutGrid,CalendarDays, UsersRound, GraduationCap, DoorOpen, ShieldCheck, Menu, X, Bell, Moon, ChevronDown, Check, Plus, Search, Pencil, LogOut, Trash2, Globe, LogIn} from "lucide-react"
import {type Lesson,type Access,type Board,type Scope,plus,moscowNow,monday,weekday,pretty,short,weekdays,rooms,sortLessons,hasDemo} from "../lib/schedule"
import type {Edit} from "../lib/editor"
import {Calendar,WeekBars,Hero,Agenda,WeekNav,DirectoryIcon} from "./calendar"
import {Dialog,GroupForm,LessonForm,Details,type ModalState} from "./forms"

const links=[
 {key:"home",label:"Обзор",Icon:LayoutGrid},
 {key:"week",label:"Расписание",Icon:CalendarDays},
 {key:"groupId",label:"Группы",Icon:UsersRound},
 {key:"teacher",label:"Преподаватели",Icon:GraduationCap},
 {key:"room",label:"Аудитории",Icon:DoorOpen}
] as const
type Section=typeof links[number]["key"]|"admin"
const modalTitles={login:"Вход для администратора",news:"Уведомления",groups:"Выбор группы",demo:"Деморасписание",date:"Выбор даты",manage:"Управление группами",clear:"Убрать демоданные?",form:"Добавить занятие",group:"Новая группа",info:"О занятии",delete:"Удалить занятие?",discard:"Удалить группу?"}

function SearchBox({value,change,hint}:{value:string,change:(s:string)=>void,hint:string}){
 return <div className="search"><Search size={19}/><input aria-label={hint} placeholder={hint} value={value} onChange={e=>change(e.target.value)}/>{value&&<button aria-label="Очистить" onClick={()=>change('')}><X size={16}/></button>}</div>
}
function searchIn(str:string,q:string){return str.toLowerCase().replace(/[.\s–—-]+/g,'').includes(q.trim().toLowerCase().replace(/[.\s–—-]+/g,''))}
function read(key:string){try{return localStorage.getItem('imsit-'+key)}catch{return null}}
function store(key:string,value:string){try{localStorage.setItem('imsit-'+key,value)}catch{}}

export default function Dashboard({initial,initialAccess,initialNow}:{initial:Board,initialAccess:Access,initialNow:string}){
 const [board,setBoard]=useState(initial)
 const [access,setAccess]=useState(initialAccess)
 const [now,setNow]=useState(initialNow)
 const today=now.slice(0,10)
 const [section,setSection]=useState<Section>('home')
 const [filter,setFilter]=useState<{scope:Scope,value:string}>({scope:"groupId",value:initial.groups[0].id})
 const [groupId,setGroupId]=useState(initial.groups[0].id)
 const [chosen,setChosen]=useState('')
 const [query,setQuery]=useState('')
 const [gQuery,setGQuery]=useState('')
 const [modal,setModal]=useState<ModalState|null>(null)
 const [dark,setDark]=useState(false)
 const [readAt,setReadAt]=useState(-1)
 const [menu,setMenu]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [editVersion,setEditVersion]=useState(initial.version)
 const [toast,setToast]=useState('')
 const group=board.groups.find(g=>g.id===groupId)||board.groups[0]
 const admin=section==='admin'&&access==='owner'
 const demo=hasDemo(board)
 const day=chosen||today
 const isWeek=section==='week'||admin
 const scope=section==='week'?filter.scope:'groupId'
 const target=scope==='groupId'?group.id:filter.value
 const items=sortLessons(board.lessons.filter(l=>l[scope]===target))
 const daily=items.filter(l=>l.day===day)
 const week=short.map((_,i)=>plus(monday(day),i))
 const choose=(date:string)=>setChosen(date===today?'':date)
 const notify=()=>{setReadAt(board.version);store('news',String(board.version));show({type:'news'})}
 function show(m:ModalState|null){if(!modal||!m)setEditVersion(board.version);setModal(m);setError('');setGQuery('');setMenu(false)}
 function navigate(s:Section){
  setSection(s)
  setQuery('')
  setFilter({scope:'groupId',value:group.id})
  show(null)
  window.scrollTo({top:0})
 }
 function selectGroup(id:string){
  setGroupId(id);setFilter({scope:'groupId',value:id});store('group',id);show(null)
 }
 function openWeek(scope:Scope,value:string){
  navigate('week')
  if(scope==='groupId')selectGroup(value)
  else setFilter({scope,value})
 }
 useEffect(()=>{
  const saved=read('group')
  if(saved&&initial.groups.some(g=>g.id===saved))setGroupId(saved)
  setDark(read('dark')==='on')
  setReadAt(Number(read('news')??-1))
  const p=new URLSearchParams(location.search)
  if(p.has('admin')){
   if(initialAccess==='owner')setSection('admin')
   else setModal({type:'login'})
   history.replaceState(null,'',location.pathname)
  }
  const clock=setInterval(()=>setNow(moscowNow()),15000)
  const refresh=async()=>{
   if(document.hidden)return
   try{
    const r=await fetch('/api/schedule',{cache:"no-store"})
    if(!r.ok)return
    const v=await r.json() as {board:Board,access:Access}
    if(!v.board)return
    setBoard(old=>v.board.version>old.version?v.board:old)
    setAccess(v.access)
   }catch{}
  }
  const poll=setInterval(refresh,45000)
  window.addEventListener('focus',refresh)
  const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)}
  window.addEventListener('keydown',close)
  return ()=>{clearInterval(clock);clearInterval(poll);window.removeEventListener('focus',refresh);window.removeEventListener('keydown',close)}
 },[initial,initialAccess])
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),3600);return()=>clearTimeout(t)},[toast])
 useEffect(()=>{if(section==='admin'&&access!=='owner'){setSection('home');show({type:'login'})}},[access,section])
 async function save(edit:Edit){
  if(busy)return
  setBusy(true);setError('')
  try{
   const r=await fetch('/api/schedule',{method:'POST',headers:{'Content-Type':'application/json','X-Imsit-Editor':'1'},body:JSON.stringify({version:editVersion,edit})})
   const data=await r.json() as {board:Board,error?:string}
   if(!r.ok){setError(data.error||'Изменения не сохранены. Повторите попытку.');return}
   const updated=data.board as Board
   setBoard(updated)
   const change=updated.changes[0]
   if(edit.action==='lesson'||edit.action==='group')selectGroup(change.groupId)
   else if(!updated.groups.some(g=>g.id===group.id))selectGroup(updated.groups[0].id)
   if(change.day)chooseVisible(change.day)
   setToast(change.title)
   show(null)
  }catch{setError('Нет связи с сервером. Проверьте подключение и повторите попытку.')}
  finally{setBusy(false)}
 }
 async function signIn(username:string,password:string){
  if(busy)return
  setBusy(true);setError('')
  try{
   const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Imsit-Auth':'1'},body:JSON.stringify({username,password})})
   const data=await r.json() as {access?:Access,error?:string}
   if(!r.ok||data.access!=='owner'){setError(data.error||'Не удалось войти');return}
   setAccess('owner');navigate('admin')
  }catch{setError('Не удалось подключиться к серверу.')}
  finally{setBusy(false)}
 }
 async function signOut(){
  if(busy)return
  setBusy(true)
  try{
   const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Imsit-Auth':'1'},body:JSON.stringify({action:'logout'})})
   if(!r.ok)throw new Error('logout')
   setAccess('guest');navigate('home')
  }catch{setToast('Не удалось выйти. Попробуйте ещё раз.')}
  finally{setBusy(false)}
 }
 const actions={save,show,busy}
 const eventDetails=(l:Lesson)=>show(admin?{type:'form',item:l,day:l.day}:{type:'info',item:l})
 function chooseVisible(d:string){
  choose(d)
  if(isWeek)requestAnimationFrame(()=>document.getElementById('date-'+d)?.scrollIntoView({block:'start',behavior:'smooth'}))
  else if(window.matchMedia('(max-width:845px)').matches)window.scrollTo({top:0,behavior:'smooth'})
 }
 const dates={day,today,choose:chooseVisible,items}
 const groupList=board.groups.filter(g=>searchIn(g.name+' '+g.course,gQuery))
 const isDir=section==='teacher'||section==='groupId'||section==='room'
 const dirScope=isDir?section as Scope:'groupId'
 const entries=dirScope==='groupId'?board.groups.map(g=>({id:g.id,title:g.name,desc:g.course})):
  Array.from(new Set(board.lessons.map(l=>l[dirScope]).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})).map(v=>({id:v,title:dirScope==='teacher'?v:rooms(v),desc:[...new Set(board.lessons.filter(l=>l[dirScope]===v).map(l=>dirScope==='teacher'?l.subject:board.groups.find(g=>g.id===l.groupId)?.name))].join(' · ')}))
 const found=entries.filter(a=>searchIn(a.title+' '+a.desc,query))
 const title=admin?'Управление расписанием':section==='home'?'Расписание занятий':links.find(l=>l.key===section)?.label
 const headerDay=day===today?'Занятия на сегодня':day===plus(today,1)?'Занятия на завтра':'Занятия '+pretty(day)
 const sidebar=<aside className="rightColumn">
  <Calendar {...dates} key={day}/>
  <WeekBars {...dates}/>
 </aside>

 return <div className={'app'+(dark?' dark':'')}>
 {menu&&<button aria-label="Скрыть меню" className="scrim" onClick={()=>setMenu(false)}/>}
 <aside className={'side'+(menu?' visible':'')}>
  <div className="brandline"><button className="logo" onClick={()=>{choose(today);navigate('home')}}><img src="/favicon.svg" width="43" height="40" alt=""/>ИМСИТ</button><button className="mobile iconbtn" aria-label="Закрыть меню" onClick={()=>setMenu(false)}><X/></button></div>
  <nav>{links.map(({key,label,Icon})=><button key={key} aria-current={key===section?'page':undefined} onClick={()=>navigate(key)}><Icon/>{label}</button>)}</nav>
  <div className="sideBottom">
   <a className="external" target="_blank" rel="noopener noreferrer" href="https://rasp.imsit.ru/"><Globe/>Сайт академии</a>
   <button className="theme" role="switch" aria-checked={dark} onClick={()=>{store('dark',dark?'off':'on');setDark(!dark)}}><Moon/>Тёмная тема<span className="toggle"><i/></span></button>
   <div className="sideDivider"/>
   <button className={'adminbtn'+(admin?' active':'')} onClick={()=>{if(admin)void signOut();else if(access==='owner')navigate('admin');else show({type:'login'})}}>{admin?<LogOut/>:<ShieldCheck/>}{admin?'Выйти из панели':'Администратор'}</button>
  </div>
 </aside>
 <main>
  <div className="container">
  <header>
   <div className="mobileTop"><button className="iconbtn" aria-label="Открыть меню" onClick={()=>setMenu(true)}><Menu/></button><button className="logo" onClick={()=>navigate('home')}><img src="/favicon.svg" width="33" height="30" alt=""/>ИМСИТ</button></div>
   <div className="pageTitle"><h1>{title}</h1>{demo&&<button className="demo" onClick={()=>show({type:'demo'})}>Демо</button>}</div>
   <div className="controls">
    <span className="localTime">{now.slice(11,16)} МСК</span>
    <button className="groupChooser" onClick={()=>show({type:'groups'})}><UsersRound size={19}/><span>{group.name}</span><ChevronDown size={16}/></button>
    <button aria-label="Уведомления" className="bell" onClick={notify}><Bell size={20}/>{readAt<board.version&&(demo||board.version>0)&&<i/>}</button>
   </div>
  </header>
  {section==='home'&&<>
   <Hero day={day} today={today} items={daily}/>
   <div className="grid">
    <section className="card schedule">
     <div className="cardhead"><h2>{headerDay}</h2><button className="textbtn" onClick={()=>navigate('week')}><CalendarDays size={17}/>Вся неделя</button></div>
     <div className="phoneDays">{week.map((d,i)=><button key={d} aria-label={pretty(d)} aria-pressed={day===d} onClick={()=>choose(d)}>{short[i]}<strong>{+d.slice(8)}</strong></button>)}<button aria-label="Открыть календарь" onClick={()=>show({type:'date'})}><CalendarDays size={20}/></button></div>
     <Agenda items={daily} now={now} open={eventDetails} groups={board.groups}/>
    </section>
    {sidebar}
   </div>
  </>}
  {isWeek&&<>
   {admin&&<div className="adminTools">
    <button className="primary" onClick={()=>show({type:'form',day})}><Plus/>Добавить занятие</button>
    <button className="outline" onClick={()=>show({type:'manage'})}><UsersRound/>Группы</button>
    {demo&&<button className="outline" onClick={()=>show({type:'clear'})}><Trash2/>Убрать демоданные</button>}
    <button className="textbtn exit" disabled={busy} onClick={()=>void signOut()}><LogOut/>Выйти из панели</button>
   </div>}
   {scope!=='groupId'&&<div className="applied"><DirectoryIcon section={scope}/><div><span>{scope==='teacher'?'Преподаватель':'Аудитория'}</span><h2>{scope==='room'?rooms(filter.value):filter.value}</h2></div><button aria-label="Вернуться к расписанию группы" className="iconbtn" onClick={()=>selectGroup(group.id)}><X size={20}/></button></div>}
   <div className="grid week">
    <div className="weekList">
    <WeekNav {...dates} choose={choose}/>
    {week.map(d=>{
     const list=items.filter(l=>l.day===d)
     return <section className={'card weekDay'+(d===day?' current':'')} key={d} id={'date-'+d}>
      <div className="cardhead"><button onClick={()=>{choose(d);if(!admin&&scope==='groupId')navigate('home')}}><h2>{weekdays[weekday(d)]}, {pretty(d)}</h2></button>{d===today&&<span className="counter">Сегодня</span>}
       {admin&&<button className="addSmall" aria-label={'Добавить занятие на '+pretty(d)} onClick={()=>show({type:'form',day:d})}><Plus size={19}/></button>}</div>
       {list.length?<Agenda items={list} now={now} open={eventDetails} groups={board.groups} selected={scope} edit={admin}/>:<p className="noClass">Нет занятий</p>}
     </section>})}
    </div>
    {sidebar}
   </div>
  </>}
  {isDir&&<div className="directory">
   <SearchBox value={query} change={setQuery} hint={section==='room'?'Найти аудиторию':section==='teacher'?'Найти преподавателя или предмет':'Найти группу или направление'}/>
   <div className="dirGrid">{found.map(v=><button key={v.id} className="card entry" onClick={()=>openWeek(dirScope,v.id)}><DirectoryIcon section={dirScope}/><span><strong>{v.title}</strong><span>{v.desc||'Расписание на неделю'}</span></span></button>)}</div>
   {!found.length&&<div className="card empty"><Search/><strong>{query?'Ничего не найдено':'Здесь пока нет данных'}</strong><span>{query?'Попробуйте другой запрос':'Записи появятся после добавления занятий'}</span></div>}
  </div>}
  </div>
 </main>
 {toast&&<div role="status" className="toast"><Check size={19}/>{toast}</div>}
 {modal&&<Dialog key={modal.type} title={modal.type==='form'&&modal.item?'Изменить занятие':modal.type==='group'&&modal.group?'Изменить группу':modalTitles[modal.type]} close={()=>show(null)} error={error} busy={busy} wide={modal.type==='form'}>
  {modal.type==='login'&&<div className="auth">
   <div className="authLogo"><ShieldCheck size={32}/></div>
   <form className="form" style={{textAlign:'left'}} onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);void signIn(String(data.get('username')),String(data.get('password')))}} >
    <label>Логин<input name="username" required autoComplete="username" placeholder="Логин" maxLength={128}/></label>
    <label>Пароль<input name="password" type="password" required autoComplete="current-password" placeholder="Пароль" maxLength={256}/></label>
    <button className="primary full" disabled={busy}><LogIn size={18}/>{busy?'Вход…':'Войти'}</button>
   </form>
  </div>}
  {modal.type==='demo'&&<><p>Расписание 26-ПИ-01 на ноябрь и декабрь 2026 года составлено по двум чередующимся неделям. Возможные переносы и праздничные дни не учтены. Данные других групп демонстрационные; сверяйте их с расписанием академии.</p><a className="textbtn" href="https://rasp.imsit.ru/" target="_blank" rel="noopener noreferrer"><Globe size={18}/>Официальное расписание ИМСИТ</a>
  {access==='owner'&&<button className="outline full apart" onClick={()=>{navigate('admin');show({type:'clear'})}}>Убрать демоданные</button>}</>}
  {modal.type==='news'&&<div className="feed">{board.changes.map(c=><div key={c.version}><strong>{c.title}</strong><p>{c.message}</p><small>{pretty(c.at.slice(0,10))}, {c.at.slice(11,16)} МСК</small></div>)}
   {demo&&<div><strong>Демонстрационное расписание</strong><p>Для знакомства с сайтом добавлены примеры занятий. Сверяйте время пар с расписанием академии.</p><button className="textbtn" onClick={()=>show({type:'demo'})}>Подробнее</button></div>}
   {!board.changes.length&&!demo&&<p>Пока нет изменений.</p>}</div>}
  {(modal.type==='groups'||modal.type==='manage')&&<>
   <SearchBox value={gQuery} change={setGQuery} hint="Найти группу"/>
   <div className="chooserList">{groupList.map(g=><button key={g.id} onClick={()=>modal.type==='manage'?show({type:'group',group:g}):selectGroup(g.id)}>
    <span><strong>{g.name}</strong>{g.course&&<span>{g.course}</span>}</span>
    {modal.type==='manage'?<Pencil size={17}/>:g.id===group.id?<Check size={20}/>:null}
   </button>)}
   {!groupList.length&&<p>Группа не найдена</p>}</div>
   {modal.type==='manage'&&<button className="primary full" onClick={()=>show({type:'group'})}><Plus size={18}/>Добавить группу</button>}
  </>}
  {modal.type==='info'&&<Details item={modal.item} group={board.groups.find(g=>g.id===modal.item.groupId)}/>}
  {modal.type==='date'&&<Calendar {...dates} choose={d=>{choose(d);show(null)}}/>}
  {modal.type==='form'&&<LessonForm {...actions} item={modal.item} day={modal.day} board={board} groupId={group.id}/>}
  {modal.type==='group'&&<GroupForm {...actions} group={modal.group}/>}
  {(modal.type==='delete'||modal.type==='discard'||modal.type==='clear')&&<>
   <p>{modal.type==='delete'?modal.item.subject+', '+pretty(modal.item.day)+' в '+modal.item.start+'. Удалится только это занятие.':modal.type==='discard'?'Группа '+modal.group.name+' будет удалена. Удалять можно только группы без занятий.':'Все примеры занятий и неиспользуемые тестовые группы будут удалены. Ваши занятия и группы сохранятся. Отменить удаление нельзя.'}</p>
   <div className="actions"><button className="outline" disabled={busy} onClick={()=>show(null)}>Отмена</button><button className="primary red" disabled={busy} onClick={()=>save(modal.type==='delete'?{action:'deleteLesson',id:modal.item.id}:modal.type==='discard'?{action:'deleteGroup',id:modal.group.id}:{action:'clearDemo'})}>{busy?'Удаление…':'Удалить'}</button></div>
  </>}
 </Dialog>}
 </div>
}
