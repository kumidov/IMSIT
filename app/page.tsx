import Dashboard from "./dashboard"
import {permission,readBoard} from "../db/timetable"
import {moscowNow} from "../lib/schedule"
export const dynamic="force-dynamic"
export default async function Page(){
 const [initial,access]=await Promise.all([readBoard(),permission()])
 return <Dashboard initial={initial} initialAccess={access} initialNow={moscowNow()}/>
}
