import {db,lead,put,remove,list,config,json,sameOrigin} from "@/lib/crm-db";
// The Site is owner-private. Hosting enforces membership; no public CRM access.
export const dynamic="force-dynamic";
export async function GET(){try{return json({leads:await list("lead"),config:await config(),tasks:await list("task")})}catch{return json({error:"База недоступна"},503)}}
export async function POST(req:Request){if(!sameOrigin(req))return json({error:"Forbidden"},403);try{const body=await req.json();if(body.action==="saveLead"){let old=null;if(body.data.id){const r=await db().prepare("SELECT data FROM crm_records WHERE id=? AND kind=?").bind(body.data.id,"lead").first<{data:string}>();if(r)old=JSON.parse(r.data)}const l=lead(body.data,old);if(!l.name||!l.contact)return json({error:"Заполните имя и контакт"},400);await put(l.id,"lead",l);return json(l)}
if(body.action==="deleteLead"){await remove(String(body.id),"lead");return json({ok:true})}
if(body.action==="saveConfig"){const c=body.data;if(!c||!Array.isArray(c.projects)||c.projects.length>150||new TextEncoder().encode(JSON.stringify(c)).length>900000)return json({error:"Размер каталога превышает 900 КБ. Уменьшите изображения."},400);await put("config","config",c);return json(c)}
if(body.action==="saveTask"){let d=body.data,t={id:String(d.id||crypto.randomUUID()),title:String(d.title||"").slice(0,250),due:String(d.due||"").slice(0,25),manager:String(d.manager||"").slice(0,80),leadId:String(d.leadId||""),type:["Задача","Звонок","Встреча","Письмо","Смета"].includes(d.type)?d.type:"Задача",created:String(d.created||new Date().toISOString()).slice(0,32),updated:new Date().toISOString(),done:!!d.done};if(!t.title)return json({error:"Введите название"},400);await put(t.id,"task",t);return json(t)}
if(body.action==="deleteTask"){await remove(String(body.id),"task");return json({ok:true})}
return json({error:"Unknown action"},400)}catch{return json({error:"Не удалось сохранить изменения"},503)}}
