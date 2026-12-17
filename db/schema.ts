import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'

export const groups = sqliteTable('groups', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  course: text('course').notNull(),
  sample: integer('sample',{mode:'boolean'}).notNull(),
})
export const lessons = sqliteTable('lessons', {
  id: text('id').primaryKey(),
  groupId: text('group_id').notNull().references(()=>groups.id,{onDelete:'cascade'}),
  day: text('day').notNull(),
  start: text('start').notNull(),
  end: text('end').notNull(),
  subject: text('subject').notNull(),
  teacher: text('teacher').notNull(),
  room: text('room').notNull(),
  kind: text('kind').notNull(),
  note: text('note').notNull(),
  sample: integer('sample',{mode:'boolean'}).notNull(),
},t=>[index('lesson_day').on(t.day,t.groupId)])
export const changes = sqliteTable('changes',{
  version: integer('version').primaryKey(),
  at: text('at').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  groupId: text('group_id').notNull(),
  day: text('day').notNull()
})
