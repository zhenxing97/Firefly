// Animate in the coordinates of the source picture, before viewport cropping.
window.SceneMotion=(()=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  canvas.id='scene-motion';canvas.setAttribute('aria-hidden','true');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let id='',image,frame=0,last=0,pos,panel,elapsed=0;
  let owner=null, pausedVideo=null;
  function hold(box,on){
    if(on){
      owner=box;
      cancelAnimationFrame(frame);frame=last=0;
      const video=document.getElementById('wallVid');
      if(video&&!video.paused){pausedVideo=video;video.pause()}
    }else if(owner===box){
      owner=null;
      if(pausedVideo?.isConnected&&!document.hidden)pausedVideo.play().catch(()=>{});
      pausedVideo=null;
      start();
    }
  }
  function stop(){cancelAnimationFrame(frame);frame=0;last=0;canvas.remove()}
  function sync(player,scene,url,anchor){
    panel=player;pos=anchor;
    if(!scene||!ctx){id='';image=null;stop();return}
    if(id!==scene){
      stop();elapsed=0;id=scene;image=new Image();image.onload=start;image.src=url;
    }
    start();
  }
  function sceneHD(){return ['gold','sakura','snow','city'].includes(id)}
  function start(){
    if(owner||!id||!image||!image.naturalWidth||reduced.matches||document.hidden||!document.body.classList.contains('player-open'))return;
    if(canvas.parentNode!==panel)panel.prepend(canvas);
    const k=Math.min(devicePixelRatio||1,(sceneHD()?1920:1600)/Math.max(innerWidth,innerHeight));
    const w=Math.round(innerWidth*k),h=Math.round(innerHeight*k);
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;last=0}
    if(!frame)frame=requestAnimationFrame(draw);
  }
  const sin=Math.sin,cos=Math.cos;
  function draw(now){
    if(!canvas.isConnected||document.hidden||reduced.matches){stop();return}
    frame=requestAnimationFrame(draw);
    if(now-last<40)return;
    if(last)elapsed+=Math.min(100,now-last)*.001;
    last=now;
    const t=elapsed,w=canvas.width,h=canvas.height,W=image.width,H=image.height;
    const s=Math.max(w/W,h/H),ox=(w-W*s)*pos.x/100,oy=(h-H*s)*pos.y/100;
    ctx.setTransform(s,0,0,s,ox,oy);ctx.drawImage(image,0,0);

    if(id==='city'){window.cityLights(ctx,image,t);canvas.dataset.scene=id;return}
    if(['whale','gold','snow','sakura'].includes(id)){
      if(id==='whale')window.whaleScene(ctx,image,t);
      else window.seasonScene(ctx,image,t,id);
      canvas.dataset.scene=id;return;
    }
    if (id === 'silk') {
      // A long swell and a much shorter trailing fold. Pin both ends of the fabric.
      const stride=2/s;
      for(let i=Math.max(0,-ox/s);i<W&&i*s+ox<w;i+=stride){
        const x=i/W;
        const dy=H*sin(Math.PI*x)*(.015*sin(7*x-.43*t)+.0055*sin(15*x-.61*t+.8));
        ctx.drawImage(image,i,0,stride,H,i,dy-H*.022,stride+.35/s,H*1.044);
      }
    }else{
      const sea=id==='coast';
      if(sea)for(let y=0;y<H*.39;y+=4){
        const d=.019*W*(1+sin(.183*t+2*y/H))*Math.pow(1-y/(H*.39),.8);
        ctx.drawImage(image,0,y,W,4,-d,y,W+d,4+.6/s);
      }
      const horizon=sea ? .54 : .69,end=sea ? .84 : 1;
      for(let y=Math.ceil(H*horizon);y<H*end;y+=3){
        const z=(y/H-horizon)/(end-horizon),p=88*Math.sqrt(z+.03)-t*1.45;
        const dx=W*(.0012+.0066*z)*(sin(p)+.5*sin(p*1.53+t*.4));
        const dy=H*(.00075+.0025*z)*cos(p*.8+t*.26);
        const right=sea?W*(.772-.50*z):W;
        ctx.globalAlpha=Math.min(1,z*20,(1-z)*6);
        ctx.drawImage(image,0,y+dy,right,3,Math.min(0,dx),y,right+Math.abs(dx),3+.6/s);
      }
      ctx.globalAlpha=1;
    }
    ctx.setTransform(s*W/1100,0,0,s*H/619,ox,oy);
    if(id==='aurora')curtain(t);
    if(id==='coast')vehicle((t/15+.58)%1);
    // Specks in screen space stay visible even with a narrow crop.
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle=id==='coast'?'#ffe3bf':id==='silk'?'#ffe0ff':'#d4fff8';
    for(let i=0;i<88;i++){
      const x=((i*.618034+.009*sin(t*.17+i)+1)%1)*w;
      const y=(i*.414214+1-(t*(.003+.002*(i%3)))%1)%1;
      if(id==='aurora'&&y>.23)continue;
      ctx.globalAlpha=(.28+.18*cos(i*83+t*.77))*Math.min(1,y*14,(1-y)*14,id==='aurora'?(.23-y)*20:1);
      ctx.beginPath();ctx.arc(x,h*y,(.65+i%4*.29)*Math.max(.7,w/1360),0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    canvas.dataset.scene=id;
  }
  function curtain(t){
    // Only add light above the silhouette. No displacement of the source or stars.
    ctx.save();ctx.globalCompositeOperation='screen';
    const ramp=ctx.createLinearGradient(0,-135,0,12);
    ramp.addColorStop(0,'#14a7ae00');ramp.addColorStop(.74,'#2dedac66');
    ramp.addColorStop(.9,'#70ffbfbb');ramp.addColorStop(1,'#16bfb000');
    ctx.fillStyle=ramp;
    for(let x=475;x<1104;x+=2){
      const u=(x-475)/625,p=11*u-t*.22+.3*sin(.19*t);
      const y=258-189*u+25*sin(5*u)+17*sin(p)+7*sin(2.7*p+.12*t);
      ctx.globalAlpha=Math.min(1,u*3)*(.245+.11*sin(p-1)+.065*sin(8*p+.3*t)+.02*sin(x));
      ctx.save();ctx.transform(1,0,-.24+.14*sin(p),1+.22*cos(p),x,y);ctx.fillRect(0,-135,2.16,147);ctx.restore();
    }
    ctx.restore();
  }
  // Road centreline in the original 1100 x 619 reference. Width follows perspective.
  const route=[[919,398,3],[882,403,5],[901,413,7],[952,429,11],[973,450,16],[925,477,23],[835,512,32],[720,565,45],[562,653,70]];
  function carAt(f){
    const v=f*(route.length-1),i=Math.floor(v),u=v-i;
    const a=route[Math.max(i-1,0)],b=route[i],c=route[i+1],d=route[Math.min(i+2,route.length-1)];
    return b.map((n,k)=>n+.5*u*(c[k]-a[k]+u*(2*a[k]-5*n+4*c[k]-d[k]+u*(3*(n-c[k])+d[k]-a[k]))));
  }
  function vehicle(f){
    const [x,y,w]=carAt(f),[nx,ny]=carAt(Math.min(.99999,f+.035)),dir=Math.tanh((nx-x)/w);
    ctx.save();ctx.translate(x,y);ctx.scale(w,w);ctx.globalAlpha=Math.min(1,f*16);
    ctx.fillStyle='#09090e';ctx.beginPath();ctx.ellipse(0,0,.52,.09,0,0,7);ctx.fill();
    ctx.fillStyle='#40343c';ctx.beginPath();ctx.moveTo(-.5,-.07);ctx.lineTo(-.47,-.27);
    ctx.lineTo(-.27-.12*dir,-.47);ctx.lineTo(.26-.12*dir,-.47);ctx.lineTo(.47,-.27);
    ctx.lineTo(.5,-.07);ctx.closePath();ctx.fill();
    ctx.fillStyle='#141620';ctx.fillRect(-.23-dir*.1,-.44,.47,.14);ctx.fillRect(-.4,-.12,.8,.1);
    for(const side of [-1,1]){
      const lamp=.29*side+.09*dir;
      ctx.save();ctx.translate(lamp,-.207);
      const glow=ctx.createRadialGradient(0,0,.01,0,0,.42);
      glow.addColorStop(0,'#ffdda9aa');glow.addColorStop(1,'#ff975000');
      ctx.fillStyle=glow;ctx.fillRect(-.42,-.42,.84,.84);
      ctx.fillStyle='#ffdfb3';ctx.fillRect(-.076,-.033,.152,.055);
      ctx.transform(1,0,dir*1.72,1,0,0);
      const beam=ctx.createLinearGradient(0,0,0,1);
      beam.addColorStop(0,'#ffcf8c49');beam.addColorStop(1,'#ffbe7800');
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(-.07,0);ctx.lineTo(.07,0);ctx.lineTo(.49,1);ctx.lineTo(-.49,1);ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function resume(){if(document.hidden||reduced.matches)stop();else start()}
  document.addEventListener('visibilitychange',resume);reduced.addListener(resume);
  return {sync,stop,hold};
})();

