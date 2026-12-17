import {roleFor} from "../lib/access"
import {env} from "cloudflare:workers"
import {desc,asc,eq,inArray} from "drizzle-orm"
import {getChatGPTUser} from "../app/chatgpt-auth"
import {getDb} from "./index"
import {lessons,groups,changes} from "./schema"
import {example} from "../lib/sample"
import {moscowNow,type Board,type Access} from "../lib/schedule"

export async function permission():Promise<Access>{
 const user=await getChatGPTUser()
 const owner=env.SCHEDULE_OWNER||process.env.SCHEDULE_OWNER
 return roleFor(user,owner)
}

export async function readBoard():Promise<Board>{
 const db=getDb()
 const [history,allGroups,allLessons]=await db.batch([
  db.select().from(changes).orderBy(desc(changes.version)).limit(30),
  db.select().from(groups).orderBy(asc(groups.name)),
  db.select().from(lessons).orderBy(asc(lessons.day),asc(lessons.start)),
 ])
 if(!history.length)return example(moscowNow().slice(0,10))
 return {groups:allGroups.sort((a,b)=>Number(b.id==="pi")-Number(a.id==="pi")),lessons:allLessons,changes:history,version:history[0].version}
}

export async function saveBoard(before:Board,after:Board){
 const db=getDb()
 // The unique revision and all diffs are committed atomically. A stale writer
 // cannot overwrite another administrator's changes.
 const first=db.insert(changes).values(after.changes[0])
 const ops:[...Parameters<typeof db.batch>[0]]=[first]
 const oldGroups=before.version?before.groups:[]
 const oldLessons=before.version?before.lessons:[]
 const retained=new Set(after.lessons.map(l=>l.id))
 const removed=oldLessons.filter(l=>!retained.has(l.id)).map(l=>l.id)
 for(let i=0;i<removed.length;i+=75)ops.push(db.delete(lessons).where(inArray(lessons.id,removed.slice(i,i+75))))
 for(const g of oldGroups)if(!after.groups.some(n=>n.id===g.id))ops.push(db.delete(groups).where(eq(groups.id,g.id)))
 for(const g of after.groups){
  const was=oldGroups.find(old=>old.id===g.id)
  if(!was)ops.push(db.insert(groups).values(g))
  else if(g!==was)ops.push(db.update(groups).set(g).where(eq(groups.id,g.id)))
 }
 const previous=new Map(oldLessons.map(l=>[l.id,l]))
 const fresh=after.lessons.filter(l=>!previous.has(l.id))
 for(let i=0;i<fresh.length;i+=8)ops.push(db.insert(lessons).values(fresh.slice(i,i+8)))
 for(const l of after.lessons)if(previous.has(l.id)&&previous.get(l.id)!==l)ops.push(db.update(lessons).set(l).where(eq(lessons.id,l.id)))
 await db.batch(ops)
}
