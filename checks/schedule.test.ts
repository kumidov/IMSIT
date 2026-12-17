import {test} from 'node:test'
import assert from 'node:assert/strict'
import {example,confirmedLessons} from '../lib/sample'
import {applyEdit,requestSchema,type Edit} from '../lib/editor'
import {hasDemo,plus,cycleWeek} from '../lib/schedule'

const base=example("2026-12-14")
const clear=applyEdit(base,{action:'clearDemo'})
const first:Edit={action:"lesson",day:"2026-12-14",groupId:"pi",subject:"Тест",teacher:"Иванов А. Б.",room:"123",start:"15:00",end:"16:30",kind:"Лекция",note:""}
test("Confirmed schedule contains exactly two weeks and all 40 lessons",()=>{
 const lessons=confirmedLessons()
 assert.equal(lessons.length,40)
 assert.equal(lessons.filter(l=>cycleWeek(l.day)===1).length,20)
 assert.equal(lessons.filter(l=>cycleWeek(l.day)===2).length,20)
 assert.deepEqual([...new Set(lessons.map(l=>l.day))],["2026-12-07","2026-12-08","2026-12-09","2026-12-10","2026-12-11","2026-12-14","2026-12-15","2026-12-16","2026-12-17","2026-12-18"])
 assert.equal(lessons.find(l=>l.day==="2026-12-08"&&l.start==="11:30")?.room,"1-107")
 assert.equal(lessons.find(l=>l.day==="2026-12-15"&&l.start==="11:30")?.room,"1-110")
 assert.equal(lessons.find(l=>l.day==="2026-12-16"&&l.start==="08:00")?.teacher,"Капустин С.А.")
 assert.equal(lessons.find(l=>l.day==="2026-12-17"&&l.start==="13:10")?.subject,"Иностранный язык")
 assert.equal(lessons.filter(l=>!l.teacher).length,7)
 assert.ok(lessons.every(l=>!l.sample&&l.groupId==="pi"))
})
test("No instructor, group or room conflicts in initial data",()=>{
 for(const a of base.lessons){
  const b=base.lessons.find(b=>a.id!==b.id&&a.day===b.day&&a.start<b.end&&a.end>b.start&&(a.room===b.room||a.teacher===b.teacher||a.groupId===b.groupId))
  assert.equal(b,undefined,JSON.stringify([a,b]))
 }
})
test("Demo cleanup keeps added and edited rows and their groups",()=>{
 const a=applyEdit(base,{...first,groupId:'is'})
 const b=applyEdit(a,{...first,id:base.lessons.find(l=>l.sample)!.id,start:"17:00",end:"18:00"})
 const c=applyEdit(b,{action:'clearDemo'})
 assert.equal(hasDemo(c),false);assert.equal(c.groups.length,2);assert.equal(c.lessons.length,42)
 assert.equal(clear.groups[0].name,"26-ПИ-01");assert.equal(clear.lessons.length,40)
})
test("Invalid inputs fail validation",()=>{
 for(const extra of [{day:"2026-02-29"},{start:'28:61'},{teacher:"а".repeat(101)},{repeats:30},{subject:'a'.repeat(121)}])
  assert.equal(requestSchema.safeParse({version:0,edit:{...first,...extra}}).success,false)
 assert.throws(()=>applyEdit(base,{...first,end:'13:00'}))
})
test("A conflict late in a series leaves the existing timetable untouched",()=>{
 const event=applyEdit(clear,{...first,day:plus(first.day,21)})
 assert.throws(()=>applyEdit(event,{...first,repeats:6}),/У группы/)
 assert.equal(event.lessons.length,41)
})
test("Room and instructor checks are independent of group; adjoining times are allowed",()=>{
 const event=applyEdit(base,first)
 assert.throws(()=>applyEdit(event,{...first,groupId:"is",teacher:"Другой",room:"Ауд. 123"}),/Аудитория/)
 assert.throws(()=>applyEdit(event,{...first,groupId:"is",teacher:"Иванов А.Б.",room:"345"}),/Преподаватель/)
 assert.equal(applyEdit(event,{...first,start:'16:30',end:'16:45'}).lessons.length,base.lessons.length+2)
})
test("Group lifecycle, date changes, deletion",()=>{
 const a=applyEdit(clear,{action:"group",name:"26-ПИ-02",course:""})
 const groupId=a.groups[1].id
 const b=applyEdit(a,{...first,groupId,repeats:2})
 const added=b.lessons.filter(l=>l.groupId===groupId)
 assert.throws(()=>applyEdit(b,{action:"deleteGroup",id:groupId}))
 const c=applyEdit(b,{...first,groupId,id:added[1].id,day:"2027-01-08"})
 assert.equal(c.lessons.find(l=>l.id===added[1].id)?.day,"2027-01-08")
 const d=applyEdit(c,{action:'deleteLesson',id:added[1].id})
 const e=applyEdit(d,{action:'deleteLesson',id:added[0].id})
 assert.equal(applyEdit(e,{action:"deleteGroup",id:groupId}).groups.length,1)
})
import {adminSettings,credentialsMatch,issueSession,sessionValid,SESSION_SECONDS} from '../lib/access'
test("Admin credentials are local-only; signed sessions reject tampering and expiration",async()=>{
 const secret="test-key-32-characters-or-longer"
 assert.equal(adminSettings(false,"localhost:5173",{},secret),null)
 assert.equal(adminSettings(true,"example.com",{},secret),null)
 const config=adminSettings(true,"localhost:5173",{},secret)!
 assert.ok(config)
 assert.equal(await credentialsMatch(config,"admin","admin"),true)
 assert.equal(await credentialsMatch(config,"admin","wrong"),false)
 const now=Date.now(),token=await issueSession(config,now)
 assert.equal(await sessionValid(config,undefined),false)
 assert.equal(await sessionValid(config,token,now),true)
 assert.equal(await sessionValid(config,token+"a",now),false)
 assert.equal(await sessionValid(config,token,now+SESSION_SECONDS*1000),false)
})
