import {type Board,type Lesson,cycleWeek,weekday,monday,plus,slots} from './schedule'

type Entry = readonly [subject:string, teacher:string, kind:string, room:string]
const lecture="Лекция",practice="Практика"
const history=(kind:string,room:string):Entry=>["История России","Мулько Г.А.",kind,room]
const systems=(kind:string,room:string):Entry=>["Теория систем и системный анализ","Леонтьев Н.А.",kind,room]
const informatics=(kind:string,room:string):Entry=>["Информатика","Зозуля С.В.",kind,room]
const programming=(kind:string,room:string):Entry=>["Алгоритмизация и программирование","Капустин С.А.",kind,room]
const networks=(kind:string,room:string):Entry=>["Вычислительные системы, сети и телекоммуникации","Капустин С.А.",kind,room]
const calculus=(kind:string,room:string):Entry=>["Математический анализ","Лисина О.Ю.",kind,room]
const state=(kind:string,room:string):Entry=>["Основы российской государственности","Обухова Ю.А.",kind,room]
const algebra=(kind:string,room:string):Entry=>["Алгебра и геометрия","Шепель Э.В.",kind,room]
const english:Entry=["Иностранный язык","Лихачева О.Н.",practice,"1-102"]
const sport=(kind:string,room:string):Entry=>["Физическая культура и спорт","",kind,room]
const fitness:Entry=["Физическая культура и спорт: общая физическая подготовка","",practice,"с/зал"]
const mondayPlan=[history(lecture,"1-202"),history(practice,"1-102"),systems(practice,"1-110"),systems(lecture,"1-303")]
const fridayPlan=[english,algebra(lecture,"1-202"),algebra(practice,"1-102"),fitness]
const actualPlan:Entry[][][]=[
 [
  mondayPlan,
  [informatics(lecture,"1-210"),sport(practice,"с/зал"),informatics(practice,"1-107"),state(lecture,"1-308")],
  [programming(lecture,"1-303"),calculus(practice,"1-102"),calculus(lecture,"1-202"),fitness],
  [programming(practice,"1-110"),calculus(practice,"1-102"),state(practice,"1-102"),sport(lecture,"1-202")],
  fridayPlan
 ],
 [
  mondayPlan,
  [informatics(lecture,"1-206"),sport(practice,"с/зал"),informatics(practice,"1-110"),state(lecture,"1-308")],
  [networks(lecture,"1-303"),networks(practice,"1-110"),calculus(lecture,"1-202"),fitness],
  [programming(practice,"1-110"),calculus(practice,"1-102"),state(practice,"1-102"),english],
  fridayPlan
 ]
]

// Extend the supplied December week 1 and week 2 templates across November and December.
// The provided dates remain unchanged; all other weekdays are planned by alternation.
export function plannedLessons():Lesson[]{
 const result:Lesson[]=[]
 for(let day="2026-11-01";day<="2026-12-31";day=plus(day,1)){
  const d=weekday(day)
  if(d>=5)continue
  const list=actualPlan[cycleWeek(day)-1][d]
  const note=day>="2026-12-07"&&day<="2026-12-18"?"":"По шаблону учебной недели; возможны изменения расписания."
  list.forEach(([subject,teacher,kind,room],i)=>{
   const [start,end]=slots[i]
   result.push({id:"pi-"+day+"-"+i,day,start,end,teacher,room,kind,subject,note,groupId:"pi",sample:false})
  })
 }
 return result
}

// A preview exists only until the first edit. Thereafter the timetable is read from D1.
export function example(anchor:string):Board{
 const groups=[
  {id:'pi',name:'26-ПИ-01',course:'Прикладная информатика',sample:false},
  {id:'is',name:'26-ИС-01',course:'Информационные системы',sample:true},
  {id:'ek',name:'26-ЭК-01',course:'Экономика',sample:true},
 ]
 const subjects=[
  ['Высшая математика','Соколова Е. А.','Лекция','302'],
  ['Алгоритмы и программирование','Петров А. В.','Практика','415'],
  ['Иностранный язык','Смирнова О. Н.','Семинар','207'],
  ['Информатика','Алферова В. В.','Лабораторная','404'],
  ['История России','Орлова Н. В.','Лекция','312'],
  ['Физическая культура','Кузнецов Д. С.','Практика','Спортзал'],
  ['Дискретная математика','Андреев И. В.','Практика','305'],
  ['Основы экономики','Захарова Т. П.','Лекция','215'],
  ['Теория вероятностей','Денисов И. Е.','Семинар','309'],
  ['Базы данных','Миронов К. Д.','Лабораторная','412'],
  ['Правоведение','Тарасова Ю. С.','Семинар','212'],
  ['Финансовый анализ','Мельников В. И.','Практика','310'],
 ]
 const plan=[
  [[0,1,2,3],[4,6,3],[5,0,1,7],[3,4,6],[1,2,7,5],[6,0]],
  [[4,3,9],[9,0,5,2],[6,3,9],[0,9,2,5],[3,7,0],[4,6]],
  [[7,11,8,4],[8,7,10],[11,2,4,8],[7,10,11],[8,11,2],[10,7]]
 ]
 const lessons:Lesson[]=plannedLessons()
 groups.forEach((g,gi)=>{if(g.id==="pi")return;plan[gi].forEach((list,d)=>{
   for(let week=-1;week<=1;week++){
    const day=plus(monday(anchor),week*7+d)
    list.forEach((subject,i)=>{
     const [title,teacher,kind,room]=subjects[subject]
     const [start,end]=slots[i+(d===5?1:0)]
     lessons.push({id:g.id+'-'+day+'-'+i,day,start,end,teacher,room,kind,subject:title,note:'',groupId:g.id,sample:true})
    })
   }
 })})
 return {groups,lessons,changes:[],version:0}
}
