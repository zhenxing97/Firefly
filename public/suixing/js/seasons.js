/* Coordinates refer to the original 834 x 469 design tiles. */
window.seasonScene=(()=>{
 const {sin,cos,PI}=Math,W=834,H=469;
 const seed=i=>{const v=sin(i*153.71+4)*27431;return v-Math.floor(v)};
 let source,base,clouds;
 function layer(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
 function prepare(img,id){
  source=img;base=img;const sx=img.naturalWidth/W,sy=img.naturalHeight/H;clouds=[];
  if(id==='snow'){
   // Keep only cloud banks in a soft mask, leaving ridgelines fixed.
   for(const [x,y,w,h] of [[0,298,311,147],[227,301,206,78],[466,258,247,110],[660,208,174,76],[605,322,229,72],[331,399,184,55],[392,58,118,42]]){
    const a=layer(Math.ceil(w*sx),Math.ceil(h*sy));a.scale(a.canvas.width/w,a.canvas.height/h);a.drawImage(img,x*sx,y*sy,w*sx,h*sy,0,0,w,h);
    a.globalCompositeOperation='destination-in';
    a.scale(w/2,h/2);const g=a.createRadialGradient(1,1,0,1,1,1);
    g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');a.fillStyle=g;a.fillRect(0,0,2,2);
    clouds.push({x,y,w,h,c:a.canvas});
   }
   return;
  }
 }
function airDrift(t,depth,phase){
  const w=Math.PI*2,d=depth*0.35;
  const a=w*0.13*t+phase+d;
  const b=w*0.07*t+phase*0.7+d*0.5+1.3;
  const gust=0.6*Math.sin(a)+0.4*Math.sin(b);
  const sway=12*(0.68*Math.sin(a-0.9)+0.32*Math.sin(b-0.45));
  const scale=1.1+0.22*(0.7*depth+0.3*(0.5+0.5*gust));
  return {gust,sway,scale};
}
 function fall(c,t,gold){
  for(let i=0;i<(gold?16:28);i++){
   const a=seed(i),b=seed(i+43),d=seed(i+113),period=20-8*b+1.5*d;
   const f=(t/period+d)%1,start=gold?67+135*b:15+88*b;
   const y=start+(355+60*a-start)*f;
   const wind=airDrift(t,b,.6*a);
   const x=340+460*a+wind.sway-(gold?132:196)*f+24*sin(11*f+13*d)+9*sin(17*f+a);
   const size=(gold?7:4)*(0.55+b)*wind.scale;
   c.save();c.translate(x,y);c.rotate(.25*wind.gust+.81*sin(f*17+7*b)+f*4+a*7);
   c.scale(size,size*(.26+.74*Math.abs(cos(f*13+d*8))));
   c.globalAlpha=Math.min(1,f*12,(1-f)*11)*(.55+.42*a);
   c.fillStyle=gold?(b>.45?'#ffcf28':'#ffae13'):(b>.4?'#ffb7bf':'#ffe1da');
   c.beginPath();
   if(gold){
    c.moveTo(0,.75);c.quadraticCurveTo(-.85,.18,-1.15,-.68);
    c.quadraticCurveTo(-.56,-1.12,-.08,-.95);c.lineTo(0,-.58);c.lineTo(.14,-1);
    c.quadraticCurveTo(.68,-1.1,1.13,-.64);c.quadraticCurveTo(.92,.04,0,.75);
    c.fill();c.beginPath();c.moveTo(0,.7);c.lineTo(.13,1.73);c.strokeStyle='#efb335';c.lineWidth=.105;c.stroke();
   }else{
    c.moveTo(-1.4,0);c.bezierCurveTo(-.4,-.88,1,-.78,1.23,-.19);c.lineTo(.91,0);
    c.bezierCurveTo(1.45,.06,.52,1.27,-1.4,0);c.fill();
   }
   c.restore();
  }
 }
 return (c,img,t,id)=>{
  if(source!==img)prepare(img,id);
  const sx=img.naturalWidth/W,sy=img.naturalHeight/H;
  c.save();c.scale(sx,sy);c.drawImage(base,0,0,W,H);
  if(id==='snow'){
   clouds.forEach(({x,y,w,h,c:tile},i)=>{
    c.globalAlpha=.78;c.drawImage(tile,x+(18+8*y/H)*sin(.096*t+i*.57),y+3*sin(.14*t+i),w,h);
   });
   c.restore();return;
  }
  const gold=id==='gold';
  if(gold){
   // Cantilevered canopy, taper to zero at the trunk.
   for(let x=205;x<790;x+=3){
    const u=(790-x)/585;
    const shift=u*(4.1*sin(.87*t+u*2)+1.45*sin(t*1.56+u*5));
    c.drawImage(base,x*sx,0,3.65*sx,301*sy,x,Math.min(shift,0),3.65,301+Math.max(0,shift)*1.6);
   }
   c.save();c.globalCompositeOperation='screen';c.translate(777,47);
   for(let i=0;i<10;i++){
    c.save();c.rotate(.38+.079*i+.034*sin(.45*t+i));c.scale(14+9*sin(i*8),390);
    const g=c.createRadialGradient(0,.42,0,0,.42,.57);
    g.addColorStop(0,'#ffdf87');g.addColorStop(1,'#ffc54b00');
    c.globalAlpha=.09+.065*sin(t*.73+i*4);c.fillStyle=g;c.fillRect(-1,0,2,1);c.restore();
   }
   c.restore();
  }
  const top=gold?349:339;
  for(let y=top;y<H;y+=2){
   const z=(y-top)/(H-top);
   const flow=gold?4.4*sin(.79*t+y*.059):1.85*sin(1.34*t+y*.45);
   const dy=gold?1.03*sin(t+y*.051):.82*cos(t*1.65+y*.37);
   c.drawImage(base,0,y*sy,W*sx,2.55*sy,flow*z,y+dy*z,W,2.55);
  }
  if(!gold){
   c.save();c.globalCompositeOperation='screen';c.fillStyle='#ffebce';
   for(let i=0;i<164;i++){
    const a=seed(i),x=730+(seed(i+300)-.54)*(106+171*a),y=341+a*126;
    c.globalAlpha=.84*Math.pow(.5+.5*sin(t*(1.6+seed(i+60)*2)+i*33),5);
    c.beginPath();c.ellipse(x+3*sin(t+i),y+.85*sin(t*1.4+i),1+a*6,.45+.72*a,0,0,PI*2);c.fill();
   }
   c.restore();
  }
  fall(c,t,gold);c.restore();
 };
})();
