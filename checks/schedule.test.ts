import {test} from 'node:test'
import assert from 'node:assert/strict'
import {example} from '../lib/sample'
import {applyEdit,requestSchema,type Edit} from '../lib/editor'
import {hasDemo,plus} from '../lib/schedule'

const base=example("2026-12-14")
const clear=applyEdit(base,{action:'clearDemo'})
const first:Edit={action:"lesson",day:"2026-12-14",groupId:"pi",subject:"Тест",teacher:"Иванов А. Б.",room:"123",start:"15:00",end:"16:30",kind:"Лекция",note:""}
test("No instructor, group or room conflicts in initial data",()=>{
 for(const a of base.lessons){
  const b=base.lessons.find(b=>a.id!==b.id&&a.day===b.day&&a.start<b.end&&a.end>b.start&&(a.room===b.room||a.teacher===b.teacher||a.groupId===b.groupId))
  assert.equal(b,undefined,JSON.stringify([a,b]))
 }
})
test("Demo cleanup keeps added and edited rows and their groups",()=>{
 const a=applyEdit(base,{...first,groupId:'is'})
 const b=applyEdit(a,{...first,id:base.lessons[0].id,start:"17:00",end:"18:00"})
 const c=applyEdit(b,{action:'clearDemo'})
 assert.equal(hasDemo(c),false);assert.equal(c.groups.length,2);assert.equal(c.lessons.length,2)
 assert.equal(clear.groups[0].name,"26-ПИ-01");assert.equal(clear.lessons.length,0)
})
test("Invalid inputs fail validation",()=>{
 for(const extra of [{day:"2026-02-29"},{start:'28:61'},{teacher:"  "},{repeats:30},{subject:'a'.repeat(121)}])
  assert.equal(requestSchema.safeParse({version:0,edit:{...first,...extra}}).success,false)
 assert.throws(()=>applyEdit(base,{...first,end:'13:00'}))
})
test("A conflict late in a series leaves the existing timetable untouched",()=>{
 const event=applyEdit(clear,{...first,day:plus(first.day,21)})
 assert.throws(()=>applyEdit(event,{...first,repeats:6}),/У группы/)
 assert.equal(event.lessons.length,1)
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
 assert.throws(()=>applyEdit(b,{action:"deleteGroup",id:groupId}))
 const c=applyEdit(b,{...first,groupId,id:b.lessons[1].id,day:"2027-01-08"})
 assert.equal(c.lessons[1].day,"2027-01-08")
 const d=applyEdit(c,{action:'deleteLesson',id:b.lessons[1].id})
 const e=applyEdit(d,{action:'deleteLesson',id:b.lessons[0].id})
 assert.equal(applyEdit(e,{action:"deleteGroup",id:groupId}).groups.length,1)
})
import {roleFor} from '../lib/access'
test("A missing identity, a non-owner and missing configuration cannot grant edits",()=>{
 const id={userId:"1",email:"owner@example.org"}
 assert.equal(roleFor(null,id.email),"guest")
 assert.equal(roleFor({...id,userId:""},id.email),"guest")
 assert.equal(roleFor(id,undefined),"viewer")
 assert.equal(roleFor(id,"different@example.org"),"viewer")
 assert.equal(roleFor(id,"Owner@EXAMPLE.ORG"),"owner")
})
