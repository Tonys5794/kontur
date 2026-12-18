/* GitHub Pages demo only. Never transmits contacts. The real server implementation is in source/. */
(() => {
  const key='kontur-pages-v1',stages=['Новая','Квалификация','Встреча','Смета','Договор','Выиграна','Потеряна'];
  const original=window.fetch.bind(window);
  const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{leads:[],tasks:[],config:null}}catch{return {leads:[],tasks:[],config:null}}};
  const save=s=>localStorage.setItem(key,JSON.stringify(s));
  const result=(data,status=200)=>Promise.resolve(new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}}));
  function deal(raw,old){let now=new Date().toISOString(),status=stages.includes(raw.status)?raw.status:'Новая';let next=raw.next||'',due=raw.due||'',changed=!old||old.status!==status;const rules={'Новая':['Связаться с клиентом',0],'Квалификация':['Уточнить участок и бюджет',1],'Встреча':['Согласовать дату встречи',1],'Смета':['Обсудить смету с клиентом',2],'Договор':['Согласовать договор',2]};if(changed&&rules[status]&&(!next||old&&next===old.next)&&(!due||old&&due===old.due)){next=rules[status][0];due=new Date(Date.now()+rules[status][1]*86400000+7*3600000).toISOString().slice(0,10)}if(changed&&!rules[status]){next='';due=''}return {...raw,next,due,id:old?.id||crypto.randomUUID(),date:old?.date||now,status,budget:Math.max(0,Number(raw.budget)||0),notes:Array.isArray(raw.notes)?raw.notes:[],history:[...(old?.history||[]),...(!old||old.status!==status?[{date:now,text:old?'Этап: '+status:'Заявка создана'}]:[])],updated:now}}
  window.fetch=async (input,init={})=>{
    const url=typeof input==='string'?new URL(input,location.href):new URL(input.url||input.href,location.href);
    if(url.origin!==location.origin||!['/api/config','/api/crm','/api/leads'].includes(url.pathname))return original(input,init);
    try{
      const s=read(),method=(init.method||'GET').toUpperCase();
      if(method==='GET')return result(url.pathname==='/api/config'?s.config:s);
      const b=JSON.parse(init.body||'{}');
      if(url.pathname==='/api/leads'){if(!b.name||!b.contact)return result({error:'Имя и контакт обязательны'},400);let snapshot=null,budget=0;if(b.estimate){snapshot=window.EstimateEngine.estimate(b.estimate.params,s.config?.settings);budget=snapshot.total;if(Number(b.estimate.total)!==budget)return result({error:'Тарифы изменились. Обновите страницу.'},409)}const row=deal({...b,status:'Новая',budget,estimate:snapshot});s.leads.unshift(row);save(s);return result(row,201)}
      if(b.action==='saveLead'){const old=s.leads.find(l=>l.id===b.data.id),row=deal(b.data,old);s.leads=[row,...s.leads.filter(l=>l.id!==row.id)];save(s);return result(row)}
      if(b.action==='deleteLead'){s.leads=s.leads.filter(l=>l.id!==b.id);save(s);return result({ok:true})}
      if(b.action==='saveTask'){const row={...b.data,id:b.data.id||crypto.randomUUID(),created:b.data.created||new Date().toISOString(),updated:new Date().toISOString()};s.tasks=[row,...s.tasks.filter(t=>t.id!==row.id)];save(s);return result(row)}
      if(b.action==='deleteTask'){s.tasks=s.tasks.filter(t=>t.id!==b.id);save(s);return result({ok:true})}
      if(b.action==='saveConfig'){s.config=b.data;save(s);return result(s.config)}
      return result({error:'Неизвестное действие'},400)
    }catch(e){return result({error:'Локальное хранилище недоступно или заполнено'},503)}
  };
})();
