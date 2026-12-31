// Static silhouettes stay fixed. All layers are drawn in source-image coordinates.
window.seasonScene=(img,key,{W,H,light,beam,relief,vapour,layer})=>{
  const {PI,sin,cos}=Math;
  const softShadow=beam('#0c0b17');
  function desert(){
    const silk=vapour([236,202,158],54),warm=beam('#ffdead');
    const ridges=[[826,633,-.265,192],[1036,566,-.32,173],[998,316,-.34,124],
      [1177,261,-.21,182],[1370,215,-.26,124],[1430,141,-.2,143]];
    return (g,t)=>{
      g.drawImage(img,0,0);
      g.save();g.globalCompositeOperation='screen';
      for(let i=0;i<ridges.length;i++){
        const [x,y,angle,w]=ridges[i],phase=i*2.38;
        const wind=.54+.31*sin(t*.61+phase)+.15*cos(.87*t+phase);
        g.save();g.translate(x,y);g.rotate(angle);
        light(g,warm,18*sin(.44*t+phase),0,w,17,0,.025+.077*wind);
        for(let j=0;j<3;j++){
          const f=(t/(7.4+1.3*i)+phase+j/3)%1;
          const h=(15+36*f)*(1+wind*.56),width=w*(1+f*.5);
          g.globalAlpha=(.12+.146*wind)*sin(PI*f)**2;
          g.drawImage(silk,-width*.57+f*87,-h*(.64+.85*f),width,h);
        }
        g.restore();
      }
      const x=809+286*sin(t*.174);
      light(g,warm,x,637-(x-812)*.281,266,51,-.265,.07+.04*cos(.36*t));
      g.restore();
    };
  }
  function dawn(){
    // Soft masks cover the cloud decks at different depths. Leave the horizon pinned.
    const blush=beam('#f3b3aa'),sun=beam('#ffe0c9'),mist=vapour([221,188,196],813);
    const bank=layer(W,485,g=>{
      g.drawImage(img,0,456,W,485,0,0,W,485);
      const fade=g.createLinearGradient(0,0,0,485);
      fade.addColorStop(0,'#fff0');fade.addColorStop(.11,'#fff');fade.addColorStop(1,'#fff');
      g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,W,485);
    });
    const near=layer(W,330,g=>{
      g.drawImage(img,0,611,W,330,0,0,W,330);
      const stops=[[0,835],[435,805],[712,744],[822,675],[975,696],[1120,678],[1270,709],[1410,666],[1580,639],[1672,652]];
      g.globalCompositeOperation='destination-in';
      const mask=layer(W,330,m=>{
        for(let i=1;i<stops.length;i++){
          const [u,v]=stops[i-1],[x,y]=stops[i];
          for(let j=u;j<x;j++){
            const edge=v-611+(y-v)*(j-u)/(x-u),f=m.createLinearGradient(0,edge-24,0,edge+29);
            f.addColorStop(0,'#fff0');f.addColorStop(.52,'#ffffffa6');f.addColorStop(1,'#fff');
            m.fillStyle=f;m.fillRect(j,0,1,330);
          }
        }
      });
      g.drawImage(mask,0,0);
    });
    const crest=relief(img,857,460,800,258,.29);
    return (g,t)=>{
      g.drawImage(img,0,0);
      g.drawImage(bank,-16+12*sin(.105*t),455+1.4*cos(.16*t),W+30,490);
      const dx=24*sin(.12*t+.16)+4*sin(.205*t+.4);
      g.drawImage(near,dx-37,605+3.5*sin(.17*t),W+76,346);
      g.save();g.globalCompositeOperation='screen';
      const f=.5+.5*cos(.23*t);
      light(g,blush,1230+125*sin(.134*t),437,578,91,0,.055+.082*f);
      light(g,sun,1486+45*sin(.24*t),443,255,21,-.025,.073*f);
      g.globalAlpha=.046+.08*f;g.drawImage(crest,855+7*sin(.105*t),459);
      for(let j=0;j<4;j++){
        const z=(t/27+j*.25)%1;
        g.globalAlpha=.154*sin(PI*z)**2;
        g.drawImage(mist,323+881*z,554+47*cos(PI*z),675,165);
      }
      g.globalAlpha=1;g.globalCompositeOperation='source-over';
      light(g,softShadow,759+170*sin(.163*t),855,684,104,-.23,.084+.052*sin(.22*t));
      g.restore()
    }
  }
  function peaks(){
    const veil=vapour([184,204,225],327);
    const lit=relief(img,849,184,490,309,.26);
    const banks=[[507,643,481,97,-.29],[859,635,597,128,-.17],
      [1292,557,556,110,-.17],[1528,484,484,129,-.35],
      [752,805,685,139,-.24],[1239,722,612,145,-.23],[1395,844,642,162,-.28]];
    return (g,t)=>{
      g.drawImage(img,0,0);g.save();g.globalCompositeOperation='screen';
      for(let i=0;i<banks.length;i++){
        const [x,y,w,h,a]=banks[i];
        g.save();g.translate(x,y);g.rotate(a);
        for(let j=0;j<2;j++){
          const f=(t/(18+2*(i%4))+i*.64+j*.5)%1;
          g.globalAlpha=(i<4?.202:.165)*sin(f*PI)**2;
          g.drawImage(veil,-w*.82+w*.64*f,-h*.5+6*cos(.29*t+i),w,h);
        }
        g.restore();
      }
      g.globalAlpha=.026+.023*sin(.215*t);g.drawImage(lit,849,184);
      g.globalAlpha=1;g.globalCompositeOperation='source-over';
      light(g,softShadow,682+209*cos(.156*t),436,525,99,-.31,.081+.033*cos(.24*t));
      g.restore();
    }
  }
  return key==='gold'?desert():key==='sakura'?dawn():peaks();
};
