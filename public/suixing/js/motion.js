// Render in source space. The preview and player use the same sync/hold API.
window.DMotion=(()=>{
 const canvas=document.createElement('canvas'), c=canvas.getContext('2d',{alpha:false});
 canvas.id='scene-motion';canvas.setAttribute('aria-hidden','true');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const {sin,cos,PI}=Math;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>clamp(x)**2*(3-2*clamp(x));
 let id='',url='',img,panel,pos,owner,pausedVideo,frame=0,last=0,next=0,t=0,mode='new';
 function cancel(){cancelAnimationFrame(frame);frame=last=next=0}
 function stop(){cancel();canvas.remove()}
 function hold(box,on){
   if(on){
     owner=box;cancel();
     const video=document.getElementById('wallVid');
     if(video&&!video.paused){pausedVideo=video;video.pause()}
   }else if(owner===box){
     owner=null;
     if(pausedVideo?.isConnected&&!document.hidden)pausedVideo.play().catch(()=>{});
     pausedVideo=null;start();
   }
 }
 function sync(box,scene,src,anchor={x:50,y:50}){
   panel=box;pos=anchor;
   if(!scene||!c){id='';img=null;stop();canvas.width=canvas.height=1;return}
   if(scene!==id||src!==url){
     stop();id=scene;url=src;t=0;
     const current=img=new Image();
     current.onload=()=>{if(img===current)start()};
     current.src=src;
   }
   start();
 }
 function active(){
   return id&&panel?.isConnected&&img?.complete&&img.naturalWidth&&!document.hidden&&
     document.body.classList.contains('player-open')&&!reduce.matches&&mode!=='still';
 }
 function start(){
   if(!active()){stop();return}
   const width=panel.clientWidth||innerWidth,height=panel.clientHeight||innerHeight;
   const k=Math.min(devicePixelRatio||1,1440/Math.max(width,height));
   const w=Math.max(1,Math.round(width*k)),h=Math.max(1,Math.round(height*k));
   if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
   if(canvas.parentNode!==panel)panel.prepend(canvas);
   paint();
   if(!owner&&!frame)frame=requestAnimationFrame(draw);
 }
 function draw(now){
   frame=0;
   if(!active()||!canvas.isConnected){stop();return}
   if(owner)return;
   if(now>=next-.65){
     if(last)t+=Math.min(100,now-last)*.001;
     last=now;
     const interval=1000/20;
     next=next&&now-next<interval?next+interval:now+interval;
     paint();
   }
   frame=requestAnimationFrame(draw);
 }
 function paint(){
   const w=canvas.width,h=canvas.height,W=img.naturalWidth,H=img.naturalHeight;
   const s=Math.max(w/W,h/H),ox=(w-W*s)*pos.x/100,oy=(h-H*s)*pos.y/100;
   c.save();
   if(mode==='old'&&id!=='coast'&&window.drawOriginal)window.drawOriginal(c,img,t,id,w,h,pos);
   else{
     c.setTransform(s,0,0,s,ox,oy);
     if(id!=='silk')c.drawImage(img,0,0);
     if(id==='city')window.cityLights(c,img,t);
     else if(id==='whale')window.whaleScene(c,img,t);
     else if(['gold','sakura','snow'].includes(id))window.seasonScene(c,img,t,id);
     else {
       c.scale(W/1100,H/619);
       if(id==='silk')silk(t,Math.max(0,-ox/s/W*1100),Math.min(1100,(w-ox)/s/W*1100),s*W/1100);
       else if(id==='aurora')fjord(t);
       else if(id==='coast')coast(t);
     }
   }
   c.restore();
   if(canvas.dataset.scene!==id)canvas.dataset.scene=id;
 }
 // A cached soft highlight. Changing the transform leaves the mountain edge intact.
 function soft(color){
   const el=document.createElement('canvas');el.width=el.height=128;
   const g=el.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
   r.addColorStop(0,color);r.addColorStop(.42,color+'78');r.addColorStop(1,color+'00');
   g.fillStyle=r;g.fillRect(0,0,128,128);return el;
 }
 const mint=soft('#2cfcaf'),rose=soft('#ffbca2'),lilac=soft('#f1c4ff');
 function glow(tile,x,y,rx,ry,a,angle=0){
   c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=a;
   c.drawImage(tile,-rx,-ry,rx*2,ry*2);c.restore();
 }
 function strip(x,y,w,h,X,Y,width,height){
   const sx=img.naturalWidth/1100,sy=img.naturalHeight/619;
   c.drawImage(img,x*sx,y*sy,w*sx,h*sy,X,Y,width,height);
 }
 function water(t,sea){
   const top=sea?328:409,depth=sea?198:210;
   c.save();
   if(sea){
     // Keep rocks, the cliff, the guardrail and foreground grass out of the sea.
     c.beginPath();c.moveTo(0,328);
     for(const [x,y] of [[825,328],[825,351],[856,363],[834,380],[798,390],[826,401],[783,429],[716,438],[685,461],[511,453],[398,500],[0,524]])c.lineTo(x,y);
     c.closePath();c.clip();
   }
   for(let j=0;j<depth;j+=2){
     const z=j/depth,p=82*Math.sqrt(.02+z)-t*1.23;
     const dx=(.7+4.6*z)*(sin(p)+.42*sin(1.6*p+.91*t));
     const dy=(.18+1.4*z)*cos(.86*p+.54*t);
     c.globalAlpha=ease(z*12)*ease((1-z)*6)*(sea?.74:.93);
     strip(0,top+j+dy,1100,2.35,dx-10,top+j,1120,2.35);
   }
   c.restore();
 }
 function fjord(t){
   water(t,false);
   c.save();c.globalCompositeOperation='screen';
   // Two translucent folds follow the bands already present in the photograph.
   for(let j=0;j<2;j++){
     for(let i=0;i<68;i++){
       const u=i/67,x=525+590*u,p=u*10-.34*t+j*2.7;
       const y=(j?298-152*u:246-238*u)+17*sin(p)+6*sin(2.34*p+.18*t);
       const a=ease(4*u)*(.042+.019*sin(p-.7)+.008*cos(p*4+.35*t));
       glow(mint,x+12,y-29,12,65+18*cos(p),a,.35+.13*sin(p));
     }
   }
   for(let i=0;i<4;i++){
     const p=t*.33+i*2.31;
     glow(mint,616+i*80+26*sin(p),459+i*21,114,22+6*cos(p),.049+.035*sin(p),.13);
   }
   c.fillStyle='#d8fffc';
   for(let i=0;i<54;i++){
     const x=75+(i*.618034%1)*862,y=6+(i*.41421%1)*162;
     c.globalAlpha=.10+.31*(.5+.5*cos(i*21+t*(.39+i%7*.06)))**3;
     c.beginPath();c.arc(x,y,.34+i%4*.115,0,PI*2);c.fill();
   }
   c.restore();
 }
 function coast(t){
   for(let y=0;y<242;y+=4){
     const d=12+11*sin(.17*t+1.2*y/242);
     const q=ease(1-y/242);
     strip(0,y,1100,4.4,-d*q,y,1100+24*q,4.4);
   }
   water(t,true);
   c.save();c.globalCompositeOperation='screen';
   glow(rose,816,323,110,32,.088+.04*sin(t*.42));
   for(let i=0;i<46;i++){
     const z=(i*.618034)%1,x=813-(i*.421%1)*(34+z*65),y=330+z*67;
     glow(rose,x+3*sin(t+i),y+.5*sin(2*t+i),2+z*10,.47+z*.52,.42*(.5+.5*sin(1.76*t+13*i))**4);
   }
   c.restore();
   vehicle((t/22+.56)%1);
 }
 // From the far bend to the lower edge, along the inside of the painted line.
 const route=[[917,399,2.5],[880,404,4],[902,412,6],[947,426,10],[973,447,15],[939,474,22],[847,512,32],[730,565,46],[574,663,72]];
 function at(f){
   const v=f*(route.length-1),i=Math.min(route.length-2,Math.floor(v)),u=v-i;
   const a=route[Math.max(0,i-1)],b=route[i],d=route[i+1],e=route[Math.min(i+2,route.length-1)];
   return b.map((n,k)=>n+.5*u*(d[k]-a[k]+u*(2*a[k]-5*n+4*d[k]-e[k]+u*(3*(n-d[k])+e[k]-a[k]))));
 }
 function vehicle(f){
   const [x,y,w]=at(f),[nx]=at(Math.min(1,f+.016)),[px]=at(Math.max(0,f-.016));
   const dir=Math.tanh((nx-px)*.85/w);
   c.save();c.translate(x,y);c.scale(w,w);c.globalAlpha=ease(f*16);
   c.fillStyle='#080810';c.beginPath();c.ellipse(0,0,.55,.094,0,0,7);c.fill();
   const paint=c.createLinearGradient(0,-.5,0,0);
   ['#bf846f','#261d2a','#69484b','#191824','#0c0b10'].forEach((s,i)=>paint.addColorStop(i/4,s));
   c.fillStyle=paint;c.beginPath();c.moveTo(-.5,-.046);c.lineTo(-.48,-.25);
   c.lineTo(-.3-.12*dir,-.46);c.quadraticCurveTo(-.12*dir,-.51,.29-.12*dir,-.46);
   c.lineTo(.48,-.25);c.lineTo(.5,-.046);c.fill();
   c.fillStyle='#141321';c.beginPath();c.moveTo(-.34,-.29);c.lineTo(-.23-dir*.12,-.434);
   c.lineTo(.23-dir*.12,-.434);c.lineTo(.34,-.29);c.fill();
   for(const side of [-1,1]){
     c.save();c.translate(.32*side+.06*dir,-.19);
     c.fillStyle='#fff2d7';c.fillRect(-.08,-.032,.16,.055);
     c.globalCompositeOperation='screen';
     if(mode==='old'){c.drawImage(rose,-.41,-.27,.82,.54);
     c.transform(1,0,dir*1.48,1,0,0);
     const g=c.createLinearGradient(0,0,0,1.35);g.addColorStop(0,'#ffc98c52');g.addColorStop(1,'#ffb37100');
     c.fillStyle=g;c.beginPath();c.moveTo(-.06,0);c.lineTo(.06,0);c.lineTo(.66,1.35);c.lineTo(-.66,1.35);c.fill();
     }else{const samples=Array.from({length:8},(_,i)=>{const k=i/7,d=.087+(.012-.087)*k,u=Math.min(1,f+d),p=at(u),q=at(Math.min(1,u+.01)),r=at(Math.max(0,u-.01)),dx=(p[0]-x)/w+side*.27-(.32*side+.06*dir),dy=(p[1]-y)/w+.19,alpha=ease(f*16)*(.01+.22*(1-Math.cos(Math.PI*k))/2)*(f+d<=1?1:0);return[dx,dy,.46,.42-.23*k,alpha,Math.atan2(q[1]-r[1],q[0]-r[0])]});
samples.forEach(row => glow(rose, ...row));
glow(rose, 0, 0, .48, .075, .56, 0);
glow(rose, 0, 0, .18, .13, .85, 0);}c.restore();
   }
   c.restore();
 }
 function silk(t,left,right,scale){
   // Integer destination edges prevent seams. Pin the ends and leave room for the swell.
   const step=3/scale;
   const wave=x=>sin(PI*x/1100)*(14*sin(.0068*x-.44*t)+5*sin(.014*x-.64*t+.8));
   for(let x=left;x<right;x+=step){
     const width=Math.min(step,1100-x);
     strip(x,0,width,619,x,wave(x)-21,width+.02/scale,661);
   }
   c.save();c.globalCompositeOperation='screen';
   const folds=[
     [[392,444],[487,413],[567,347],[633,265],[697,215],[752,191],[859,177],[954,149],[1058,44],[1100,11]],
     [[444,499],[549,459],[630,399],[713,354],[793,344],[883,325],[962,298],[1030,259],[1100,232]]
   ];
   folds.forEach((points,j)=>{
     const v=(.5+.48*sin(t*.29+3.1*j))*(points.length-1),i=Math.floor(v),f=v-i;
     const [x,y]=points[i],[X,Y]=points[i+1],u=x+(X-x)*f;
     const angle=Math.atan2(Y-y,X-x);
     glow(lilac,u,(y+(Y-y)*f)*661/619-21+wave(u),133,39,.081+.028*cos(.69*t+j),angle);
   });
   c.restore();
 }
 document.addEventListener('visibilitychange',start);reduce.addListener(start);
 return {sync,hold,stop,setMode(value){mode=value;cancel();start()}};
})();

