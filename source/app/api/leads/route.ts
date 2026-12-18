import {lead,put,sameOrigin,json,config} from "@/lib/crm-db";
import {estimate} from "@/public/estimate-engine.mjs";
export async function POST(req:Request){if(!sameOrigin(req))return json({error:"Forbidden"},403);try{const raw=await req.json();if(!raw?.name||!raw?.contact)return json({error:"Имя и контакт обязательны"},400);
let snapshot=null,budget=0,context=String(raw.context||"");
if(raw.estimate){try{const cfg=await config();snapshot=estimate(raw.estimate.params,cfg?.settings);budget=snapshot.total;const p=snapshot.params;context=(raw.projectName?String(raw.projectName).slice(0,100)+" · ":"Расчёт: ")+p.area+" м² · "+p.floors+" эт. · "+p.materialName+" · "+p.foundationName+" · "+p.packageName+" · "+budget.toLocaleString("ru-RU")+" ₽";
if(Number(raw.estimate.total)!==budget)return json({error:"Тарифы изменились. Обновите страницу и повторите расчёт."},409)
}catch{return json({error:"Некорректные параметры расчёта"},400)}}else if(raw.channel==="Карточка проекта")budget=Math.max(0,Number(raw.budget)||0);
const row=lead({...raw,context,status:"Новая",manager:"",notes:[],budget,estimate:snapshot});await put(row.id,"lead",row);return json(row,201)}catch{return json({error:"Не удалось сохранить заявку"},503)}}
