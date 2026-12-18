// One calculation engine for the browser and the server. All defaults are illustrative,
// not supplier offers or engineering specifications.
export const MODEL_VERSION='kontur-estimate-2';
export const MATERIALS=['Газобетон','Керамический блок','Каркас'];
export const FOUNDATIONS=['Плита','Ленточный','Свайный'];
export const PACKAGES=['Тёплый контур','Предчистовая','Под ключ'];
const round=n=>Math.round(n);
const num=(v,d,min=0,max=1e7)=>Math.min(max,Math.max(min,Number.isFinite(Number(v))&&v!==null&&v!==''?Number(v):d));
export function rates(settings={}){
 const s=settings||{}, warm=num(s.warm,64000,1000),pre=num(s.pre,85000,warm),turnkey=num(s.turnkey,110000,pre);
 const refFoot=150, refWall=2*(Math.sqrt(150*1.12)+Math.sqrt(150/1.12))*2.8*.85, refRoof=150/Math.cos(Math.PI/6);
 const plate=warm*.1875, wall=warm*.34375, roof=warm*.171875, structure=warm*.296875;
 const fields={foundationPlate:plate,foundationStrip:Math.max(0,plate+num(s.strip,-250000,-1e7)/refFoot),foundationPiles:Math.max(0,plate+num(s.piles,-400000,-1e7)/refFoot),
 wallGas:wall*150/refWall*num(s.gas,1,.1,10),wallCeramic:wall*150/refWall*num(s.ceramic,1.15,.1,10),wallFrame:wall*150/refWall*num(s.frame,.83,.1,10),
 roof:roof*150/refRoof,structure,engineering:(pre-warm)*.62,preFinish:(pre-warm)*.38,finish:turnkey-pre,
 twoStructure:num(s.two,1.04,.1,10),height:2.8,openings:15,pitch:30,ratio:1.12};
 const out={};for(const [k,v] of Object.entries(fields)){const bounds={height:[2.2,4.5],openings:[0,50],pitch:[0,60],ratio:[1,3],twoStructure:[.1,10]}[k]||[0,1e6];out[k]=num(s[k],v,...bounds)}
 return out;
}
export function normalize(input){
 const a=Number(input?.area),f=Number(input?.floors);
 if(!Number.isFinite(a)||a<20||a>1000||![1,2].includes(f)||!MATERIALS.includes(input?.materialName)||!FOUNDATIONS.includes(input?.foundationName)||!PACKAGES.includes(input?.packageName))throw new Error('Проверьте параметры расчёта');
 return {area:a,floors:f,materialName:input.materialName,foundationName:input.foundationName,packageName:input.packageName};
}
export function estimate(input,settings={}){
 const p=normalize(input),r=rates(settings),footprint=p.area/p.floors;
 const perimeter=2*(Math.sqrt(footprint*r.ratio)+Math.sqrt(footprint/r.ratio));
 const wallArea=perimeter*r.height*p.floors*(1-r.openings/100),roofArea=footprint/Math.cos(r.pitch*Math.PI/180);
 const rows=[];
 const add=(name,quantity,unit,rate)=>{quantity=Math.round(quantity*100)/100;rate=Math.round(rate*100)/100;rows.push({name,quantity,unit,rate,amount:round(quantity*rate)})};
 add('Фундамент',footprint,'м² пятна',r[['foundationPlate','foundationStrip','foundationPiles'][FOUNDATIONS.indexOf(p.foundationName)]]);
 add('Наружные стены',wallArea,'м² стен',r[['wallGas','wallCeramic','wallFrame'][MATERIALS.indexOf(p.materialName)]]);
 add('Кровля',roofArea,'м² скатов',r.roof);
 add('Перекрытия, окна и прочие работы контура',p.area,'м² дома',r.structure*(p.floors===2?r.twoStructure:1));
 if(p.packageName!==PACKAGES[0]){add('Инженерные коммуникации',p.area,'м² дома',r.engineering);add('Предчистовая отделка',p.area,'м² дома',r.preFinish)}
 if(p.packageName===PACKAGES[2])add('Чистовая отделка',p.area,'м² дома',r.finish);
 return {version:MODEL_VERSION,params:p,rows,total:rows.reduce((sum,row)=>sum+row.amount,0),tariffs:r,assumptions:{footprint,wallArea,roofArea,height:r.height,openings:r.openings,pitch:r.pitch,ratio:r.ratio},demo:settings?.tariffStatus!=='approved',tariffDate:typeof settings?.tariffDate==='string'?settings.tariffDate.slice(0,10):null};
}
export function mortgageEstimate(cost,down,years,annual){
 if(![cost,down,years,annual].every(Number.isFinite)||cost<=0||down<0||down>=100||!Number.isInteger(years)||years<1||years>30||annual<0||annual>40)throw new Error('Проверьте параметры ипотеки');
 const principal=cost*(1-down/100),months=years*12,rate=annual/1200;
 const payment=rate===0?principal/months:principal*rate/(-Math.expm1(-months*Math.log1p(rate)));
 return {principal,downPayment:cost-principal,months,payment,total:payment*months,interest:payment*months-principal};
}