;
window.GMotion=(()=>{
  'use strict';
  const W=1672,H=941,{sin,cos,PI,min,max}=Math;
  const ids=['aurora','coast','silk','whale','gold','sakura','snow','city'];
  const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false});
  canvas.id='scene-motion';canvas.setAttribute('aria-hidden','true');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let panel,source,id='',src='',anchor={x:50,y:50},owner,video;
  let frame=0,clock=0,due=0,time=0,still=false,running=false,scene,bounds,cover;
  function layer(w,h,paint){
    const el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'),w,h);return el
  }
  function stops(g,colors){colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
  function beam(col){
    return layer(160,160,(g,w,h)=>{
      g.fillStyle=stops(g.createRadialGradient(80,80,0,80,80,80),
        [col,col+'cc',col+'66',col+'1c',col+'00']);g.fillRect(0,0,w,h)
    })
  }
  function light(g,tile,x,y,rx,ry,angle,a){
    if(a<=0)return;
    g.save();g.globalAlpha=min(1,a);g.translate(x,y);g.rotate(angle);
    g.drawImage(tile,-rx,-ry,2*rx,2*ry);g.restore()
  }
  function relief(img,x,y,w,h,core=.24){
    return layer(w,h,g=>{
      g.drawImage(img,x,y,w,h,0,0,w,h);g.globalCompositeOperation='destination-in';g.scale(w/2,h/2);
      const m=g.createRadialGradient(1,1,0,1,1,1);m.addColorStop(0,'#fff');
      m.addColorStop(core,'#fff');m.addColorStop(1,'#fff0');g.fillStyle=m;g.fillRect(0,0,2,2)
    })
  }
  function vapour(rgb,seed){
    return layer(384,104,(g,w,h)=>{
      const data=g.createImageData(w,h),a=data.data;
      function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
      const fields=[4,8,16,32,64].map(n=>({n,v:Float32Array.from({length:n*n},random)}));
      function sample({n,v},x,y){
        const u=x*n,b=y*n,i=Math.floor(u),j=Math.floor(b),fx=smooth(u-i),fy=smooth(b-j);
        const k=(i+n)%n,l=(k+1)%n,m=(j+n)%n*n,o=(m+n)%(n*n);
        return ((1-fx)*v[m+k]+fx*v[m+l])*(1-fy)+((1-fx)*v[o+k]+fx*v[o+l])*fy;
      }
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=i/w,y=j/h,d=sample(fields[0],x,y)*.19;let v=0;
        for(let k=0;k<5;k++)v+=sample(fields[k],x+d,.65*y+d)*(.49*.55**k);
        const p=(j*w+i)*4;
        a[p]=rgb[0];a[p+1]=rgb[1];a[p+2]=rgb[2];
        a[p+3]=255*clamp((v-.22)*1.8)*sin(PI*x)**2*sin(PI*y)**2;
      }
      g.putImageData(data,0,0);
    });
  }
  function water(g,img,t,top,open){
    const rows=H-top;g.save();
    if(open){
      g.beginPath();
      [[0,682],[916,682],[920,701],[1070,706],[1118,746],[1672,757],[1672,941],[0,941]].forEach(p=>g.lineTo(...p));
      g.closePath();g.clip();
    }
    for(let j=0;j<rows;j+=2){
      const z=j/rows,y=top+j,q=smooth(z*18)*smooth((1-z)*14);
      const phase=(open?112:88)*Math.sqrt(.034+z);
      const a=phase-t*(open?1.52:1.11),b=phase*.63-t*.51+1.3;
      const dx=q*(.36+z*(open?3.7:8))*(sin(a)+.5*sin(b)+.14*cos(1.6*a));
      const dy=q*(.28+z*(open?1.22:1.74))*(.73*cos(b)+.37*sin(a*1.1)),span=min(rows-j,2.37);
      g.drawImage(img,0,y+dy,W,span,dx,y,W,span)
    }
    g.restore()
  }
  function fjord(img){
    const green=beam('#52dcba'),frost=beam('#97d0df'),soft=relief(img,846,0,826,414,.25);
    return (g,t)=>{
      g.drawImage(img,0,0);water(g,img,t,701,false);
      g.save();g.beginPath();
      [[722,0],[1672,0],[1672,325],[1550,403],[1480,451],[1363,522],[1291,594],[1105,553],[1003,555],[880,475],[749,392]].forEach(p=>g.lineTo(...p));
      g.closePath();g.clip();g.globalCompositeOperation='lighter';
      g.globalAlpha=.094+.075*sin(t*.32);g.drawImage(soft,846,0);
      g.globalCompositeOperation='screen';
      for(let i=0;i<=124;i++){
        const u=i/124,x=858+806*u,p=8*u-t*.28+.37*sin(.18*t),y=546-365*u+55*sin(5*u-.5)+20*sin(p);
        const a=smooth(u*6)*(.021+.010*cos(2.2*p+.34*t)+.008*sin(9*p+u*8));
        light(g,green,x,y-54,14,130+29*cos(p),.27+.09*sin(p),a);
        light(g,frost,x-12,y-106,20,105,.39,.27*a);
      }
      g.restore();g.save();g.globalCompositeOperation='screen';
      for(let i=0;i<4;i++){
        const f=i*1.8+t*.34;
        light(g,green,980+98*i+41*sin(f),764+23*i+4*sin(f),143,40,.16,.033+.025*cos(f))
      }
      g.restore()
    }
  }
  function dusk(img){
    const amber=beam('#f9b490'),haze=relief(img,302,23,1036,382,.42);
    return (g,t)=>{
      g.drawImage(img,0,0);g.save();g.globalAlpha=.65;
      g.drawImage(haze,302+17*sin(.092*t),23+2.8*cos(.13*t));g.restore();
      water(g,img,t,682,true);g.save();g.globalCompositeOperation='screen';
      const pulse=.5+.5*sin(.27*t);
      light(g,amber,646+36*sin(t*.13),673,284,25,-.012,.065+.09*pulse);
      for(let i=0;i<76;i++){
        const z=(i*.61803399)%1,delta=(i*.413953%1)-.5;
        const x=747+(110+249*z)*delta+8*sin(.67*t+5*i),y=684+246*z*z+z*1.3*sin(.85*t+i);
        const f=.5+.5*cos(.93*t+20*i+sin(.6*t+i));
        light(g,amber,x,y,9+26*z,.53+.85*z,.002,(.048+.126*pulse)*f**2*(1-.54*z));
      }
      g.restore()
    }
  }
  function satin(img){
    const glint=beam('#eec9d1'),shade=beam('#0a071c');
    return (g,t,b)=>{
      const lift=x=>{
        const u=x/W;
        return sin(PI*u)*(14*sin(7.3*u-t*.335)+4.5*sin(15*u-.49*t+.5))
      };
      const step=3/b.s,end=min(W,b.x+b.w+step);
      for(let x=max(0,b.x-step);x<end;x+=step){
        const dx=min(W-x,step+.32/b.s),dy=lift(x),stretch=.009*sin(.39*t-x*.006)*sin(PI*x/W);
        g.drawImage(img,x,0,dx,H,x,dy-23+stretch*H*.5,dx,H+46-stretch*H);
      }
      g.save();g.globalCompositeOperation='screen';
      for(let j=0;j<2;j++){
        const u=.5+.5*sin(.24*t+2.88*j),x=745+668*u;
        const y=j?608-246*u-33*sin(u*PI):425-248*u-77*sin(u*PI);
        light(g,glint,x,y+lift(x),233,54,j?-.34:-.69+.46*u,.043+.026*cos(.42*t+j))
      }
      g.globalCompositeOperation='source-over';
      light(g,shade,881+208*cos(.22*t),678+42*sin(.24*t),391,117,-.56,.12);g.restore()
    }
  }
  const api={W,H,clamp,smooth,layer,stops,beam,light,relief,vapour};
  function create(key,img){
    switch(key){
      case 'aurora':return fjord(img);
      case 'coast':return dusk(img);
      case 'silk':return satin(img);
      case 'whale':return window.whaleScene(img,api);
      case 'city':return window.cityLights(img,api);
      default:return window.seasonScene(img,key,api);
    }
  }
  function cancel(){if(frame)cancelAnimationFrame(frame);clock=frame=due=0}
  function detach(){cancel();canvas.remove()}
  function stop(){running=false;detach();cover=null}
  function active(){return running&&panel?.isConnected&&id&&scene&&c&&document.body.classList.contains('player-open')&&!document.hidden&&!reduce.matches&&!still}
  function paint(){
    const {s,tx,ty}=bounds;
    c.save();c.setTransform(s,0,0,s,tx,ty);scene(c,time,bounds);c.restore();
    if(cover){
      const amount=1-smooth(time/.32);
      if(amount>0){
        c.save();c.globalAlpha=amount;c.drawImage(cover,0,0,canvas.width,canvas.height);c.restore();
      }else cover=null;
    }
  }
  function tick(now){
    frame=0;
    if(!active()||!canvas.isConnected){detach();return}
    if(owner)return;
    if(now>=due-.25){
      if(clock)time+=min(100,now-clock)*.001;
      clock=now;due=due&&now-due<50?due+50:now+50;paint()
    }
    frame=requestAnimationFrame(tick);
  }
  function start(){
    if(!active()){detach();return}
    const width=panel.clientWidth||innerWidth,height=panel.clientHeight||innerHeight;
    const cap=id==='city'?1368:1440;
    const k=min(window.devicePixelRatio||1,cap/max(width,height));
    const w=max(1,Math.round(width*k)),h=max(1,Math.round(height*k));
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w;canvas.height=h;
      if(cover&&(cover.width/cover.height-w/h)**2>.0001)cover=null
    }
    const s=max(w/W,h/H);
    const tx=(w-W*s)*clamp(anchor.x/100),ty=(h-H*s)*clamp(anchor.y/100);
    bounds={s,tx,ty,x:-tx/s,y:-ty/s,w:w/s,h:h/s};
    if(canvas.parentNode!==panel)panel.prepend(canvas);
    canvas.dataset.scene=id;paint();
    if(!owner&&!frame)frame=requestAnimationFrame(tick);
  }
  function sync(box,key,url,position={x:50,y:50}){
    if(!c||!ids.includes(key)||!url){stop();id='';source=scene=null;canvas.width=canvas.height=1;return}
    panel=box;anchor=position;running=true;
    if(key!==id||url!==src){
      cancel();
      if(canvas.isConnected&&!owner&&!still&&!reduce.matches&&!document.hidden){
        cover=layer(canvas.width,canvas.height,g=>g.drawImage(canvas,0,0));
      }else cover=null;
      scene=null;id=key;src=url;time=0;
      if(!cover)canvas.remove();
      const current=source=new Image();
      current.onload=()=>{
        if(current!==source||id!==key)return;
        if(owner)cover=null;
        scene=create(key,current);start()
      };
      current.onerror=()=>{if(source===current){cover=null;detach()}};
      current.src=url;
    }else if(scene)start();
  }
  function hold(box,on){
    if(on){
      owner=box;cancel();
      const v=document.getElementById('wallVid');
      if(v&&!v.paused){video=v;video.pause()}
    }else if(owner===box){
      owner=null;if(video?.isConnected&&!document.hidden)video.play().catch(()=>{});
      video=null;start()
    }
  }
  function setStill(value){still=!!value;cover=null;start()}
  function resume(){if(reduce.matches)cover=null;start()}
  document.addEventListener('visibilitychange',resume);
  if(reduce.addEventListener)reduce.addEventListener('change',resume);else reduce.addListener(resume);
  return {sync,hold,stop,setStill};
})();

