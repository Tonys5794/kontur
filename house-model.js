(() => {
  'use strict';
  const canvas=document.getElementById('house-model');
  if(!canvas)return;
  const panel=canvas.closest('.calc-visual'),gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});
  const software=gl?null:canvas.getContext('2d',{alpha:true});
  const label=document.getElementById('model-description'),angleOut=document.getElementById('model-angle');
  let target={area:150,floors:1,materialName:'Газобетон',foundationName:'Плита',packageName:'Тёплый контур'},currentArea=150,angle=.32,targetAngle=.32,drag=null,verts=[],frame=0,last=0;
  let program,buffer,loc={};
  if(gl){
    const shader=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
    program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,`
      attribute vec3 pos;attribute vec3 col;uniform vec3 basisX,basisY,basisZ;uniform vec2 factor;uniform vec3 center;varying vec3 color;
      void main(){vec3 p=pos-center;gl_Position=vec4(dot(p,basisX)*factor.x,dot(p,basisY)*factor.y,-dot(p,basisZ)*.025,1.);color=col;}`));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}`));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);buffer=gl.createBuffer();for(const n of ['pos','col'])loc[n]=gl.getAttribLocation(program,n);for(const n of ['basisX','basisY','basisZ','factor','center'])loc[n]=gl.getUniformLocation(program,n);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  }else if(!software){panel.classList.add('model-fallback');canvas.hidden=true;document.getElementById('model-fallback').hidden=false}
  const colors={concrete:'#a7a5a0',soil:'#b8a78d',wood:'#b48e63',timber:'#b18a57',roof:'#4b5352',chalk:'#e2dfd5',plaster:'#dedbd0',glass:'#95b3b5',dark:'#444d47',floor:'#c5aa86',metal:'#87908d'};
  const rgb=hex=>{const h=hex.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
  const scale=(c,k)=>rgb(c).map(n=>Math.min(1,n*k));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);const norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  const light=norm([-.6,-.9,1.6]);
  function face(points,color,shade=1){
    const n=norm(cross(sub(points[1],points[0]),sub(points[2],points[0]))),c=scale(color,(.70+.30*Math.max(0,dot(n,light)))*shade);
    for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]])verts.push(...p,...c);
  }
  function box(x,y,z,w,d,h,col,top=col){
    if(w<=0||d<=0||h<=0)return;const a=[x,y,z],b=[x+w,y,z],c=[x+w,y+d,z],e=[x,y+d,z],A=[x,y,z+h],B=[x+w,y,z+h],C=[x+w,y+d,z+h],E=[x,y+d,z+h];
    face([a,b,B,A],col);face([b,c,C,B],col);face([c,e,E,C],col);face([e,a,A,E],col);face([A,B,C,E],top);face([e,c,b,a],col);
  }
  function beam(a,b,t,c){const v=norm(sub(b,a)),u=norm(cross(v,Math.abs(v[2])>.94?[0,1,0]:[0,0,1])),q=cross(v,u),r=t/2;const pts=(p)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>p.map((x,k)=>x+r*(i*u[k]+j*q[k])));let aa=pts(a),bb=pts(b);for(let i=0;i<4;i++)face([aa[i],aa[(i+1)%4],bb[(i+1)%4],bb[i]],c);face(aa.slice().reverse(),c);face(bb,c)}
  function windows(x,y,z,w,h,depth=.12){
    box(x,y,z,w,depth,h,colors.dark);box(x+.09,y-.025,z+.09,w-.18,.04,h-.18,colors.glass);
    box(x+w/2-.035,y-.055,z+.08,.07,.07,h-.16,colors.dark);box(x+.07,y-.055,z+h*.58,w-.14,.07,.055,colors.dark);
    box(x-.04,y-.085,z-.035,w+.08,.24,.065,'#c7c7bc');
  }
  function room(x,y,z,w,d,kind){
    if(kind==='living'){
      // Upholstered sofa, low table, a rug and a joined cabinet.
      let sw=Math.min(2.5,w*.7),sx=x+.22,sy=y+d*.60;
      box(sx-.06,sy-.08,z+.005,sw+.5,1.75,.035,'#b7b3a5');
      box(sx,sy,z+.08,sw,.84,.35,'#bbb5a5','#d8d1c2');box(sx,sy+.66,z+.38,sw,.18,.54,'#b5ad9b');box(sx,sy,z+.35,.17,.72,.24,'#c4baaa');box(sx+sw-.17,sy,z+.35,.17,.72,.24,'#c4baaa');
      for(let j=0;j<3;j++)box(sx+.18+j*(sw-.36)/3,sy+.04,z+.42,(sw-.36)/3-.025,.59,.10,'#d7cdbb');
      let tx=sx+sw*.38,ty=sy-.9;for(const dx of [0,.82])for(const dy of [0,.43])box(tx+dx,ty+dy,z+.03,.07,.07,.36,colors.dark);
      box(tx-.05,ty-.04,z+.38,.98,.58,.09,'#94744f');box(tx+.2,ty+.08,z+.47,.24,.16,.025,'#d6d1bc');
    }else if(kind==='bed'){
      let bx=x+w*.33,by=y+d*.32,bw=Math.min(1.7,w*.52),bd=Math.min(2.05,d*.59);
      box(bx,by,z+.08,bw,bd,.26,'#a38c70');box(bx+.04,by+.04,z+.34,bw-.08,bd-.08,.21,'#eee8dc');box(bx-.035,by+bd-.12,z+.19,bw+.07,.11,.73,'#b9a68b');
      box(bx+.06,by+.06,z+.55,bw-.12,bd*.64,.075,'#9baba2');for(let j=0;j<2;j++)box(bx+.09+j*(bw-.16)/2,by+bd-.52,z+.56,(bw-.24)/2,.29,.12,'#e1ddcf');
      box(bx-.41,by+bd-.45,z+.02,.33,.36,.48,'#a38c70');
    }else{
      let length=Math.min(w-.3,2.7),ky=y+d-.68;
      for(let j=0;j<Math.ceil(length/.55);j++){let k=Math.min(.53,length-j*.55);box(x+.15+j*.55,ky,z+.04,k,.55,.80,'#8e9b90');}
      box(x+.10,ky-.04,z+.84,length+.08,.63,.08,'#d6d3c6');box(x+.35,ky+.1,z+.92,.53,.32,.035,'#737d7a');
      let tx=x+w*.42,ty=y+.65;for(let i=0;i<2;i++)for(let j=0;j<2;j++)box(tx+i*.95,ty+j*.64,z+.02,.08,.08,.70,'#71634f');box(tx-.07,ty-.07,z+.72,1.15,.85,.10,'#b59975');
      for(let i=0;i<2;i++){let cx=tx+.15+i*.60,cy=ty-.48;box(cx,cy,z+.06,.06,.06,.46,colors.dark);box(cx+.33,cy,z+.06,.06,.06,.46,colors.dark);box(cx,cy,z+.46,.39,.39,.08,'#b9aa90');box(cx,cy,z+.54,.39,.06,.42,'#b9aa90')}
    }
  }
  function geometry(){
    verts=[];let n=Number(target.floors),foot=currentArea/n,w=Math.sqrt(foot*1.35),d=foot/w,h=2.85,base=.18,top=base+n*h,hw=w/2,hd=d/2,t=.28,mat=target.materialName,found=target.foundationName,pack=target.packageName,finish=pack==='Под ключ',pre=pack==='Предчистовая',ex=mat==='Керамический блок'?'#b87957':mat==='Каркас'?'#c3a077':'#c3c4b9',inside=finish?'#eeeae1':pre?'#d9d7cf':ex;
    // Ground and exposed foundation.
    box(-hw-.65,-hd-.55,-.91,w+1.3,d+1.1,.15,'#d7d0bf','#e0dbce');
    if(found==='Плита'){box(-hw-.16,-hd-.13,-.36,w+.32,d+.26,.36,colors.concrete);box(-hw-.16,-hd-.13,-.44,w+.32,d+.26,.08,'#d9c99c');}
    else if(found==='Ленточный'){for(const x of [-hw,hw-.38,-.19])box(x,-hd,-.76,.38,d,.76,colors.concrete);for(const y of [-hd,hd-.38])box(-hw,y,-.76,w,.38,.76,colors.concrete);box(-hw,-hd,-.84,w,.25,.08,'#c5b99d');}
    else{for(let x=0;x<=3;x++)for(let y=0;y<=3;y++){let xx=-hw+.16+x*(w-.32)/3,yy=-hd+.16+y*(d-.32)/3;box(xx-.085,yy-.085,-.77,.17,.17,.7,'#747c78');box(xx-.18,yy-.18,-.16,.36,.36,.14,colors.concrete)}for(const x of [-hw,hw-.22,-.11])box(x,-hd,-.12,.22,d,.14,colors.wood);for(const y of [-hd,hd-.22])box(-hw,y,-.12,w,.22,.14,colors.wood)}
    for(let j=0;j<n;j++){
      const z=base+j*h,ceil=z+h-.18;
      box(-hw,-hd,z-.18,w,d,.18,found==='Свайный'&&j===0?'#ab8c66':'#b4b1a7',finish?colors.floor:'#d8d4c7');
      if(finish){for(let x=-hw+.16;x<hw-.1;x+=.29)box(x,-hd,z+.003,.013,d,.007,'#a88b67')}
      // Back wall, left wall and exposed right/rear wing; front half is cut away.
      box(-hw,hd-t,z,w,t,h-.18,inside);
      box(-hw,-hd,z,t,d-t,h-.18,inside);
      box(hw-t,hd-d*.40,z,t,d*.40,h-.18,ex);
      box(hw-t,-hd,z,t,.35,h-.18,ex);
      for(const x of [-hw,hw-t]){box(x,-hd-.015,z,t,.04,h-.18,ex);box(x+t*.65,-hd-.032,z,t*.25,.055,h-.18,'#d3b57d')}
      // masonry and exposed timber studs differentiate construction.
      if(mat==='Каркас'){
        for(let x=-hw+.09;x<hw;x+=.62){box(x,hd-t-.07,z,.09,.075,h-.18,colors.timber)}
        for(let y=-hd;y<hd-.1;y+=.62){box(-hw+t,y,z,.075,.09,h-.18,colors.timber)}
        box(-hw,hd-t-.08,z,w,.08,.10,colors.timber);box(-hw,hd-t-.08,ceil-.09,w,.08,.09,colors.timber);
      }else if(!finish&&!pre){
        const course=mat==='Керамический блок'?.25:.4,block=mat==='Керамический блок'?.52:.7,seam=mat==='Керамический блок'?'#d6b7a0':'#dedfd5';
        for(let k=1;k*course<h-.18;k++){let zz=z+k*course;box(-hw,hd-t-.009,zz,w,.012,.014,seam);box(-hw+t,-hd,zz,.012,d-t,.014,seam);for(let x=-hw+(k%2?block*.5:block);x<hw;x+=block)box(x,hd-t-.01,zz-course,.018,.013,course,seam)}
      }
      const winW=Math.min(1.8,w*.24),winZ=z+.72;windows(-hw+t+.25,hd-t-.08,winZ,winW,1.35);windows(hw-t-winW-.28,hd-t-.08,winZ,winW,1.35);
      // A sectioned internal wall and visual distinction between finishing levels.
      const partition=-w*.03;box(partition,hd-d*.48,z,.14,d*.46,h-.18,finish?'#dedbd0':pre?'#d2d1c8':'#bbbbaf');box(partition-.015,hd-d*.48,z,.025,.11,h-.18,'#a7a099');
      if(pre||finish){for(let x=-hw+.35;x<hw-.30;x+=.25)box(x,-hd+.20,z+.02,.025,.58,.025,'#af7657');box(-hw+.34,-hd+.2,z+.02,w-.65,.025,.025,'#af7657');box(hw-.35,hd-t-.1,z,.055,.055,h-.18,'#819d99');box(hw-.40,hd-t-.1,z+.24,.06,.06,h-.42,'#bd8a68')}
      if(finish){box(-hw+t,-hd,z,.045,d-t,.10,'#d8d0bc');box(-hw,hd-t-.045,z,w,.045,.10,'#d8d0bc');room(-hw+t,-hd+.35,z,w*.51-t,d-.65,j===0?'living':'bed');room(partition+.18,-hd+.33,z,w*.49-.4,d-.64,j===0?'kitchen':'bed')}
      if(n>1&&j===0){const stW=.89,stX=partition-.75,stY=-hd+.13,stD=Math.min(d*.75,3.8);for(let i=0;i<14;i++){let rise=(i+1)*h/14;box(stX,stY+i*stD/14,z,stW,stD/14+.012,rise-.03,finish?'#b59772':colors.concrete);box(stX-.035,stY+i*stD/14,z+rise-.03,stW+.07,stD/14+.03,.065,finish?'#a48967':'#c1bdb0')} }
    }
    // Roof with an open front slice, rafters and rear sheathing.
    let rise=Math.min(2.3,w*.22),end=hw+.36;
    const roofFace=(yy0,yy1,xx0,xx1)=>{let f=x=>top+rise*(1-Math.abs(x)/end);face([[xx0,yy0,f(xx0)],[xx1,yy0,f(xx1)],[xx1,yy1,f(xx1)],[xx0,yy1,f(xx0)]],colors.roof);};
    for(const side of [-1,1]){let xx0=side<0?-end:0,xx1=side<0?0:end;roofFace(-hd+d*.57,hd+.30,xx0,xx1);
      for(let y=-hd+d*.57;y<hd+.30;y+=.3)beam([xx0,y,top+rise*(1-Math.abs(xx0)/end)+.027],[xx1,y,top+rise*(1-Math.abs(xx1)/end)+.027],.028,'#67716d');
    }
    for(let y=-hd-.05;y<hd+.36;y+=Math.max(.9,d/5)){beam([-end,y,top+.035],[0,y,top+rise+.035],.14,colors.timber);beam([0,y,top+rise+.035],[end,y,top+.035],.14,colors.timber);beam([-hw+.04,y,top-.10],[hw-.04,y,top-.10],.11,colors.timber)}
    beam([0,-hd-.05,top+rise],[0,hd+.35,top+rise],.14,colors.timber);for(const x of [-end,end])beam([x,-hd-.18,top],[x,hd+.35,top],.15,'#5c655d');
    let cy=hd-d*.10,cx=hw*.52;box(cx,cy,top+.35,.48,.48,rise*.89,'#a1a39a');box(cx-.06,cy-.06,top+.35+rise*.89,.60,.60,.09,'#676e66');
    return {w,d,top,rise};
  }
  function draw(){
    if(!gl&&!software)return;
    const b=canvas.getBoundingClientRect();const dpr=gl?Math.min(devicePixelRatio||1,2):1,W=Math.round(b.width*dpr),H=Math.round(b.height*dpr);if(!W||!H)return;if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    const m=geometry(),cx=Math.cos(angle),sx=Math.sin(angle),el=.26;
    const basisX=[cx,sx,0],basisY=[-sx*Math.sin(el),cx*Math.sin(el),Math.cos(el)],basisZ=[sx*Math.cos(el),-cx*Math.cos(el),Math.sin(el)];
    const viewSize=Math.max(15.7,(m.w+m.d*.45)*1.15,(m.top+m.rise+m.d*.35+1.2)*1.24),fit=2/viewSize,aspect=W/H;
    if(!gl){drawSoftware(W,H,basisX,basisY,basisZ,fit,aspect,(m.top+m.rise-.8)/2);angleOut.textContent=Math.round((angle-.32)*180/Math.PI)+'°';return;}
    gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
    for(const [k,off] of [['pos',0],['col',12]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],3,gl.FLOAT,false,24,off)}
    gl.uniform3fv(loc.basisX,basisX);gl.uniform3fv(loc.basisY,basisY);gl.uniform3fv(loc.basisZ,basisZ);gl.uniform2f(loc.factor,fit,fit*aspect);gl.uniform3f(loc.center,0,0,(m.top+m.rise-.8)/2);gl.drawArrays(gl.TRIANGLES,0,verts.length/6);
    angleOut.textContent=Math.round((angle-.32)*180/Math.PI)+'°';
  }
  // The same mesh and depth testing in a portable CPU renderer.
  let bitmap=null,depth=null,pixels=null;
  function drawSoftware(W,H,bx,by,bz,fit,aspect,cz){
    if(!bitmap||bitmap.width!==W||bitmap.height!==H){bitmap=software.createImageData(W,H);pixels=new Uint32Array(bitmap.data.buffer);depth=new Float32Array(W*H)}
    pixels.fill(0);depth.fill(-Infinity);
    const sx=fit*W*.5,sy=fit*aspect*H*.5;
    for(let i=0;i<verts.length;i+=18){
      let x0=verts[i],y0=verts[i+1],z0=verts[i+2]-cz,x1=verts[i+6],y1=verts[i+7],z1=verts[i+8]-cz,x2=verts[i+12],y2=verts[i+13],z2=verts[i+14]-cz;
      let ax=W*.5+sx*(x0*bx[0]+y0*bx[1]+z0*bx[2]),ay=H*.5-sy*(x0*by[0]+y0*by[1]+z0*by[2]),az=x0*bz[0]+y0*bz[1]+z0*bz[2];
      let ex=W*.5+sx*(x1*bx[0]+y1*bx[1]+z1*bx[2]),ey=H*.5-sy*(x1*by[0]+y1*by[1]+z1*by[2]),ez=x1*bz[0]+y1*bz[1]+z1*bz[2];
      let fx=W*.5+sx*(x2*bx[0]+y2*bx[1]+z2*bx[2]),fy=H*.5-sy*(x2*by[0]+y2*by[1]+z2*by[2]),fz=x2*bz[0]+y2*bz[1]+z2*bz[2];
      let det=(ey-fy)*(ax-fx)+(fx-ex)*(ay-fy);if(Math.abs(det)<.01)continue;
      let minx=Math.max(0,Math.floor(Math.min(ax,ex,fx))),maxx=Math.min(W-1,Math.ceil(Math.max(ax,ex,fx))),miny=Math.max(0,Math.floor(Math.min(ay,ey,fy))),maxy=Math.min(H-1,Math.ceil(Math.max(ay,ey,fy)));
      let du=(ey-fy)/det,dv=(fy-ay)/det,eu=(fx-ex)/det,ev=(ax-fx)/det;
      let col=(255<<24)|(Math.round(verts[i+5]*255)<<16)|(Math.round(verts[i+4]*255)<<8)|Math.round(verts[i+3]*255);
      for(let y=miny;y<=maxy;y++){let u=du*(minx+.5-fx)+eu*(y+.5-fy),v=dv*(minx+.5-fx)+ev*(y+.5-fy),idx=y*W+minx;
        for(let x=minx;x<=maxx;x++,idx++,u+=du,v+=dv){if(u<-.0001||v<-.0001||u+v>1.0001)continue;let zz=fz+u*(az-fz)+v*(ez-fz);if(zz>depth[idx]){depth[idx]=zz;pixels[idx]=col}}
      }
    }
    software.putImageData(bitmap,0,0);
  }
  function tick(t){frame=0;let dt=Math.min(50,t-last||16);last=t;const k=1-Math.exp(-dt/105);currentArea+=(target.area-currentArea)*k;angle+=(targetAngle-angle)*k;draw();if(Math.abs(target.area-currentArea)>.04||Math.abs(targetAngle-angle)>.001)frame=requestAnimationFrame(tick)}
  function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
  window.updateHouseModel=function(values){
    const before=target.floors;target={...target,...values};if(before!==target.floors)currentArea=target.area;
    const fp=target.area/target.floors,w=Math.sqrt(fp*1.35),d=fp/w;
    document.getElementById('model-dimensions').textContent='Габариты модели: '+w.toLocaleString('ru-RU',{maximumFractionDigits:1})+' × '+d.toLocaleString('ru-RU',{maximumFractionDigits:1})+' м';
    label.textContent=target.area+' м² · '+target.floors+' эт. · '+target.materialName+' · '+target.foundationName+' · '+target.packageName;
    if(!gl&&!software){let f=document.getElementById('model-fallback');f.textContent='3D недоступно в браузере. '+label.textContent;return}
    schedule();
  };
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:targetAngle};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging')});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;targetAngle=Math.max(-.55,Math.min(.73,drag.a+(e.clientX-drag.x)*.006));schedule()});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=null;canvas.classList.remove('dragging')});
  document.querySelectorAll('[data-model-turn]').forEach(b=>b.onclick=()=>{let turn=Number(b.dataset.modelTurn);targetAngle=turn===0?.32:Math.max(-.55,Math.min(.73,targetAngle+turn*.18));schedule()});
  new ResizeObserver(schedule).observe(canvas);schedule();
})();
