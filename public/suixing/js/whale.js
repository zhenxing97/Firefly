window.whaleScene=(img,{W,layer,stops,relief,beam,light})=>{
  const {sin,cos,PI}=Math;
  const shaft=layer(96,400,(g,w,h)=>{
    for(let y=0;y<h;y++){
      const u=y/h,half=9+u*38;
      const edge=g.createLinearGradient(48-half,0,48+half,0);
      g.fillStyle=stops(edge,['#9deeff00','#a1e6f439','#e6fdffce','#a1e6f439','#9deeff00']);
      g.globalAlpha=sin(PI*u)**.76*(1-.84*u);
      g.fillRect(0,y,w,1);
    }
  });
  const patch=relief(img,460,0,1212,408,.48);
  const blue=beam('#75b4d6'),ink=beam('#01121e');
  return (g,t)=>{
    g.drawImage(img,0,0);g.save();
    for(let y=0;y<418;y+=4){
      const u=y/418,fade=(1-u*u)**2;
      const dx=fade*(6.4*sin(t*.53-y*.021)+2.5*sin(.84*t+.047*y));
      const dy=fade*(1.64*sin(t*.73+y*.018)-1.2*cos(.37*t-y*.039));
      g.drawImage(img,0,Math.max(0,y+dy),W,4.32,dx-12*fade,y,W+24*fade,4.32);
    }
    g.globalCompositeOperation='screen';
    g.globalAlpha=.064+.055*sin(t*.64);g.drawImage(patch,460,0);g.globalAlpha=1;
    for(let i=0;i<10;i++){
      const phase=i*2.39996,rx=40+23*(1+cos(phase));
      const lean=-1.1+i*.083+.041*sin(t*.38+phase*.16);
      g.save();g.translate(1137+18*i+18*sin(.38*t+phase),83+29*sin(phase));
      g.transform(1,0,lean,1,0,0);
      g.globalAlpha=.057+.033*sin(.53*t+phase)+.021*cos(.38*t+phase*.45);
      g.drawImage(shaft,-rx,0,2*rx,700+124*sin(phase));g.restore()
    }
    light(g,blue,979+83*sin(.31*t),381,444,159,-.96,.046+.03*cos(.49*t));
    g.globalCompositeOperation='source-over';
    light(g,ink,650+108*sin(.33*t),564,612,134,-.99,.13+.046*sin(.38*t));
    g.restore()
  }
};