;
/* 静境 · All eight images are composed at 1672 × 941. All drawing is in those coordinates. */
window.FMotion=(()=>{
  'use strict';
  const W=1672,H=941,{sin,cos,PI,min,max,abs}=Math;
  const ids=['aurora','coast','silk','whale','gold','sakura','snow','city'];
  const clamp=x=>min(1,max(0,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const panelCanvas=document.createElement('canvas');
  panelCanvas.id='scene-motion';
  panelCanvas.setAttribute('aria-hidden','true');
  const c=panelCanvas.getContext('2d',{alpha:false});
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let panel,source,id='',src='',anchor={x:50,y:50},heldBy=null,pausedVideo;
  let frame=0,clock=0,due=0,time=0,still=false,running=false,scene;
  let bounds={x:0,y:0,w:W,h:H},cover;
  // Soft lighting maps are rasterized once. No pixel readback on file://.
  function layer(w,h,fn){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;fn(el.getContext('2d'),w,h);
    return el;
  }
  function stops(g,colors){
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
  }
  function beam(col){
    return layer(160,160,(g,w,h)=>{
      g.fillStyle=stops(g.createRadialGradient(80,80,0,80,80,80),
        [col,col+'cc',col+'66',col+'1c',col+'00']);
      g.fillRect(0,0,w,h);
    });
  }
  function light(g,tile,x,y,rx,ry,angle,a){
    if(a<=0)return;
    g.save();g.globalAlpha=min(1,a);
    g.translate(x,y);g.rotate(angle);g.drawImage(tile,-rx,-ry,2*rx,2*ry);g.restore();
  }
  // Extract a soft window in the source. Lighter keeps an object's original tonal relief.
  function relief(img,x,y,w,h,core=.24){
    return layer(w,h,g=>{
      g.drawImage(img,x,y,w,h,0,0,w,h);
      g.globalCompositeOperation='destination-in';
      g.scale(w/2,h/2);
      const m=g.createRadialGradient(1,1,0,1,1,1);
      m.addColorStop(0,'#fff');m.addColorStop(core,'#fff');m.addColorStop(1,'#fff0');
      g.fillStyle=m;g.fillRect(0,0,2,2);
    });
  }
  // Tileable turbulent density for airborne sand & fog. Five octaves of value noise.
  function vapour(rgb,seed){
    return layer(384,104,(g,w,h)=>{
      const data=g.createImageData(w,h),a=data.data;
      function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
      const fields=[4,8,16,32,64].map(n=>({n,v:Float32Array.from({length:n*n},random)}));
      function sample(field,x,y){
        const {n,v}=field,u=x*n,b=y*n,i=Math.floor(u),j=Math.floor(b);
        const fx=smooth(u-i),fy=smooth(b-j);
        const k=(i+n)%n,l=(k+1)%n,m=(j+n)%n*n,o=(m+n)%(n*n);
        return ((1-fx)*v[m+k]+fx*v[m+l])*(1-fy)+((1-fx)*v[o+k]+fx*v[o+l])*fy;
      }
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=i/w,y=j/h,d=sample(fields[0],x,y)*.19;
        let v=0;
        for(let k=0;k<5;k++)v+=sample(fields[k],x+d,.65*y+d)*(.49*.55**k);
        const p=(j*w+i)*4;
        a[p]=rgb[0];a[p+1]=rgb[1];a[p+2]=rgb[2];
        a[p+3]=255*clamp((v-.22)*1.8)*sin(PI*x)**2*sin(PI*y)**2;
      }
      g.putImageData(data,0,0);
    });
  }
  // Reflect a travelling wave field. No displacements are applied to the skyline.
  function water(g,img,t,top,open){
    const rows=H-top;
    const step=2;
    g.save();
    if(open){
      g.beginPath();
      [[0,682],[916,682],[920,701],[1070,706],[1118,746],[1672,757],[1672,941],[0,941]].forEach(p=>g.lineTo(...p));
      g.closePath();g.clip();
    }
    for(let j=0;j<rows;j+=step){
      const z=j/rows,y=top+j,q=smooth(z*18)*smooth((1-z)*14);
      const phase=(open?112:88)*Math.sqrt(.034+z);
      const a=phase-t*(open?1.52:1.11),b=phase*.63-t*.51+1.3;
      const dx=q*(.36+z*(open?3.7:8))*(sin(a)+.5*sin(b)+.14*cos(1.6*a));
      const dy=q*(.28+z*(open?1.22:1.74))*(.73*cos(b)+.37*sin(a*1.1));
      const span=min(rows-j,step+.37);
      g.drawImage(img,0,y+dy,W,span,dx,y,W,span);
    }
    g.restore();
  }
  function fjord(img){
    const green=beam('#52dcba'),frost=beam('#97d0df');
    const soft=relief(img,846,0,826,414,.25);
    return (g,t)=>{
      g.drawImage(img,0,0);water(g,img,t,625,false);
      // Sky mask follows the illuminated ridgeline and keeps the shadow side perfectly still.
      g.save();
      g.beginPath();
      [[730,0],[1672,0],[1672,270],[1597,309],[1530,312],[1470,352],[1380,365],[1316,437],[1250,435],[1140,452],[1040,455],[925,430],[830,405]].forEach(p=>g.lineTo(...p));
      g.closePath();g.clip();g.globalCompositeOperation='lighter';
      g.globalAlpha=.094+.075*sin(t*.32);g.drawImage(soft,846,0);
      g.globalCompositeOperation='screen';
      for(let i=0;i<=124;i++){
        const u=i/124,x=858+806*u;
        const p=8*u-t*.28+.37*sin(.18*t),y=425-340*u+35*sin(5*u-.5)+22*sin(p);
        const a=smooth(u*6)*(.021+.010*cos(2.2*p+.34*t)+.008*sin(9*p+u*8));
        light(g,green,x,y-54,14,130+29*cos(p),.27+.09*sin(p),a);
        light(g,frost,x-12,y-106,20,105,.39,.27*a);
      }
      g.restore();
      g.save();g.globalCompositeOperation='screen';
      for(let i=0;i<4;i++){
        const f=i*1.8+t*.34;
        light(g,green,980+98*i+41*sin(f),708+23*i+4*sin(f),143,40,.16,.033+.025*cos(f));
      }
      g.restore();
    }
  }
  function dusk(img){
    const amber=beam('#f9b490');
    const haze=relief(img,302,23,1036,382,.42);
    return (g,t)=>{
      g.drawImage(img,0,0);
      g.save();g.globalAlpha=.65;
      g.drawImage(haze,302+17*sin(.092*t),23+2.8*cos(.13*t));
      g.restore();
      water(g,img,t,682,true);
      g.save();g.globalCompositeOperation='screen';
      const pulse=.5+.5*sin(.27*t);
      light(g,amber,646+36*sin(t*.13),673,284,25,-.012,.065+.09*pulse);
      // Short reflections, brightest closest to the vanishing point.
      for(let i=0;i<76;i++){
        const z=(i*.61803399)%1,delta=(i*.413953%1)-.5;
        const x=747+(110+249*z)*delta+8*sin(.67*t+5*i);
        const y=684+246*z*z+z*1.3*sin(.85*t+i);
        const f=.5+.5*cos(.93*t+20*i+sin(.6*t+i));
        light(g,amber,x,y,9+26*z,.53+.85*z,.002,
          (.048+.126*pulse)*f**2*(1-.54*z));
      }
      g.restore();
    }
  }
  function satin(img){
    const glint=beam('#eec9d1'),shade=beam('#0a071c');
    // Each weft column responds to a long wave and a weaker, lagging secondary fold.
    // Extra material outside the viewport covers the moving edges. Overlap stays below half a screen pixel.
    return (g,t,b)=>{
      const period=t*.335;
      const lift=x=>{
        const u=x/W;
        return sin(PI*u)*(10*sin(7.3*u-period)+3.5*sin(15*u-.43*t+.5));
      };
      const step=3/b.s;
      const end=min(W,b.x+b.w+step);
      for(let x=max(0,b.x-step);x<end;x+=step){
        const dx=min(W-x,step+.32/b.s),dy=lift(x),stretch=.009*sin(.39*t-x*.006)*sin(PI*x/W);
        // Keep the base continuous across adjacent columns.
        g.drawImage(img,x,0,dx,H,x,dy-23+stretch*H*.5,dx,H+46-stretch*H);
      }
      g.save();g.globalCompositeOperation='screen';
      for(let j=0;j<2;j++){
        const u=.5+.5*sin(.24*t+2.88*j);
        const x=817+668*u,y=j?676-251*u-23*sin(u*PI):527-317*u-67*sin(u*PI);
        light(g,glint,x,y+lift(x),233,54,j?-.34:-.69+.46*u,.043+.026*cos(.42*t+j));
      }
      g.globalCompositeOperation='source-over';
      light(g,shade,881+208*cos(.22*t),678+42*sin(.24*t),391,117,-.56,.12);
      g.restore()
    }
  }
  const api={W,H,clamp,smooth,layer,stops,beam,light,relief,vapour};
  function makeScene(key,img){
    switch(key){
      case 'aurora':return fjord(img);
      case 'coast':return dusk(img);
      case 'silk':return satin(img);
      case 'whale':return window.whaleScene(img,api);
      case 'city':return window.cityLights(img,api);
      default:return window.seasonScene(img,key,api);
    }
  }
  function cancel(){
    if(frame)cancelAnimationFrame(frame);
    clock=frame=due=0;
  }
  function detach(){cancel();panelCanvas.remove()}
  function stop(){running=false;detach();cover=null}
  function active(){return running&&panel?.isConnected&&id&&scene&&c&&document.body.classList.contains('player-open')&&!document.hidden&&!reduce.matches&&!still}
  function paint(){
    const {s,tx,ty}=bounds;
    c.save();c.setTransform(s,0,0,s,tx,ty);
    scene(c,time,bounds);c.restore();
    if(cover){
      const amount=1-smooth(time/.32);
      if(amount>0){
        c.save();c.globalAlpha=amount;c.drawImage(cover,0,0);c.restore();
      }else cover=null;
    }
  }
  function tick(now){
    frame=0;
    if(!active()||!panelCanvas.isConnected){detach();return}
    if(heldBy)return;
    if(now>=due-.25){
      if(clock)time+=min(100,now-clock)*.001;
      clock=now;due=due&&now-due<50?due+50:now+50;
      paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function start(){
    if(!active()){detach();return}
    const width=panel.clientWidth||innerWidth,height=panel.clientHeight||innerHeight;
    const cap=1440;
    const k=min(window.devicePixelRatio||1,cap/max(width,height));
    const w=max(1,Math.round(width*k)),h=max(1,Math.round(height*k));
    if(panelCanvas.width!==w||panelCanvas.height!==h){
      panelCanvas.width=w;panelCanvas.height=h;
      if(cover&&(cover.width/cover.height-w/h)**2>.0001)cover=null;
    }
    const s=max(w/W,h/H);
    const tx=(w-W*s)*clamp(anchor.x/100),ty=(h-H*s)*clamp(anchor.y/100);
    if(cover&&(cover.width!==w||cover.height!==h)){
      const old=cover;cover=layer(w,h,g=>g.drawImage(old,0,0,w,h));
    }
    bounds={s,tx,ty,x:-tx/s,y:-ty/s,w:w/s,h:h/s};
    if(panelCanvas.parentNode!==panel)panel.prepend(panelCanvas);
    panelCanvas.dataset.scene=id;paint();
    if(!heldBy&&!frame)frame=requestAnimationFrame(tick);
  }
  function sync(box,key,url,position={x:50,y:50}){
    if(!c||!ids.includes(key)||!url){
      stop();id='';source=scene=null;panelCanvas.width=panelCanvas.height=1;return;
    }
    const changed=key!==id||url!==src;
    panel=box;anchor=position;running=true;
    if(changed){
      cancel();
      if(panelCanvas.isConnected&&!heldBy&&!still&&!reduce.matches&&!document.hidden){
        cover=layer(panelCanvas.width,panelCanvas.height,g=>g.drawImage(panelCanvas,0,0));
      }else cover=null;
      scene=null;id=key;src=url;time=0;
      if(!cover)panelCanvas.remove();
      const current=source=new Image();
      current.onload=()=>{
        if(current!==source||id!==key)return;
        if(heldBy)cover=null;
        scene=makeScene(key,current);
        start();
      };
      current.onerror=()=>{if(source===current){cover=null;detach()}};
      current.src=url;
    }else if(scene)start();
  }
  function hold(box,on){
    if(on){
      heldBy=box;cancel();
      const video=document.getElementById('wallVid');
      if(video&&!video.paused){pausedVideo=video;video.pause()}
    }else if(heldBy===box){
      heldBy=null;
      if(pausedVideo?.isConnected&&!document.hidden)pausedVideo.play().catch(()=>{});
      pausedVideo=null;start();
    }
  }
  function setStill(value){still=!!value;cover=null;start()}
  function resume(){if(reduce.matches)cover=null;start()}
  document.addEventListener('visibilitychange',resume);
  if(reduce.addEventListener)reduce.addEventListener('change',resume);else reduce.addListener(resume);
  return {sync,hold,stop,setStill};
})();

;
window.SceneMotion=(()=>{let cur=null,cb=null,ck='',pos={x:50,y:50},holds=new Set(),v=null;const remap=k=>k==='cape'?'coast':k;const isVid=()=>false;const pick=k=>['bivouac','runeblade','scarletmist','sundapple','maplechase'].includes(k)?window.FiveMotion:k==='orbit'||k==='berrysea'||k==='moonfire'||k==='sunrail'||k==='starquilt'?window.CatMotion:k==='ember'?window.EmberMotion:k==='aurora'||k==='coast'?window.DMotion:k==='silk'?window.FMotion:isVid(k)?null:window.GMotion;const reduce=matchMedia('(prefers-reduced-motion: reduce)');const paused=()=>document.hidden||reduce.matches||holds.size>0||!document.body.classList.contains('player-open');const vis=()=>{if(v)paused()?v.pause():v.play().catch(()=>{})};const clear=()=>{if(v){v.pause();v.remove();v.removeAttribute('src');v.load();v=null}};const stop=()=>{if(cur)cur.sync(cb,'','',pos);cur=null;cb=null;ck='';clear()};const sync=(b,k,u,p)=>{pos=p||pos;if(!k)return stop();const t=pick(k);if(k!==ck||b!==cb){if(cur&&(cur!==t||b!==cb))cur.sync(cb,'','',pos);clear();cb=b;ck=k;cur=t;if(isVid(k)){v=document.createElement('video');v.id='scene-motion';v.muted=true;v.loop=true;v.playsInline=true;v.poster=u;v.src='walls/'+k+'.mp4';v.style.objectFit='cover';b.prepend(v)}}if(t)t.sync(b,t===window.GMotion?remap(k):k,u,pos);else{if(v.parentNode!==b)b.prepend(v);v.style.objectPosition=(pos.x??50)+'% '+(pos.y??50)+'%';vis()}};const hold=(o,on)=>{on?holds.add(o):holds.delete(o);for(const engine of [window.DMotion,window.FMotion,window.GMotion,window.EmberMotion,window.CatMotion,window.FiveMotion])engine.hold(o,on);vis()};document.addEventListener('visibilitychange',vis);reduce.addListener(vis);return{sync,hold,stop}})();