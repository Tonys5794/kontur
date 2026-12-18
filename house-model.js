(() => {
  'use strict';
  const canvas=document.getElementById('house-model');
  if(!canvas)return;
  const panel=canvas.closest('.calc-visual'),gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});
  const software=gl?null:canvas.getContext('2d',{alpha:true});
  const label=document.getElementById('model-description'),angleOut=document.getElementById('model-angle');
  let target={area:150,floors:1,materialName:'Газобетон',foundationName:'Плита',packageName:'Тёплый контур'},currentArea=150,angle=.48,targetAngle=.48,drag=null,verts=[],frame=0,last=0;
  let program,buffer,loc={},shadowTexture;
  if(gl){
    const shader=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
    program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,`
      attribute vec3 pos;attribute vec3 col;uniform vec3 basisX,basisY,basisZ;uniform vec2 factor;uniform vec3 center;varying vec3 color; varying vec3 world;
      void main(){vec3 p=pos-center;gl_Position=vec4(dot(p,basisX)*factor.x,dot(p,basisY)*factor.y,-dot(p,basisZ)*.025,1.);color=col;world=pos;}`));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision highp float;varying vec3 color; varying vec3 world; uniform sampler2D shadowTex; uniform vec3 lightX,lightY,lightZ; uniform float shadowSize;
      float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float shadow(vec3 p){
        vec2 uv=vec2(dot(p,lightX),dot(p,lightY))/shadowSize+.5;
        float z=dot(p,lightZ);float occ=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 offset=vec2(float(i),float(j))/512.;
          vec2 d=texture2D(shadowTex,uv+offset).rg;
          float stored=(d.r*255.*256.+d.g*255.)/65535.*80.-40.;
          occ+=step(z+.12,stored);
        }
        return 1.-occ/9.*.32;
      }
      void main(){float grain=(hash(floor(world*87.0))-.5)*.035;
      float wood=step(.06,color.r-color.b)*step(color.r,.83);
      float streak=sin(world.x*82.0+sin(world.y*11.0)*2.0)*.013*wood;
      gl_FragColor=vec4(clamp(color*shadow(world)+grain+streak,0.,1.),1.);}`));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);buffer=gl.createBuffer();for(const n of ['pos','col'])loc[n]=gl.getAttribLocation(program,n);for(const n of ['basisX','basisY','basisZ','factor','center','shadowTex','lightX','lightY','lightZ','shadowSize'])loc[n]=gl.getUniformLocation(program,n);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);shadowTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  }else if(!software){panel.classList.add('model-fallback');canvas.hidden=true;document.getElementById('model-fallback').hidden=false}
  const colors={concrete:'#a7a5a0',soil:'#b8a78d',wood:'#b48e63',timber:'#b18a57',roof:'#4b5352',chalk:'#e2dfd5',plaster:'#dedbd0',glass:'#95b3b5',dark:'#444d47',floor:'#c5aa86',metal:'#87908d'};
  const rgb=hex=>{const h=hex.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
  const scale=(c,k)=>rgb(c).map(n=>Math.min(1,n*k));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);const norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  const light=norm([-.65,-.85,1.75]);
  function face(points,color,shade=1){
    const n=norm(cross(sub(points[1],points[0]),sub(points[2],points[0]))),c=scale(color,(.61+.39*Math.max(0,dot(n,light)))*shade);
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
  // Architectural section: the front is intentionally open, with layered
  // cut surfaces. The dimensions scale with the calculated footprint.
  const shadeHex=(hex,k)=>'#'+rgb(hex).map(v=>Math.max(0,Math.min(255,Math.round(v*255*k))).toString(16).padStart(2,'0')).join('');
  function wallX(x,y,z,w,t,h,openings,col){
    const cuts=[...openings].sort((a,b)=>a.x-b.x);let cursor=x;
    for(const o of cuts){let left=Math.max(x,o.x),right=Math.min(x+w,o.x+o.w);if(left>cursor)box(cursor,y,z,left-cursor,t,h,col);if(right>left){box(left,y,z,right-left,t,o.sill,col);box(left,y,z+o.sill+o.h,right-left,t,h-o.sill-o.h,col)}cursor=right}
    if(cursor<x+w)box(cursor,y,z,x+w-cursor,t,h,col);
  }
  function windowX(x,y,z,w,h,t){
    box(x-.04,y-.045,z-.045,w+.08,t+.09,h+.09,'#c8c8bd');
    box(x,y-.07,z,w,.105,h,'#343c39');
    box(x+.065,y-.09,z+.07,w-.13,.055,h-.14,'#839c9c','#c9dddc');
    box(x+.07,y-.115,z+.09,w-.14,.027,h*.58,'#b9ccca');
    box(x+w/2-.038,y-.14,z+.06,.076,.085,h-.12,'#454e48');
    box(x+.03,y-.14,z+h*.60,w-.06,.07,.07,'#454e48');
    box(x-.10,y-.18,z-.06,w+.2,t+.25,.055,'#b4b1a2');
  }
  function sectionWall(x,y,z,t,h,mat,finish,pre){
    // Visible section at the cut plane: exterior finish, insulation, core,
    // vapour/air layer and interior finish.
    let core=mat==='Керамический блок'?'#ae6346':mat==='Каркас'?'#ba9b69':'#b8bbb4';
    box(x,y-.018,z,t,.065,h,core);
    box(x+.015,y-.045,z,.035,.038,h,'#7c8079');
    box(x+.052,y-.045,z,.065,.037,h,'#d7c68b');
    box(x+t-.055,y-.048,z,.055,.04,h,finish||pre?'#e7e4da':'#c6c3b6');
    if(mat==='Керамический блок'){for(let zz=z+.13;zz<z+h-.07;zz+=.23)box(x+.12,y-.061,zz,t-.18,.018,.018,'#e1aa86')}
    else if(mat==='Каркас'){for(const k of [.13,t-.09])box(x+k,y-.062,z,.035,.018,h,'#8e6e48')}
  }
  function shadeFloor(x,y,z,w,d){
    box(x,y,z,w,d,.018,'#d5bb95');
    for(let i=0;i<Math.ceil(w/.24);i++){let xx=x+i*.24,ww=Math.min(.235,x+w-xx);if(ww<=0)continue;let tone=['#c5a77e','#ceb18b','#d5ba95','#c8ae87','#d8be9d'][i%5];
      for(let j=0;j<Math.ceil(d/2.1)+1;j++){let yy=Math.max(y,y+j*2.1-(i%3)*.65),end=Math.min(y+d,y+(j+1)*2.1-(i%3)*.65);if(end>yy)box(xx,yy,z+.014,ww,end-yy-.008,.012,tone)}
    }
  }
  function planter(x,y,z){box(x,y,z,.42,.42,.36,'#877968');for(let i=0;i<7;i++){let a=i*2.4;beam([x+.21,y+.21,z+.28],[x+.21+Math.cos(a)*.25,y+.21+Math.sin(a)*.25,z+.70+(i%3)*.10],.09,['#72856b','#53694e','#8b9b76'][i%3])}}
  function geometry(){
    verts=[];let n=Number(target.floors),foot=currentArea/n,ratio=1.12,w=Math.sqrt(foot*ratio),d=foot/w,h=3.08,base=.19,top=base+n*h,hw=w/2,hd=d/2,t=.34,mat=target.materialName,found=target.foundationName,pack=target.packageName,finish=pack==='Под ключ',pre=pack==='Предчистовая',ex=mat==='Керамический блок'?'#b97453':mat==='Каркас'?'#b89a70':'#b9bdb5',inside=finish?'#f0ede4':pre?'#dddcd4':ex;
    const ground='#c0b39d',cutY=-hd,back=hd-t,wallH=h-.23;
    // The foundation is displayed as a sectional terrain sample, with distinct base courses.
    box(-hw-.65,-hd-.65,-1.02,w+1.30,d+1.30,.16,'#a9a69a','#d9d4c6');
    box(-hw-.38,-hd-.38,-.86,w+.76,d+.76,.10,ground,'#c9bba3');
    if(found==='Плита'){
      box(-hw-.19,-hd-.18,-.56,w+.38,d+.36,.10,'#bfae8c');
      box(-hw-.18,-hd-.15,-.46,w+.36,d+.30,.10,'#e2cc94');
      box(-hw-.14,-hd-.12,-.36,w+.28,d+.24,.36,'#9b9e99','#c9c9bf');
      for(let x=-hw;x<hw;x+=.42)box(x,-hd-.133,-.20,.045,.02,.045,'#616b66');
    }else if(found==='Ленточный'){
      for(const x of [-hw,hw-.44,-.22]){box(x-.12,-hd,-.76,.68,d,.16,'#a0a29b');box(x,-hd,-.60,.44,d,.60,'#aeb1a8')}
      for(const y of [-hd,hd-.44]){box(-hw,y,-.61,w,.44,.61,'#a6a9a0');box(-hw,y-.10,-.77,w,.65,.16,'#989b91')}
    }else{
      const px=Math.max(3,Math.round(w/2.8)),py=Math.max(3,Math.round(d/2.8));
      for(let i=0;i<=px;i++)for(let j=0;j<=py;j++){let x=-hw+.18+i*(w-.36)/px,y=-hd+.18+j*(d-.36)/py;box(x-.075,y-.075,-.76,.15,.15,.68,'#656e69');box(x-.19,y-.19,-.17,.38,.38,.12,'#8c948d');box(x-.23,y-.23,-.76,.46,.46,.09,'#b5b4aa')}
      for(const x of [-hw,hw-.26,-.13])box(x,-hd,-.10,.26,d,.18,'#8a9490');
      for(const y of [-hd,hd-.26])box(-hw,y,-.10,w,.26,.18,'#8a9490');
    }
    const bays=Math.max(2,Math.min(4,Math.round(w/4.5))),innerW=w-2*t,bw=innerW/bays;
    for(let j=0;j<n;j++){
      const z=base+j*h,ceil=z+wallH;
      // Split slab above the stair opening rather than covering the whole stair.
      if(j===1){const holeX=-.65,holeY=-hd+.32,holeW=1.30,holeD=Math.min(d*.64,3.55);
        box(-hw,-hd,z-.23,holeX+hw,d,.23,'#a9aaa2','#dedbd1');box(holeX+holeW,-hd,z-.23,hw-holeX-holeW,d,.23,'#a9aaa2','#dedbd1');box(holeX,-hd,z-.23,holeW,holeY+hd,.23,'#a9aaa2','#dedbd1');box(holeX,holeY+holeD,z-.23,holeW,hd-holeY-holeD,.23,'#a9aaa2','#dedbd1');
      }else box(-hw,-hd,z-.23,w,d,.23,'#a9aaa2',finish?'#cbb28e':'#d6d3c8');
      if(finish){if(j===0)shadeFloor(-hw+t,-hd+.04,z,innerW,d-t-.04);else{shadeFloor(-hw+t,-hd+.04,z,hw-t-.70,d-t-.04);shadeFloor(.70,-hd+.04,z,hw-t-.70,d-t-.04)}}
      // Recessed back-wall window apertures, divided by bay.
      const openings=[];
      for(let k=0;k<bays;k++){let center=-hw+t+(k+.5)*bw,ww=Math.min(2.15,bw*.55),sill=j===0?.55:.78,wh=j===0?1.96:1.55;openings.push({x:center-ww/2,w:ww,sill,h:wh})}
      wallX(-hw,back,z,w,t,wallH,openings,inside);
      for(const o of openings)windowX(o.x,back-.08,z+o.sill,o.w,o.h,t);
      box(-hw,cutY,z,t,d-t,wallH,inside);box(hw-t,hd-d*.52,z,t,d*.52,wallH,ex);
      box(hw-t,cutY,z,t,.75,wallH,ex);
      sectionWall(-hw,cutY,z,t,wallH,mat,finish,pre);sectionWall(hw-t,cutY,z,t,wallH,mat,finish,pre);
      // The visible side has layered exterior panels / masonry, contrasting with its interior.
      let sideY=hd-d*.52;
      if(mat==='Каркас'){
        for(let x=-hw+.12;x<hw-.1;x+=.60){if(!openings.some(o=>x>o.x-.08&&x<o.x+o.w))box(x,back-.07,z,.085,.075,wallH,'#b28b56')}
        for(let y=cutY+.10;y<back;y+=.60)box(-hw+t,y,z,.065,.085,wallH,'#b28b56');
        for(let y=sideY+.05;y<hd;y+=.60)box(hw+.008,y,z,.045,.085,wallH,'#ad8957');
        box(-hw,back-.07,z,w,.075,.09,'#9b754a');box(-hw,back-.07,ceil-.09,w,.075,.09,'#9b754a');
        if(pre||finish){for(let y=sideY+.05;y<hd;y+=.22)box(hw+.02,y,z,.025,.19,wallH,shadeHex('#bfa47d',.94+(Math.round(y*10)%5)*.02))}
      }else{
        const course=mat==='Керамический блок'?.25:.38,block=mat==='Керамический блок'?.48:.68,seam=mat==='Керамический блок'?'#dbb39b':'#e0e0d7';
        for(let zz=z+course;zz<ceil;zz+=course){
          box(hw+.003,sideY,zz,.010,hd-sideY,.013,seam);
          for(let y=sideY+(Math.round((zz-z)/course)%2?block*.5:block);y<hd;y+=block)box(hw+.006,y,zz-course,.010,.015,course,seam);
          if(!finish&&!pre){for(const o of openings){let left=o.x+o.w/2;if(zz<z+o.sill||zz>z+o.sill+o.h)box(left-o.w/2,back-.012,zz,o.w,.013,.012,seam)}box(-hw+t,-hd,zz,.013,d-t,.013,seam)}
        }
        if(!finish&&!pre){for(let x=-hw;x<hw;x+=block){if(!openings.some(o=>x>o.x-.02&&x<o.x+o.w))for(let zz=z;zz<ceil;zz+=course*2)box(x,back-.014,zz,.014,.014,Math.min(course,ceil-zz),seam)}}
      }
      // Room zoning: partitions stop at the cut plane, with door openings and visible wall thickness.
      for(let k=1;k<bays;k++){
        let x=-hw+t+k*bw-.065,py=hd-d*.70;
        if(n===2&&Math.abs(x)<.95)continue;
        box(x,py,z,.13,d*.70-t,wallH,finish?'#e3dfd4':pre?'#d8d6cb':'#bcbdb3');
        box(x-.012,py-.028,z,.15,.045,wallH,'#8e9187');
        box(x,py,z,.13,.96,2.13,finish?'#a99a82':'#b4aa99');
        box(x-.025,py-.028,z+2.10,.18,1.04,.10,'#726f62');
      }
      // Finished sections get skirting, inset flooring, furniture and objects;
      // pre-finish has actual underfloor circuits, wiring and conduits.
      if(pre||finish){
        const loops=Math.max(4,Math.round(w/.32));
        if(pre){for(let i=0;i<loops;i++){let x=-hw+.40+i*(w-.8)/loops;beam([x,-hd+.20,z+.045],[x,-hd+Math.min(1.65,d*.33),z+.045],.027,'#b46c50');if(i%2===0&&i<loops-1)beam([x,-hd+Math.min(1.65,d*.33),z+.045],[x+(w-.8)/loops,-hd+Math.min(1.65,d*.33),z+.045],.027,'#b46c50')}box(-hw+.55,back-.12,z+.47,.55,.09,.65,'#53666a');beam([-hw+.82,back-.15,z+.45],[-hw+.82,back-.15,z+.07],.06,'#537e8b')}
        else{box(-hw+t,-hd,z,.045,d-t,.09,'#c5b99f');box(-hw,back-.045,z,w,.045,.09,'#c5b99f');for(let k=0;k<bays;k++){let rx=-hw+t+k*bw+.12,rw=bw-.24,rd=Math.min(d*.57,6.2),ry=-hd+.50;let kind=j===1?'bed':k===0?'living':k===1?'kitchen':'bed';room(rx,ry,z+.027,rw,rd,kind);if(rw>3.1&&k===0)planter(rx+rw-.65,ry+rd-.65,z+.03)}}
      }else{
        // Visible unfinished slab seams and framed doorway sections.
        for(let x=-hw+t+.8;x<hw-t;x+=2.2)box(x,-hd+.03,z+.008,.017,d-t,.009,'#b9b5a9');
      }
      if(n>1&&j===0){const stW=1.10,stX=-.55,stY=-hd+.32,stD=Math.min(d*.64,3.55);for(let i=0;i<15;i++){let rise=(i+1)*h/15;box(stX,stY+i*stD/15,z,stW,stD/15+.006,rise-.045,finish?'#b59772':'#a7aaa2');box(stX-.035,stY+i*stD/15,z+rise-.045,stW+.07,stD/15+.03,.07,finish?'#c1a47d':'#ccccc1');if(i%3===0)beam([stX-.025,stY+i*stD/15,z+rise],[stX-.025,stY+i*stD/15,z+rise+.88],.045,'#515a55')}beam([stX-.025,stY,z+h/15+.88],[stX-.025,stY+stD,z+h+.88],.065,'#62675d')}
      // Front slab exposes aggregate, insulation and flooring, making storeys distinct.
      box(-hw,-hd-.035,z-.23,w,.045,.145,'#999e96');box(-hw,-hd-.043,z-.085,w,.049,.043,'#d3bd85');box(-hw,-hd-.046,z-.035,w,.052,.044,finish?'#a78964':'#b8b8b0');
    }
    // A compact, coherent gabled roof. Rear cladding remains intact; the
    // cut edge displays roof tiles, sheathing, insulation and one exposed truss.
    let rise=Math.min(3.55,Math.max(1.8,w*.24)),end=hw+.37,roofY=-hd+d*.37;
    const rz=x=>top+rise*(1-Math.abs(x)/end);
    for(const side of [-1,1]){
      const x0=side<0?-end:0,x1=side<0?0:end;
      // Correct winding gives every roof plane a consistent up-facing normal.
      face([[x0,roofY,rz(x0)+.16],[x1,roofY,rz(x1)+.16],[x1,hd+.40,rz(x1)+.16],[x0,hd+.40,rz(x0)+.16]],'#454e4b');
      for(let y=roofY+.08;y<hd+.40;y+=.52){const c=(Math.round(y*20)%2)?'#515b56':'#606b64';beam([x0,y,rz(x0)+.19],[x1,y,rz(x1)+.19],.026,c)}
      for(let k=0;k<Math.ceil(end/.42);k++){let x=side*(k*.42+.10);if(Math.abs(x)<end)beam([x,roofY,rz(x)+.18],[x,hd+.38,rz(x)+.18],.024,'#35403c')}
      for(const [off,c,tb] of [[.11,'#3c4744',.09],[.02,'#c5a781',.075],[-.08,'#d8c78d',.12],[-.19,'#9f8059',.08]])beam([x0,roofY-.018,rz(x0)+off],[x1,roofY-.018,rz(x1)+off],tb,c);
      // Keep just two readable exposed trusses rather than a cage.
      for(const yy of [-hd+.06,roofY-.09]){beam([x0,yy,rz(x0)-.02],[x1,yy,rz(x1)-.02],.15,'#a58155')}
      beam([x0,hd+.39,rz(x0)+.08],[x1,hd+.39,rz(x1)+.08],.13,'#575e57');
    }
    // Rear gable closes attic and gives solid roof mass.
    face([[-hw,hd-.025,top],[hw,hd-.025,top],[0,hd-.025,top+rise]],'#d5d2c7');
    beam([0,-hd+.06,top+rise],[0,hd+.40,top+rise+.19],.18,'#48534d');
    for(const x of [-end,end])beam([x,roofY,top+.12],[x,hd+.39,top+.12],.16,'#454d48');
    for(const y of [-hd+.06,roofY-.09]){beam([-hw+.04,y,top-.10],[hw-.04,y,top-.10],.17,'#a18056');beam([0,y,top-.04],[0,y,top+rise-.04],.14,'#b08d61');for(const sign of [-1,1])beam([0,y,top+.02],[sign*end*.47,y,rz(sign*end*.47)-.04],.10,'#aa895f')}
    let cy=hd-d*.12,cx=hw*.52,cz=rz(cx)+.05;box(cx,cy,cz,.41,.42,.78,'#a3a29b');box(cx-.06,cy-.06,cz+.78,.53,.54,.07,'#59615b');box(cx+.055,cy+.055,cz+.85,.29,.30,.05,'#424b46');
    return {w,d,top,rise};
  }
  // Directional shadow map generated from the same triangles. Works in
  // hardware and fallback renderers, including older laptop browsers.
  const shN=512,shDepth=new Float32Array(shN*shN),shPixels=new Uint8Array(shN*shN*4);
  const shX=norm(cross([0,0,1],light)),shY=norm(cross(light,shX));
  let shadowSize=32, cachedArea=null,cachedKey='',cachedModel=null;
  function buildShadow(m){
    shadowSize=Math.max(16,(m.w+m.d)*.93+4);shDepth.fill(-40);let q=shN/shadowSize;
    for(let i=0;i<verts.length;i+=18){let a=verts.slice(i,i+3),b=verts.slice(i+6,i+9),c=verts.slice(i+12,i+15);
      let ax=shN/2+dot(a,shX)*q,ay=shN/2+dot(a,shY)*q,az=dot(a,light),bx=shN/2+dot(b,shX)*q,by=shN/2+dot(b,shY)*q,bz=dot(b,light),cx=shN/2+dot(c,shX)*q,cy=shN/2+dot(c,shY)*q,cz=dot(c,light);
      let den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.002)continue;
      let minx=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxx=Math.min(shN-1,Math.ceil(Math.max(ax,bx,cx))),miny=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxy=Math.min(shN-1,Math.ceil(Math.max(ay,by,cy)));
      let du=(by-cy)/den,dv=(cy-ay)/den,eu=(cx-bx)/den,ev=(ax-cx)/den;
      for(let y=miny;y<=maxy;y++){let u=du*(minx+.5-cx)+eu*(y+.5-cy),v=dv*(minx+.5-cx)+ev*(y+.5-cy),idx=y*shN+minx;for(let x=minx;x<=maxx;x++,idx++,u+=du,v+=dv){if(u<0||v<0||u+v>1)continue;let z=cz+u*(az-cz)+v*(bz-cz);if(z>shDepth[idx])shDepth[idx]=z}}
    }
    if(gl){for(let i=0;i<shDepth.length;i++){let val=Math.max(0,Math.min(65535,Math.round((shDepth[i]+40)/80*65535)));shPixels[i*4]=val>>8;shPixels[i*4+1]=val&255;shPixels[i*4+2]=0;shPixels[i*4+3]=255}gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,shN,shN,0,gl.RGBA,gl.UNSIGNED_BYTE,shPixels)}
  }
  function shadeAt(x,y,z){let sx=Math.floor((x*shX[0]+y*shX[1]+z*shX[2])/shadowSize*shN+shN/2),sy=Math.floor((x*shY[0]+y*shY[1]+z*shY[2])/shadowSize*shN+shN/2);if(sx<1||sy<1||sx>=shN-1||sy>=shN-1)return 1;let dep=x*light[0]+y*light[1]+z*light[2]+.12,idx=sy*shN+sx,occ=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(shDepth[idx+j*shN+i]>dep)occ++;return 1-occ/9*.32}
  function draw(){
    if(!gl&&!software)return;
    const b=canvas.getBoundingClientRect();const dpr=gl?Math.min(devicePixelRatio||1,2):Math.min(1.35,800/Math.max(1,b.width)),W=Math.round(b.width*dpr),H=Math.round(b.height*dpr);if(!W||!H)return;if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    const key=[target.floors,target.materialName,target.foundationName,target.packageName].join('|');if(!cachedModel||Math.abs(cachedArea-currentArea)>.08||key!==cachedKey){cachedArea=currentArea;cachedKey=key;cachedModel=geometry();buildShadow(cachedModel)}const m=cachedModel,cx=Math.cos(angle),sx=Math.sin(angle),el=.39;
    const basisX=[cx,sx,0],basisY=[-sx*Math.sin(el),cx*Math.sin(el),Math.cos(el)],basisZ=[sx*Math.cos(el),-cx*Math.cos(el),Math.sin(el)];
    const aspect=W/H,viewSize=Math.max(10.5,(Math.abs(cx)*m.w+Math.abs(sx)*m.d+2.0)*1.08,(m.top+m.rise+m.d*.36+1.6)*aspect*1.10),fit=2/viewSize;
    if(!gl){drawSoftware(W,H,basisX,basisY,basisZ,fit,aspect,(m.top+m.rise-.8)/2);angleOut.textContent=Math.round((angle-.48)*180/Math.PI)+'°';return;}
    gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
    for(const [k,off] of [['pos',0],['col',12]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],3,gl.FLOAT,false,24,off)}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.uniform1i(loc.shadowTex,0);gl.uniform3fv(loc.lightX,shX);gl.uniform3fv(loc.lightY,shY);gl.uniform3fv(loc.lightZ,light);gl.uniform1f(loc.shadowSize,shadowSize);gl.uniform3fv(loc.basisX,basisX);gl.uniform3fv(loc.basisY,basisY);gl.uniform3fv(loc.basisZ,basisZ);gl.uniform2f(loc.factor,fit,fit*aspect);gl.uniform3f(loc.center,0,0,(m.top+m.rise-.8)/2);gl.drawArrays(gl.TRIANGLES,0,verts.length/6);
    angleOut.textContent=Math.round((angle-.48)*180/Math.PI)+'°';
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
    for(let i=0;i<pixels.length;i++){if(!pixels[i])continue;let v=pixels[i],noise=((Math.imul(i+1,1597334677)>>>25)&7)-3;let xx=(i%W+.5-W*.5)/sx,yy=(H*.5-Math.floor(i/W)-.5)/sy,zz=depth[i],shadow=shadeAt(xx*bx[0]+yy*by[0]+zz*bz[0],xx*bx[1]+yy*by[1]+zz*bz[1],xx*bx[2]+yy*by[2]+zz*bz[2]+cz);let r=Math.max(0,Math.min(255,Math.round((v&255)*shadow+noise))),g=Math.max(0,Math.min(255,Math.round(((v>>>8)&255)*shadow+noise))),b=Math.max(0,Math.min(255,Math.round(((v>>>16)&255)*shadow+noise)));pixels[i]=(255<<24)|(b<<16)|(g<<8)|r}software.putImageData(bitmap,0,0);
  }
  function tick(t){frame=0;let dt=Math.min(50,t-last||16);last=t;const k=1-Math.exp(-dt/105);currentArea+=(target.area-currentArea)*k;angle+=(targetAngle-angle)*k;draw();if(Math.abs(target.area-currentArea)>.04||Math.abs(targetAngle-angle)>.001)frame=requestAnimationFrame(tick)}
  function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
  window.updateHouseModel=function(values){
    const before=target.floors;target={...target,...values};if(before!==target.floors)currentArea=target.area;
    const fp=target.area/target.floors,w=Math.sqrt(fp*1.12),d=fp/w;
    document.getElementById('model-dimensions').textContent='Габариты модели: '+w.toLocaleString('ru-RU',{maximumFractionDigits:1})+' × '+d.toLocaleString('ru-RU',{maximumFractionDigits:1})+' м';
    label.textContent=target.area+' м² · '+target.floors+' эт. · '+target.materialName+' · '+target.foundationName+' · '+target.packageName;
    if(!gl&&!software){let f=document.getElementById('model-fallback');f.textContent='3D недоступно в браузере. '+label.textContent;return}
    schedule();
  };
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:targetAngle};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging')});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;targetAngle=Math.max(-.72,Math.min(.83,drag.a+(e.clientX-drag.x)*.006));schedule()});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=null;canvas.classList.remove('dragging')});
  document.querySelectorAll('[data-model-turn]').forEach(b=>b.onclick=()=>{let turn=Number(b.dataset.modelTurn);targetAngle=turn===0?.48:Math.max(-.72,Math.min(.83,targetAngle+turn*.18));schedule()});
  new ResizeObserver(schedule).observe(canvas);schedule();
})();
