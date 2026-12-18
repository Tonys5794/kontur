import {env} from "cloudflare:workers";
export function db(){if(!env.DB)throw new Error("Missing DB");return env.DB}
export async function list(kind:string){const {results}=await db().prepare("SELECT data FROM crm_records WHERE kind=? ORDER BY updated DESC").bind(kind).all<{data:string}>();return results.map(r=>JSON.parse(r.data))}
export async function config(){const r=await db().prepare("SELECT data FROM crm_records WHERE id=?").bind("config").first<{data:string}>();return r?JSON.parse(r.data):null}
export async function put(id:string,kind:string,data:unknown){await db().prepare("INSERT INTO crm_records (id,kind,data,updated) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,updated=excluded.updated").bind(id,kind,JSON.stringify(data),Date.now()).run()}
export async function remove(id:string,kind:string){await db().prepare("DELETE FROM crm_records WHERE id=? AND kind=?").bind(id,kind).run()}
export function sameOrigin(req:Request){const origin=req.headers.get("origin");return !origin||origin===new URL(req.url).origin}
export function json(data:unknown,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store"}})}
export const stages=["Новая","Квалификация","Встреча","Смета","Договор","Выиграна","Потеряна"];
const str=(v:unknown,n=300)=>String(v??"").slice(0,n).trim();
export function lead(raw:any,old?:any){
 const now=new Date().toISOString();
 const status=stages.includes(raw.status)?raw.status:"Новая";
 const date=old?.date||now;
 const steps:Record<string,[string,number]>={"Новая":["Связаться с клиентом",0],"Квалификация":["Уточнить участок и бюджет",1],"Встреча":["Согласовать дату встречи",1],"Смета":["Обсудить смету с клиентом",2],"Договор":["Согласовать договор",2]};
 let next=str(raw.next,250),due=str(raw.due,25);
 const changed=!old||old.status!==status;
 if(changed&&steps[status]&&(!next||old&&next===old.next)&&(!due||old&&due===old.due)){const [n,days]=steps[status];next=n;due=new Date(Date.now()+days*86400000+7*3600000).toISOString().slice(0,10)}
 if(changed&&!steps[status]){next="";due=""}

 return {id:old?.id||crypto.randomUUID(),date,status,name:str(raw.name,100),contact:str(raw.contact,150),channel:str(raw.channel,50),contactMethod:str(raw.contactMethod,50),context:str(raw.context,400),message:str(raw.message,2000),budget:Math.min(1e9,Math.max(0,Number(raw.budget)||0)),manager:str(raw.manager,80),next,due,lostReason:str(raw.lostReason,250),notes:(Array.isArray(raw.notes)?raw.notes:[]).slice(-100).map((n:any)=>({date:str(n.date,32),text:str(n.text,1000)})),history:[...(old?.history||[]),...(!old||status!==old.status?[{date:now,text:old?"Этап: "+status:"Заявка создана"}]:[])].slice(-100),estimate:old?.estimate||raw.estimate||null,updated:now,demo:old?.demo||!!raw.demo}
}
