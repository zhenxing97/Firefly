// 绯刃流火 | 2048 × 1024. The original stays on the player as its CSS background.
// The transparent layer is laid out using the same cover transform and focus.
window.EmberMotion = (() => {
  'use strict';
  const W=2048,H=1024,TAU=2*Math.PI;
  const {sin,cos,max,min,abs,ceil,floor}=Math;
  const sat=n=>max(0,min(1,n)), smooth=n=>sat(n)**2*(3-2*sat(n));
  const query=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=1;
  canvas.id='scene-motion';
  canvas.dataset.scene='ember';
  canvas.setAttribute('aria-hidden','true');
  canvas.style.pointerEvents='none';
  let box,img,src,art,focus,view,raf=0,clock={last:null,due:null,elapsed:0};
  const holds=new Set();

  function advanceTick(state, now) {
    if (state.last === null || state.due === null) {
      return { last: now, due: now + 50, elapsed: state.elapsed };
    }
    if (now < state.due - 0.25) return state;
    const elapsed = state.elapsed + min(now - state.last, 100);
    const late = now - state.due;
    const due = late >= 50 ? now + 50 : state.due + 50;
    return { last: now, due, elapsed };
  }
  function tile(w,h,paint){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    if(paint)paint(el.getContext('2d'));
    return el;
  }
  function bloom(rgb){
    return tile(128,128,g=>{
      const grad=g.createRadialGradient(64,64,0,64,64,64);
      for(const [p,a] of [[0,1],[.14,.81],[.39,.38],[.7,.098],[1,0]])
        grad.addColorStop(p,'rgba('+rgb+','+a+')');
      g.fillStyle=grad;g.fillRect(0,0,128,128);
    });
  }

  // Hand-traced soft limits. Along the tail the motion propagates down;
  // the shorter side locks flex to the right. The jaw and eyes are excluded.
  function lock(image,x,y,w,h,vertical,edges,amplitude,phase){
    const length=vertical?h:w,span=vertical?w:h;
    const patch=tile(w,h,g=>{
      g.drawImage(image,x,y,w,h,0,0,w,h);
      g.globalCompositeOperation='destination-in';
      // Draw the mask as a separate layer so only one destination-in pass is needed.
      const mask=tile(w,h,m=>{
        let k=1;
        for(let j=0;j<length;j++){
          const pos=j+(vertical?y:x);
          while(k<edges.length-1&&edges[k][0]<pos)k++;
          const a=edges[k-1],b=edges[k],q=sat((pos-a[0])/(b[0]-a[0]));
          const at=i=>a[i]+q*(b[i]-a[i])-(vertical?x:y);
          const lo=at(1),hi=at(2);
          const fade=m.createLinearGradient(...(vertical?[lo,0,hi,0]:[0,lo,0,hi]));
          const feather=min(.4,22/(hi-lo));
          fade.addColorStop(0,'#fff0');fade.addColorStop(feather,'white');
          fade.addColorStop(1-feather,'white');fade.addColorStop(1,'#fff0');
          m.globalAlpha=smooth(j/40)*(vertical?1:smooth((length-j)/35));
          m.fillStyle=fade;
          if(vertical)m.fillRect(0,j,span,1);else m.fillRect(j,0,1,span);
        }
      });
      g.drawImage(mask,0,0);
    });
    const out=tile(w,h),g=out.getContext('2d');
    const bands=[];let edge=1;
    for(let j=0;j<length;j+=3){
      const u=j/length;
      const bend=smooth(u*1.1)*(vertical?1:1-smooth((u-.71)/.29));
      const y0=j+y;
      while(edge<edges.length-1&&edges[edge][0]<y0)edge++;
      const left=edges[edge-1],right=edges[edge];
      const stop=min(w,Math.round(left[2]+(right[2]-left[2])*sat((y0-left[0])/(right[0]-left[0]))-x));
      bands.push([j,min(3,length-j),amplitude*bend,phase-2.85*u,stop]);
    }
    return (c,t,mark)=>{
      if(!mark(x,y,w,h))return;
      g.clearRect(0,0,w,h);
      for(const [j,n,a,p,stop] of bands){
        const d=a*(.64*sin(4*t+p)+.28*sin(7*t+p*1.51)+.08*sin(11*t+p*3));
        if(vertical){
          // Pin the edge touching the sword, with the largest excursion at the free tips.
          const dx=d*1.44;
          g.drawImage(patch,0,j,stop,n,dx,j,stop-dx,n);
        }
        else g.drawImage(patch,j,0,n,h,j,d,n,h);
      }
      c.drawImage(out,x,y);
    };
  }

  function compose(image){
    const tail=lock(image,460,600,400,424,true,[
      [600,496,848],[677,476,836],[715,478,806],[759,514,776],
      [815,530,756],[860,526,748],[923,505,727],[990,480,686],[1024,467,666]
    ],12.8,1.5);
    const wisps=lock(image,764,474,269,255,false,[
      [764,487,692],[834,498,723],[898,507,701],[964,524,661],[1033,547,660]
    ],7.2,-.45);
    const fire=bloom('255,93,15'),honey=bloom('255,190,65'),white=bloom('255,251,210'),iris=bloom('255,166,253');
    let seed=118217;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    // Flicks born along the painted orange cuts, not over the character's face.
    const sparks=[];
    for(const [ox,oy,count,spread] of [[1420,891,13,167],[932,655,7,81],[248,576,8,64],[1713,586,9,112],[648,903,6,78]]){
      for(let j=0;j<count;j++){
        const z=random(),span=(random()-.5)*spread;
        sparks.push({x:ox+span,y:oy-span*.58+45*random(),vx:56+193*z,vy:135+158*random(),
          scale:.74+z*z*2.45,turn:random()*TAU,phase:(j+random())/count,rate:3+floor(random()*5),
          hot:j%3===0});
      }
    }
    const spark=tile(100,64,g=>{
      g.drawImage(fire,4,2,95,60);g.translate(51,32);
      g.beginPath();g.moveTo(-25,1);g.lineTo(3,-2);g.lineTo(8,-.5);g.lineTo(1,2);
      g.fillStyle='#ff771c';g.fill();
      g.beginPath();g.moveTo(-8,.6);g.lineTo(4,-1);g.lineTo(6,.4);g.lineTo(1,1.1);
      g.fillStyle='#fff3ad';g.fill();
    });
    // Control points follow the metal edge, orange strokes and the pendant's bevel.
    const strokes=[
      [61,905,244,823,497,647,3,.31,1.35],
      [211,469,324,245,403,2,2,.68,1.02],
      [1027,473,1165,277,1348,0,3,.12,.98],
      [1487,889,1755,649,1982,350,3,.53,1.47],
      [1486,828,1634,644,1906,384,2,.05,.86],
      [702,982,807,831,888,683,2,.38,.65],
      [1357,446,1430,386,1505,397,4,.88,.48],
      [1380,258,1396,196,1412,134,3,.62,.43]
    ];
    const dirty=[];
    function erase(c){
      for(let j=0;j<dirty.length;j+=4)c.clearRect(dirty[j],dirty[j+1],dirty[j+2],dirty[j+3]);
      dirty.length=0;
    }
    function mark(x,y,w,h){
      if(x>view.right||y>view.bottom||x+w<view.left||y+h<view.top)return false;
      const pad=ceil(2/view.s);
      dirty.push(floor(x)-pad,floor(y)-pad,ceil(w)+2*pad+2,ceil(h)+2*pad+2);
      return true;
    }
    function spot(c,sprite,x,y,w,h,angle,alpha){
      if(alpha<.008)return;
      const co=cos(angle),si=sin(angle),dx=abs(w*co)+abs(h*si),dy=abs(h*co)+abs(w*si);
      if(!mark(x-dx,y-dy,2*dx,2*dy))return;
      c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=min(1,alpha);
      c.drawImage(sprite,-w,-h,w*2,h*2);c.restore();
    }
    return function(c,seconds){
      erase(c);
      const u=(seconds%24)/24,t=TAU*u;
      tail(c,t,mark);wisps(c,t,mark);
      spot(c,fire,671+67*sin(t*3),484+12*sin(t*4),214,109,.32,.078+.047*sin(t*5));
      spot(c,honey,1410+41*cos(t*2),885-28*sin(t*2),158,86,-.55,.13+.09*sin(t*7));
      for(const [x0,y0,cx,cy,x1,y1,rate,shift,size] of strokes){
        const p=(u*rate+shift)%1,q=1-p;
        const x=q*q*x0+2*p*q*cx+p*p*x1,y=q*q*y0+2*p*q*cy+p*p*y1;
        const angle=Math.atan2(q*(cy-y0)+p*(y1-cy),q*(cx-x0)+p*(x1-cx));
        const a=sin(Math.PI*p)**2*(.66+.14*cos(13*t+shift*9));
        spot(c,fire,x,y,157*size,47*size,angle,.45*a);
        spot(c,honey,x,y,101*size,14*size,angle,.79*a);
        spot(c,white,x,y,74*size,3*size,angle,.98*a);
        spot(c,white,x,y,8*size,7*size,angle,a);
        spot(c,white,x,y,1.25*size,29*size,angle,.72*a**3);
      }
      const pulse=(.5+.5*cos(4*t-.42))**4;
      for(const [x,y,r] of [[827,433,1],[779,349,.64]]){
        spot(c,iris,x,y,19*r,16*r,-.4,.29*pulse);
        spot(c,white,x-3*r+1.6*sin(4*t),y-4*r,3.4*r,3*r,0,.88*pulse);
      }
      for(const e of sparks){
        const p=(u*e.rate+e.phase)%1;
        const x=e.x+e.vx*p+14*sin(7*p+e.turn),y=e.y-e.vy*p+19*p*p+7*cos(8*p+e.turn);
        const facialFade=1-smooth((y<485?485-y:0)/45)*smooth((x-696)/44)*smooth((972-x)/44);
        const a=facialFade*sin(Math.PI*p)**1.45*(.77+.22*cos(e.turn+16*p));
        const s=e.scale*(.78+.28*sin(e.turn+11*p));
        const angle=-.84+.28*sin(e.turn+p*6);
        if(e.hot)spot(c,honey,x,y,9*s,5*s,angle,.5*a);
        spot(c,spark,x,y,13*s,7*s,angle,a);
      }
    };
  }
  function cancel(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;clock={last:null,due:null,elapsed:clock.elapsed};
  }
  function active(){
    return ctx&&box?.isConnected&&document.body.classList.contains('player-open')&&
      !document.hidden&&!query.matches;
  }
  function paint(){
    ctx.setTransform(view.s,0,0,view.s,view.tx,view.ty);
    art(ctx,clock.elapsed/1000);
  }
  function step(now){
    raf=0;
    // A WebView can update matches before dispatching the media change event.
    if(query.matches){cancel();canvas.remove();return}
    if(!active()||holds.size||!canvas.isConnected){cancel();return}
    const next=advanceTick(clock,now);
    if(next!==clock){clock=next;paint()}
    raf=requestAnimationFrame(step);
  }
  function refresh(){
    cancel();canvas.remove();
    if(!active()||!img?.naturalWidth)return;
    const w=box.clientWidth,h=box.clientHeight;
    if(!w||!h)return;
    // Fit the original 2:1 aspect exactly, including in the narrow player.
    const k=min(window.devicePixelRatio||1,1440/max(w,h));
    canvas.width=max(1,Math.round(w*k));canvas.height=max(1,Math.round(h*k));
    const s=max(canvas.width/W,canvas.height/H);
    const tx=(canvas.width-W*s)*sat((focus.x??50)/100),ty=(canvas.height-H*s)*sat((focus.y??50)/100);
    view={s,tx,ty,left:-tx/s,top:-ty/s,right:(canvas.width-tx)/s,bottom:(canvas.height-ty)/s};
    if(!art)art=compose(img);
    paint();box.prepend(canvas);
    if(!holds.size)raf=requestAnimationFrame(step);
  }
  function stop(){
    cancel();canvas.remove();
    if(img)img.onload=img.onerror=null;
    img=src=box=art=view=null;canvas.width=canvas.height=1;clock.elapsed=0;
  }
  function sync(panel,key,url,pos){
    if(!ctx||key!=='ember'||!url||!panel){stop();return}
    if(src!==url){
      stop();box=panel;src=url;focus=pos||{};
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

