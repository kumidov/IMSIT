import {type Board,type Lesson, monday,plus,slots} from './schedule'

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
 const lessons:Lesson[]=[]
 groups.forEach((g,gi)=>plan[gi].forEach((list,d)=>{
   for(let week=-1;week<=1;week++){
    const day=plus(monday(anchor),week*7+d)
    list.forEach((subject,i)=>{
     const [title,teacher,kind,room]=subjects[subject]
     const [start,end]=slots[i+(d===5?1:0)]
     lessons.push({id:g.id+'-'+day+'-'+i,day,start,end,teacher,room,kind,subject:title,note:'',groupId:g.id,sample:true})
    })
   }
 }))
 return {groups,lessons,changes:[],version:0}
}
