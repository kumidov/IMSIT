import type {groups, lessons, changes} from "../db/schema"

export type Group = typeof groups.$inferSelect
export type Lesson = typeof lessons.$inferSelect
export type Update = typeof changes.$inferSelect
export type Board = {groups:Group[], lessons:Lesson[], changes:Update[], version:number}
export type Scope = "groupId"|"teacher"|"room"
export type Access = "owner"|"viewer"|"guest"
export const kinds = ["Лекция","Практика","Лабораторная","Семинар","Консультация","Зачёт","Экзамен","Другое"] as const
export const slots = [["08:00","09:30"],["09:40","11:10"],["11:30","13:00"],["13:10","14:40"],["15:00","16:30"],["16:40","18:10"],["18:20","19:50"]]
export const short = ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"]
export const weekdays = ["Понедельник","Вторник","Среда","Четверг","Пятница","Суббота","Воскресенье"]
export const months = ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"]
export const genitive = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"]
export function moscowNow(){return new Date(Date.now()+10800000).toISOString()}
export function iso(d:Date){return d.toISOString().slice(0,10)}
export function plus(day:string,n:number){return iso(new Date(Date.parse(day)+n*86400000))}
export function weekday(day:string){return (new Date(day).getUTCDay()+6)%7}
export function monday(day:string){return plus(day,-weekday(day))}
export function month(day:string){return Number(day.slice(5,7))-1}
export function monthStart(day:string,n=0){return iso(new Date(Date.UTC(+day.slice(0,4),month(day)+n,1)))}
export function dayNum(day:string){return Number(day.slice(8,10))}
export function pretty(day:string,withYear=false){return dayNum(day)+' '+genitive[month(day)]+(withYear?' '+day.slice(0,4):'')}
export function period(day:string){const y=+day.slice(0,4)-(month(day)<8?1:0)
 const week=Math.floor((Date.parse(monday(day))-Date.parse(monday(y+"-09-01")))/604800000)+1
 return {week,year:y,semester:month(day)===0||month(day)>=8?1:2}
}
export function cycleWeek(day:string){
 const distance=Math.floor((Date.parse(monday(day))-Date.parse("2026-12-07"))/604800000)
 return ((distance%2+2)%2)+1
}
export function pairs(n:number){return n+' '+(n%10===1 && n%100!==11?'пара':n%10>=2 && n%10<=4 && !(n%100>=12&&n%100<=14)?'пары':'пар')}
export function minutes(s:string){return (+s.slice(0,2))*60+(+s.slice(3,5))}
export function sortLessons(list:Lesson[]){return list.sort((a,b)=>a.day.localeCompare(b.day)||a.start.localeCompare(b.start)||a.subject.localeCompare(b.subject,'ru'))}
export function rooms(s:string){return /^\d/.test(s)?'Ауд. '+s:s}
export function weekRange(day:string){
 const start=monday(day),end=plus(start,6)
 return (month(start)===month(end)?dayNum(start):pretty(start))+' – '+pretty(end,true)
}
export function hasDemo(board:Board){return board.lessons.some(l=>l.sample)||board.groups.some(l=>l.sample)}
