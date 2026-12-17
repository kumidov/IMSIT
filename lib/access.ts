import type {Access} from "./schedule"

export function roleFor(user:{userId:string,email:string}|null,owner?:string):Access{
 if(!user?.userId||!user.email)return "guest"
 if(!owner?.trim())return "viewer"
 return user.email.trim().toLowerCase()===owner.trim().toLowerCase()?"owner":"viewer"
}
