import {config,json} from "@/lib/crm-db";
export const dynamic="force-dynamic";
export async function GET(){try{return json(await config())}catch{return json({error:"База недоступна"},503)}}
