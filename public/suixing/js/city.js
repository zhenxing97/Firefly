// Light coordinates measured on the 1672 x 941 night photograph.
window.cityLights=(()=>{
 const lamps=[[978,411,40],[1003,422,28],[1120,464,19],[1157,477,14],[1188,483,10],[1658,354,43],[1542,427,30],[1479,459,21],[1436,476,14]];
 const rooms=[[774,104,32,10],[812,98,9,14],[744,166,26,10],[782,161,23,12],[830,158,8,12],[764,228,16,11],[803,221,16,12],[738,527,17,13],[793,513,18,16],[860,491,17,15],[1042,77,11,9],[1069,82,13,7],[1103,189,12,6],[1050,235,10,6],[1136,300,10,6],[1191,289,10,5],[1586,285,9,6]];
 const reflections=[[1375,634,28,261,4],[1452,638,27,235,41],[1122,569,16,155,-12],[1146,569,12,111,-5],[1198,552,17,93,-1],[878,580,24,249,-49],[985,609,23,180,-35],[1218,693,31,245,-57],[1650,625,26,171,32]];
 const {sin,cos}=Math;
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 function glow(c,x,y,w,h,color,a){
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(.32,color+'69');g.addColorStop(1,color+'00');
  c.globalAlpha=a;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
function drizzle(c,t){
  const W=1672,H=941;
  const L=[
    {n:60,v:180,l:7,w:.6,a:.055,s:.10,o:0},
    {n:40,v:320,l:12,w:1,a:.08,s:.14,o:.31},
    {n:20,v:560,l:21,w:1.5,a:.11,s:.18,o:.67}
  ];
  c.save();
  for(const g of L){
    c.strokeStyle=`rgba(175,195,220,${g.a})`;
    c.lineWidth=g.w;
    c.beginPath();
    const dx=g.s*g.l, wx=g.v*g.s, spanY=H+g.l, spanX=W+dx;
    for(let i=0;i<g.n;i++){
      const k=i+g.o*997;
      const px=((k*.61803398875)%1)*W;
      const py=((k*.7548776662)%1)*H;
      const x=(px+wx*t)%spanX-dx;
      const y=(py+g.v*t)%spanY-g.l;
      c.moveTo(x,y);
      c.lineTo(x+dx,y+g.l);
    }
    c.stroke();
  }
  c.restore();
}
 return (c,img,t)=>{
  c.save();c.globalCompositeOperation='lighter';
  drizzle(c,t);
  const phase=t%17;
  const brake=ease((phase-2.1)/.65)*ease((6-phase)/1.2)+.7*ease((phase-11)/.55)*ease((13-phase)/.96);
  for(const x of [1373,1449]){
   glow(c,x,587,66,34,'#ff0920',.035+.36*brake);
   glow(c,x,587,23,6,'#ff6365',.1+.72*brake);
  }
  lamps.forEach(([x,y,r],i)=>{
   const light=.5+.32*sin(.91*t+i*4)+.18*sin(1.64*t+i);
   glow(c,x,y,r*1.6,r*1.12,'#ff983b',.08+.35*light);
   glow(c,x,y,r*.51,r*.23,'#ffce72',.13+.48*light);
  });
  rooms.forEach(([x,y,w,h],i)=>{
   const a=ease((sin(t*(.19+i%5*.043)+i*7.9)-.18)*1.6);
   if(!a)return;
   glow(c,x+w/2,y+h/2,w*1.45,h*2,'#ffac56',a*.19);
   c.globalAlpha=.47*a;c.drawImage(img,x,y,w,h,x,y,w,h);
  });
  // Reuse the pavement's broken highlights, leaving asphalt and lane geometry fixed.
  reflections.forEach(([x,y,w,h,lean],i)=>{
   const power=i<2?.08+.86*brake:.22+.17*sin(t*.92+i);
   for(let j=0;j<48;j++){
    const u=j/48,py=y+h*u,px=x+lean*u-w;
    const ripple=.5+.26*sin(j*.78-t*2.1+i)+.24*cos(j*2.07+t*1.6);
    c.globalAlpha=power*ripple*sin(Math.PI*u)**.55;
    c.drawImage(img,px,py,2*w,h/48,px,py,2*w,h/48);
   }
  });
  c.restore();
 };
})();
