// 午后小站 / 星灯绒梦 / 绯月灵焰 / 莓夏海风. The photo is painted by CSS once, effects live on one overlay.
window.CatMotion=(()=>{
  'use strict';
  const TAU=Math.PI*2,{sin,cos,min,max}=Math;
  const sat=n=>max(0,min(1,n)), ease=n=>sat(n)**2*(3-2*sat(n));
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.id='scene-motion';canvas.setAttribute('aria-hidden','true');
  canvas.width=canvas.height=1;canvas.style.pointerEvents='none';
  const query=matchMedia('(prefers-reduced-motion: reduce)'),holds=new Set();
  let raf=0,box,img,src,focus,art,view,scene;
  const clock={last:null,due:null,elapsed:0};
  function tick(state,now){
    const TOL=.25,PERIOD=50,MAX_GAP=100;
    if(state.last==null||state.due==null){
      state.last=now;state.due=now+PERIOD;return true;
    }
    if(now<state.due-TOL)return false;
    state.elapsed+=min(now-state.last,MAX_GAP);
    state.last=now;
    state.due=now-state.due>=PERIOD?now+PERIOD:state.due+PERIOD;
    return true;
  }
  function cache(w,h,paint){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    paint(el.getContext('2d'));return el;
  }
  function glow(rgb){
    return cache(96,96,c=>{
      const g=c.createRadialGradient(48,48,0,48,48,48);
      for(const [p,a] of [[0,1],[.13,.85],[.38,.41],[.69,.105],[1,0]])
        g.addColorStop(p,'rgba('+rgb+','+a+')');
      c.fillStyle=g;c.fillRect(0,0,96,96);
    });
  }
  const dirty=[];
  function visible(x,y,w,h){
    if(x+w<view.l||x-w>view.r||y+h<view.t||y-h>view.b)return false;
    const pad=2/view.s;
    dirty.push(x-w-pad,y-h-pad,2*(w+pad),2*(h+pad));return true;
  }
  function stamp(sprite,x,y,w,h,a){
    if(a<.006||!visible(x,y,w,h))return;
    ctx.globalAlpha=min(1,a);ctx.drawImage(sprite,x-w,y-h,w*2,h*2);
  }
  // Precompute soft masks around fur. Only move the free end of a paw or tail.
  function detail(source,x,y,rx,ry,core=.56){
    const layer=cache(rx*2,ry*2,c=>{
      c.drawImage(source,x-rx,y-ry,rx*2,ry*2,0,0,rx*2,ry*2);
      c.globalCompositeOperation='destination-in';c.scale(rx,ry);
      const m=c.createRadialGradient(1,1,0,1,1,1);
      m.addColorStop(core,'#fff');m.addColorStop(.9,'#fff2');m.addColorStop(1,'#fff0');
      c.fillStyle=m;c.fillRect(0,0,2,2);
    });
    return (dx,dy,angle=0,px=x,py=y)=>{
      if(!visible(x,y,rx+24,ry+24))return;
      ctx.save();ctx.globalAlpha=1;ctx.translate(px+dx,py+dy);
      ctx.rotate(angle);ctx.drawImage(layer,x-rx-px,y-ry-py);ctx.restore();
    };
  }
  // Beach scene uses 1672 x 941 artwork.
  function berrySea(source){
    const white=glow('255,255,244'),pink=glow('255,154,144');
    const paw=detail(source,630,238,56,66,.68);
    return t=>{
      const reach=(.5+.5*cos(4*t))**3;
      paw(2.4*reach,-2.3*reach,.019*reach,595,295);
      for(let i=0;i<32;i++){
        const a=(.5+.5*sin((8+i%6)*t+i*2.4))**5;
        const x=(i<26?116+(i*67)%175:613+i%5*13)+6*sin(3*t+i);
        const y=335+(i*43)%106+3*cos(4*t+i);
        stamp(white,x,y,7+14*a,3+a*3,.74*a);
        if(i%5===0)stamp(white,x,y,3,13,.8*a);
      }
      stamp(pink,775,80,88,75,.09+.08*cos(4*t));
      stamp(white,758,45,10,10,.85*reach);
      stamp(white,653+3*reach,216-3*reach,20,17,.56*reach);
      // Wind carries petals out from the flowering vine and across the open sky.
      for(let i=0;i<6;i++){
        const u=(t/TAU*(2+i%2)+i*.618)%1;
        const x=51+i*36+55*u+28*sin(11*u+i),y=38+351*u+9*sin(17*u);
        if(!visible(x,y,18,18))continue;
        ctx.save();ctx.translate(x,y);ctx.rotate(i+u*7);
        ctx.scale(1,.24+.76*Math.abs(cos(i+9*u)));
        ctx.globalAlpha=.62*sin(Math.PI*u)**2;ctx.fillStyle=i%2?'#ea364e':'#ff8890';
        ctx.beginPath();ctx.moveTo(-10,0);ctx.bezierCurveTo(-3,-8,6,-6,10,0);
        ctx.quadraticCurveTo(0,10,-10,0);ctx.fill();ctx.restore();
      }
    };
  }
  function moonfire(source){
    const paw=detail(source,571,286,52,54,.65), red=glow('255,80,47'), gold=glow('255,237,177');
    return t=>{
      const p=(.5+.5*cos(4*t))**4;
      paw(3.3*p,-3.2*p,.016*p,529,343);
      const a=3.77+.48*sin(2*t), cx=560+109*cos(a), cy=112+109*sin(a);
      stamp(red,cx,cy,88,78,.16+.09*cos(2*t));
      stamp(gold,cx,cy,27,23,.31+.19*sin(4*t));
      stamp(gold,640,220,62,62,.10+.04*sin(2*t));
      for(let i=0;i<6;i++){
        const u=(t/TAU*3+i*.618034)%1, x=640-50*u+12*sin(6*u+i+2*t), y=220+56*u;
        stamp(gold,x,y,3,4,sin(TAU/2*u)*.6);
      }
      for(let i=0;i<18;i++){
        const left=i<9, k=left?i:i-9;
        const bx=left?12+((k*47)%138):1580+((k*43)%82);
        const n=2+(i%3), u=(t/TAU*n+i/24)%1;
        const dy=1-u, x=bx+(left?1:-1)*22*u, y=250+690*dy;
        const alpha=sin(TAU/2*u)*.8;
        stamp(red,x,y,8,5,alpha);
        stamp(gold,x,y,3,1.8,alpha*.6);
      }
    };
  }
  // Static cabin in 1536 × 1024 coordinates. A weightless bead bobs between two paws.
  function orbit(source) {
    const sun=glow('255,178,87'),ice=glow('142,201,255'),white=glow('255,248,230');
    const water=detail(source,747,451,91,85,.72);
    const fore=detail(source,595,393,97,55,.71);
    const reaching=detail(source,817,552,65,63,.69);
    const ruff=detail(source,474,684,119,64,.4);
    const towns=[[718,296],[750,250],[802,325],[839,233],[888,289],[631,310],[896,370]];
    return t=>{
      const a=.5+.5*cos(3*t+.37),r=(.5+.5*sin(3*t-.73))**3;
      ruff(.25*sin(6*t),1.42*sin(6*t));
      fore(2.9*r,-.2*r,.011*r,516,380);
      reaching(-1.5*a,-2.1*a,-.022*a,853,618);
      const x=6.5*sin(3*t)+2*sin(5*t),y=-7*cos(3*t+.4)+1.6*sin(7*t);
      water(x,y,.036*sin(3*t-.1));
      stamp(sun,830,118,169,96,.13+.37*a);
      stamp(white,830,125,136,8,.08+.46*a);
      stamp(ice,909+48*cos(2*t),131,87,5,.22+.2*a);
      for(let i=0;i<towns.length;i++){
        const p=(.5+.5*sin(t*(3+i%3)+i*3.7))**3;
        stamp(sun,...towns[i],15,10,.17+.27*p);
        stamp(white,...towns[i],3,2.5,p*.77);
      }
      const v=sin(5*t+.4),cx=747+x,cy=451+y;
      stamp(ice,cx,cy+18,45,16,.14+.11*v);
      stamp(white,cx+v*10,cy-39,15,7,.62+.3*v);
      stamp(sun,cx-3,cy+36,26,12,.13+.6*a);
      stamp(white,cx-4,cy+36,2.2,16,a*.84);
      stamp(sun,813,527,35,32,.12*(1-a));
      stamp(white,644,390,25,20,.24*r);
    };
  }
  function compose(source,key){
    if(key==='orbit')return orbit(source);
    if(key==='berrysea')return berrySea(source);
    if(key==='moonfire')return moonfire(source);
    const amber=glow('255,178,69'),cream=glow('255,241,187'),white=glow('255,255,248');
    let seed=91;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const dust=Array.from({length:24},(_,j)=>[rand(),rand(),rand()*TAU,.6+rand()*1.6,2+j%3]);
    function motes(t,night){
      for(let i=0;i<(night?13:dust.length);i++){
        const [u,v,p,r,k]=dust[i],a=k*t+p;
        const x=(night?300+u*392:u*703)+22*sin(a)+10*cos(t*5+p);
        const y=(night?40+v*205:55+v*369)+29*cos(a)+9*sin(3*t+p);
        const light=(.5+.5*cos(5*t+p))**2;
        if(night&&x>500&&y>108||!night&&x>434&&y<265)continue;
        stamp(cream,x,y,r*4,r*4,.29*light);stamp(white,x,y,r,r,.95*light);
      }
    }
    if(key==='sunrail'){
      const tail=detail(source,1469,121,139,95,.67);
      const flank=detail(source,1145,220,148,109,.37);
      const chest=detail(source,568,377,136,108,.36);
      const fog=cache(112,104,c=>{
        for(let i=0;i<19;i++){
          const a=TAU*rand(),d=rand()*23,r=17+rand()*14;
          c.globalAlpha=.17;c.drawImage(white,56+cos(a)*d-r,52+sin(a)*d*.87-r,2*r,2*r);
        }
      });
      return t=>{
        const breath=sin(t*6+.8)*1.65;
        flank(.22*breath,breath);chest(0,1.7*sin(t*5)-.4*cos(t*10));
        const flick=(.5+.5*cos(3*t-.55))**5;
        tail(0,0,.017*sin(4*t)+.027*flick*sin(9*t),1553,153);
        const sun=.5+.5*sin(2*t-.4);
        stamp(amber,349+41*sin(t*2),183,222,164,.115*sun);
        stamp(cream,410,261,87,120,.15*sun);
        stamp(cream,1016+88*sin(t*2),864,191,40,.17*sun);
        motes(t,false);
        // Steam curls from the exact chimney opening, fading before each reset.
        for(let j=0;j<9;j++){
          const q=(t/TAU*6+j/9)%1,b=q*(1.7-.7*q);
          const x=828+29*b*b+10*b*sin(8*q+t*3),y=608-103*b,r=8+33*b;
          stamp(fog,x,y,r,r*1.45,(.28+.09*sin(t*15-13*q))*ease(q*22)*(1-ease((q-.27)/.73)));
        }
        const lamp=.5+.5*cos(t*8+.3*sin(2*t)),l=.24+.51*lamp;
        stamp(amber,810,696,71,64,l*.70);
        stamp(cream,810,696,28,27,l*.93);
        stamp(white,810,696,13,12,l);
        stamp(cream,810,696,47,2.5,.42*lamp);
        stamp(amber,744-16*lamp,797+3*lamp,84,14,l*.43);
        for(let i=0;i<4;i++)stamp(cream,998+17*i,674-1.9*i,9,16,.10+.22*lamp);
        stamp(amber,97,849,69,54,.15+.10*cos(t*4));
        const shine=.6+.4*sin(t*3);
        stamp(white,1285,525,2.4,2.4,.5*shine);stamp(white,1382,551,2.4,2.4,.5*shine);
      };
    }
    const paw=detail(source,566,175,88,116,.77);
    const fur=detail(source,824,636,156,115,.41);
    const wool=detail(source,1396,522,142,94,.32);
    const lights=[[268,30],[879,37],[974,102],[1116,165],[1219,114],[1282,53],[1278,169],[1572,9],[1631,82]];
    const stars=[[90,448,11],[165,329,13],[211,243,18],[330,201,30],[262,109,20],[385,93,21],[445,129,19],[463,17,21],[550,55,37],[646,20,17],[737,14,16]];
    const glint=cache(96,96,c=>{
      c.drawImage(amber,0,0,96,96);c.drawImage(white,6,46,84,4);c.drawImage(white,46,9,4,78);
      c.drawImage(white,36,36,24,24);
    });
    return t=>{
      const reach=(.5+.5*cos(4*t-.4))**4;
      paw(1.2*cos(4*t),-5.8*reach+1.1*sin(6*t),.027*sin(4*t)*(.45+.55*reach),607,251);
      const rise=1.75*sin(t*6);
      fur(.28*rise,rise);wool(0,1.6*sin(5*t+2.3));
      for(let j=0;j<lights.length;j++){
        const [x,y]=lights[j],a=.5+.5*sin(3*t-.0062*x);
        stamp(amber,x,y,38,38,.17+.32*a);stamp(cream,x,y,13,13,.12+.48*a);
      }
      for(let j=0;j<stars.length;j++){
        const [x,y,r]=stars[j],v=j===8?reach:(.5+.5*cos(3*t-j*.8))**3;
        stamp(amber,x,y,2*r,2*r,.12+.57*v);stamp(cream,x,y,.88*r,.88*r,.11+.68*v);
      }
      motes(t,true);
      const a=.5+.5*cos(4*t-.4);
      stamp(glint,550,55,54,53,.75*reach);
      stamp(amber,555,124-8*reach,61,55,.45*reach);
      // A falling glint meets the reaching paw and reflects in the pupils.
      stamp(glint,550+14*sin(4*t-.4),59+36*a,10+12*a,12+14*a,.9*a);
      stamp(white,746,171,4,4,.48*a);stamp(white,801,215,4,4,.53*a);
      const v=.5+.5*cos(5*t+.7);
      stamp(amber,101,733,90,80,.15+.39*v);stamp(cream,101,733,22,22,.18+.64*v);
      stamp(amber,131,623,82,47,.27*v);
      stamp(amber,850,591+rise,74,58,.12+.54*v);stamp(glint,850,591+rise,34,29,.74*v);
      stamp(cream,319+42*cos(2*t),820,106,28,.24*v);
    };
  }
  function cancel(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;clock.last=clock.due=null;
  }
  function active(){
    return box?.isConnected&&document.body.classList.contains('player-open')&&!document.hidden&&!query.matches;
  }
  function paint(){
    ctx.setTransform(view.s,0,0,view.s,view.x,view.y);
    for(let i=0;i<dirty.length;i+=4)ctx.clearRect(dirty[i],dirty[i+1],dirty[i+2],dirty[i+3]);
    dirty.length=0;
    art(TAU*(clock.elapsed%24000)/24000);
  }
  function step(now){
    raf=0;
    // A WebView can update matches before dispatching the media change event.
    if(query.matches){cancel();canvas.remove();return}
    if(!active()||holds.size||!canvas.isConnected){cancel();return}
    if(tick(clock,now))paint();
    raf=requestAnimationFrame(step);
  }
  function refresh(){
    cancel();canvas.remove();dirty.length=0;
    if(!active()||!img?.naturalWidth)return;
    const w=box.clientWidth,h=box.clientHeight;
    if(!w||!h)return;
    const k=min(window.devicePixelRatio||1,1280/max(w,h));
    canvas.width=max(1,Math.round(w*k));canvas.height=max(1,Math.round(h*k));
    const W=img.naturalWidth,H=img.naturalHeight;
    const s=max(canvas.width/W,canvas.height/H);
    const x=(canvas.width-W*s)*sat((focus.x??50)/100),y=(canvas.height-H*s)*sat((focus.y??50)/100);
    view={s,x,y,l:-x/s,t:-y/s,r:(canvas.width-x)/s,b:(canvas.height-y)/s};
    if(!art)art=compose(img,scene);
    canvas.dataset.scene=scene;
    paint();box.prepend(canvas);
    if(!holds.size)raf=requestAnimationFrame(step);
  }
  function stop(){
    cancel();canvas.remove();dirty.length=0;
    if(img)img.onload=img.onerror=null;
    img=src=box=art=view=scene=null;canvas.width=canvas.height=1;clock.elapsed=0;
  }
  function sync(panel,key,url,pos){
    if(!ctx||!['starquilt','sunrail','moonfire','berrysea','orbit'].includes(key)||!url||!panel){stop();return}
    if(src!==url||scene!==key){
      stop();box=panel;src=url;scene=key;focus=pos||{};
      const incoming=img=new Image();
      incoming.onload=()=>{if(incoming===img)refresh()};
      incoming.onerror=()=>{if(incoming===img)stop()};
      incoming.src=url;
    }else{box=panel;focus=pos||{};refresh()}
  }
  function hold(owner,on){
    if(on){holds.add(owner);cancel()}
    else if(holds.delete(owner)&&!holds.size&&box)refresh();
  }
  document.addEventListener('visibilitychange',refresh);
  if(query.addEventListener)query.addEventListener('change',refresh);else query.addListener(refresh);
  return {sync,hold,stop};
})();

