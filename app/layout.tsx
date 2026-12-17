import type {Metadata} from "next"
import "./globals.css"

export const metadata: Metadata = {
  title:"ИМСИТ · Расписание занятий",
  description:"Занятия на день и неделю, преподаватели и аудитории ИМСИТ в Краснодаре.",
  icons:{icon:"/favicon.svg"},
}
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="ru"><body>{children}</body></html>
}
