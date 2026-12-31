window.FiveMotion=(()=>{
  'use strict';
  const W=1672,H=941,TAU=Math.PI*2,{sin,cos,min,max}=Math;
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
  function sequence(n,seed){
    const out=new Float64Array(n);
    let s=seed>>>0;
    for(let i=0;i<n;i++){
      s=(Math.imul(1664525,s)+1013904223)>>>0;
      out[i]=s/4294967296;
    }
    return out;
  }
  // Each lock has its own upper and lower boundaries in the source art.
  // Use integer-aligned columns inside a small layer, with a wave travelling from the root.
  function locks(src,profile,amplitude,phase,reverse=false,sideways=false){
    const start=profile[0][0],end=profile[profile.length-1][0],width=end-start;
    const top=min(...profile.map(p=>p[1])),bottom=max(...profile.map(p=>p[2]));
    const height=bottom-top;
    const strip=cache(width,height,c=>{
      c.drawImage(src,start,top,width,height,0,0,width,height);
      const feather=cache(width,height,g=>{
        let n=1;
        for(let j=0;j<width;j++){
          const x=j+start;
          while(n<profile.length-1&&profile[n][0]<x)n++;
          const a=profile[n-1],b=profile[n],v=(x-a[0])/(b[0]-a[0]);
          const y=a[1]+v*(b[1]-a[1])-top,z=a[2]+v*(b[2]-a[2])-top;
          const ramp=g.createLinearGradient(0,y,0,z);
          const f=min(.38,22/(z-y));
          ramp.addColorStop(0,'#fff0');ramp.addColorStop(f,'white');
          ramp.addColorStop(1-f,'white');ramp.addColorStop(1,'#fff0');
          g.fillStyle=ramp;g.globalAlpha=ease(j/30)*ease((width-j)/30);g.fillRect(j,0,1,height);
        }
      });
      c.globalCompositeOperation='destination-in';c.drawImage(feather,0,0);
    });
    const step=width>430?5:4,cols=[];
    for(let j=0;j<width;j+=step){
      const d=reverse?j/width:1-j/width;
      cols.push([j,min(step,width-j),amplitude*ease(d*1.25),phase-2.7*d]);
    }
    const layer=cache(width,height,()=>{}),c=layer.getContext('2d');
    return t=>{
      if(!visible(start+width*.5,top+height*.5,width*.5+15,height*.5+15))return;
      c.clearRect(0,0,width,height);
      for(const [j,n,a,p] of cols){
        const y=a*(.66*sin(t*3+p)+.19*sin(t*5+p*1.61)+.07*cos(t*8+p));
        c.drawImage(strip,j,0,n,height,j,y,n,height);
      }
      ctx.globalAlpha=1;
      ctx.drawImage(layer,start+(sideways?1.35*sin(4*t+phase):0),top);
    };
  }
  function compose(src,key){
    const fire=glow('255,92,21'),gold=glow('255,180,53'),white=glow('255,250,212');
    const rand=sequence(1800,12521);
    const hair=[],fx=effects();
    return t=>{
      for(const lock of hair)lock(t);
      ctx.save();ctx.globalAlpha=1;fx(t);ctx.restore();
    };
    function effects(){
      switch(key){
        case 'bivouac':return camp();
        case 'runeblade':return magic();
        case 'scarletmist':return rain();
        case 'sundapple':return light();
        case 'maplechase':return maple();
      }
    }
    function plait(...params){hair.push(locks(src,...params))}
    function flick(t,n=0){return .5+.24*sin(23*t+n)+.13*cos(37*t+2*n)+.079*sin(49*t+n)+.035*cos(68*t);}
    function stroke(x,y,dx,dy,w,color,a){
      ctx.globalAlpha=sat(a);ctx.lineWidth=w;ctx.strokeStyle=color;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();
    }
    // Curved hot core grows from a fixed wick, shedding heat towards the tip.
    function flame(x,y,h,w,t,q,amp){
      const s=flick(t,q),a=h*(.66+.55*s),b=w*(.69+.32*cos(25*t+q));
      const bend=w*(.65*sin(18*t+q)+.44*cos(27*t-q));
      ctx.save();ctx.translate(x,y);
      const g=ctx.createLinearGradient(0,0,0,-a);
      g.addColorStop(0,'#fff8b4');g.addColorStop(.38,'#ffcb41');
      g.addColorStop(.75,'#ff6e13ba');g.addColorStop(1,'#ff511124');
      ctx.fillStyle=g;ctx.globalAlpha=amp;
      ctx.beginPath();ctx.moveTo(-b*.28,0);
      ctx.bezierCurveTo(-b*1.7,-a*.32,bend+b*.6,-a*.55,bend,-a);
      ctx.bezierCurveTo(bend+b*1.75,-a*.47,b*.55,-a*.48,b*.62,-a*.28);
      ctx.quadraticCurveTo(b*.88,0,-b*.28,0);ctx.fill();ctx.restore();
      stamp(white,x,y-a*.19,b*.68,a*.36,.75*amp);
    }
    function camp(){
      plait([[737,126,212],[805,119,263],[885,145,280],[957,148,271]],4.5,.2);
      plait([[586,463,567],[633,392,567],[685,357,510],[739,310,401],[775,302,365]],4,2.5);
      plait([[1139,110,284],[1215,111,337],[1264,139,301],[1312,180,258]],3.1,2,true);
      // Local heat distortion follows the original tongues of the fire.
      const raw=cache(164,197,c=>{
        c.drawImage(src,626,580,164,197,0,0,164,197);
        c.globalCompositeOperation='destination-in';
        c.translate(88,109);c.scale(67,106);
        const m=c.createRadialGradient(0,0,.48,0,0,1);
        m.addColorStop(0,'white');m.addColorStop(1,'#fff0');c.fillStyle=m;c.fillRect(-2,-2,4,4);
      });
      const heat=cache(164,197,()=>{}),c=heat.getContext('2d');
      const wickShade=glow('142,51,13'); const sparks=[[81,-80],[155,-96],[59,-54],[-61,14],[93,-34],[5,-56]];
      return t=>{
        if(visible(710,681,85,102)){
          c.clearRect(0,0,164,197);
          for(let i=0;i<197;i+=2){
            const dx=(1-i/197)*(6.7*sin(18*t+i*.068)+3.3*sin(32*t+i*.09));
            c.drawImage(raw,0,i,164,2,dx,i,164,2);
          }
          ctx.drawImage(heat,626,580);
        }
        ctx.globalCompositeOperation='screen';
        if(visible(697,158,203,105)){
          const a=flick(t,1);
          stamp(fire,685,188,56,57,.28+.34*a);
          stamp(gold,685,187,26,25,.5+.48*a);
          flame(686,194,24,4.7,t,3,.84);
          stamp(white,684,187,6,10,.93);
          for(let j=0;j<sparks.length;j++){
            const [dx,dy]=sparks[j],u=(t/TAU*(13+j%4)+j*.382)%1;
            const x=685+dx*u,y=187+dy*u-26*sin(Math.PI*u);
            const a=sin(Math.PI*u)**2;
            stroke(x,y,-dx*.064,(-dy+81*cos(Math.PI*u))*.064,1.28,'#ffce63',a);
            stamp(gold,x,y,7,6,.9*a);stamp(white,x,y,2.4,2.5,a);
          }
        }
        if(visible(740,742,230,176)){
          const a=flick(t);
          stamp(fire,728,769,165,166,.15+.32*a);
          stamp(gold,705,742,100,112,.12+.33*a);
          flame(717,769,108,12,t,1.9,.65);
          flame(735,823,56,13,t,3.4,.66);
          flame(698,845,39,7,t,4.9,.58);
          flame(681,784,59,15,t,4,.64);
          flame(747,795,72,11,t,2.7,.62);
          flame(639,860,44,9,t,.3,.76);
          flame(812,863,69,11,t,1,.83);
          stamp(fire,731,861,112,38,.17+.4*a);
          for(let i=0;i<18;i++){
            const u=(t/TAU*(7+i%6)+rand[i])%1;
            const x=643+rand[i+40]*153+12*sin(u*8+i)-19*u;
            const y=788-u*(95+126*rand[i+68]),a=sin(Math.PI*u)**1.7;
            stamp(fire,x,y,5,8,.76*a);stamp(white,x,y,1.55,3.3,a);
          }
        }
        if(visible(1497,700,115,110)){
          const a=flick(t,5)*.6+.2+.2*cos(9*t);
          ctx.globalCompositeOperation='source-over';
          stamp(wickShade,1499,709,50,63,.49*(1-a));
          ctx.globalCompositeOperation='screen';
          stamp(fire,1498,707,104,107,.073+.27*a);
          stamp(gold,1498,714,54,64,.10+.53*a);
          ctx.save();ctx.beginPath();ctx.moveTo(1481,718);ctx.lineTo(1493,704);ctx.lineTo(1526,731);ctx.lineTo(1516,743);ctx.lineTo(1482,741);ctx.closePath();ctx.clip();
          flame(1500+2.1*sin(23*t),742,39,6,t,9,.98);ctx.restore();
          stamp(white,1500,728,11,22,.54+.42*a);
        }
      };
    }
    function magic(){
      plait([[502,70,178],[574,64,196],[639,57,188],[729,66,203],[807,108,237],[940,132,229]],5.4,.5);
      plait([[755,55,141],[856,29,181],[977,45,140]],3.9,2.3);
      plait([[1307,133,264],[1465,138,285],[1562,176,304],[1669,184,300]],3.9,1.8,true);
      // A luminous current travels up the blade. Thin curls peel off into the air.
      const path=(u)=>[1060+514*u,915-227*u+9*sin(Math.PI*u)];
      const currents=Array.from({length:6},(_,i)=>[.11+.123*i,rand[i]*TAU,49+64*rand[i+9]]);
      return t=>{
        if(!visible(1320,731,352,210))return;
        ctx.globalCompositeOperation='screen';ctx.lineCap='round';
        const pulse=.5+.5*sin(5*t);
        for(let i=0;i<=24;i++){
          const u=i/24,[x,y]=path(u),a=(.5+.5*cos(6*t+u*10))**4*sin(Math.PI*u);
          stamp(fire,x,y,77,54,a*.22);
          stamp(gold,x,y,31,12,a*.41);
        }
        for(let i=0;i<currents.length;i++){
          const [k,phase,len]=currents[i],m=(t/TAU*(5+i%3)+i*.382)%1;
          const [x,y]=path(k+.046*cos(4*t+phase));
          const a=sin(Math.PI*m)**2,L=len*(.44+.74*m);
          const sway=19*sin(4*t+phase)+12;
          ctx.beginPath();ctx.moveTo(x,y);
          ctx.bezierCurveTo(x+36,y-37,x-46+sway,y-L*.42,x-4+sway,y-L*.7);
          ctx.quadraticCurveTo(x+16+sway,y-L*.9,x+sway+17*cos(6*t+phase),y-L);
          const g=ctx.createLinearGradient(0,y,0,y-L);
          g.addColorStop(0,'#ffe19a');g.addColorStop(.43,'#ff762a');g.addColorStop(1,'#ff263300');
          ctx.strokeStyle=g;
          for(const w of [14,5,1.35]){
            ctx.lineWidth=w;ctx.globalAlpha=a*(w===14?.11:w===5?.33:.94);ctx.stroke();
          }
        }
        for(let j=0;j<27;j++){
          const u=(rand[j+100]+t/TAU*(5+j%5))%1;
          const [x0,y0]=path(.07+.77*rand[j+155]);
          const x=x0+42*u+18*sin(6*u+j),y=y0-u*(40+67*rand[j+220]);
          const a=sin(Math.PI*u)**2;
          stamp(fire,x,y,10,11,a*.8);stamp(gold,x,y,3.6,5,a);
          stroke(x,y,1.3+j%4,-2-j%5,1.35,'#fff6b7',a*.9);
        }
        const u=.47+.36*cos(3*t),[x,y]=path(u);
        stamp(gold,x,y,48,31,.37+.36*pulse);stamp(white,x,y,7,7,.88);
        stamp(fire,1320,869,114,43,.1+.14*pulse);
      };
    }
    function rain(){
      plait([[235,610,747],[314,552,765],[444,488,758],[574,502,731],[682,535,703],[814,539,689]],4.1,.14);
      plait([[449,390,522],[578,356,512],[678,375,502],[752,334,470],[882,365,456],[975,300,409]],3.6,2);
      plait([[1406,262,468],[1531,250,502],[1620,300,486],[1671,356,476]],3.6,1.7,true);
      const shadow=glow('32,10,30'),peach=glow('255,104,50'),pink=glow('255,90,163');
      const lights=[[564,184,21,89],[316,323,111,34],[402,298,114,18],[535,383,30,66],
        [192,437,54,27],[151,380,13,47],[317,490,45,72],[193,548,40,109],[191,715,54,115],[18,426,18,43]];
      const taps=[[243,224,289],[370,182,282],[421,192,294],[464,115,256],[587,230,261],[698,265,139],[785,327,141],[1582,415,204],[1645,514,190],[195,173,238],[625,86,174]];
      const drop=cache(24,48,g=>{
        g.fillStyle='#e0d5fa80';g.beginPath();g.moveTo(12,2);g.bezierCurveTo(9,20,-6,41,12,44);g.bezierCurveTo(29,40,14,18,12,2);g.fill();
        g.lineWidth=2.8;g.strokeStyle='#ffddc8';g.beginPath();g.arc(12,35,8,0,Math.PI);g.stroke();
        g.fillStyle='#fff';g.beginPath();g.ellipse(9,30,2.2,5,0,0,TAU);g.fill();
      });
      // Recover the narrow background under each pendant drop from the adjacent
      // pixels once. The next bead grows at the tip after its predecessor falls.
      const bases=taps.map(([x,y])=>cache(18,22,g=>{
        const edge=g.createLinearGradient(0,0,18,0);
        edge.addColorStop(0,'#fff');edge.addColorStop(.25,'#fff');
        edge.addColorStop(.75,'#fff0');edge.addColorStop(1,'#fff0');
        g.drawImage(src,x-15,y-11,8,22,0,0,18,22);
        g.globalCompositeOperation='destination-in';g.fillStyle=edge;g.fillRect(0,0,18,22);
        g.globalCompositeOperation='destination-over';g.drawImage(src,x+7,y-11,8,22,0,0,18,22);
        g.globalCompositeOperation='destination-in';
        const feather=g.createRadialGradient(9,11,5,9,11,9);
        feather.addColorStop(0,'white');feather.addColorStop(1,'#fff0');
        g.fillStyle=feather;g.fillRect(0,0,18,22);
      }));
      const showers=Array.from({length:62},(_,i)=>[i<53?rand[i]*565:1606+rand[i]*69,rand[100+i],rand[210+i],1+i%3]);
      return t=>{
        const pulse=.5+.32*sin(4*t)+.12*cos(7*t)+.036*cos(14*t);
        for(let i=0;i<lights.length;i++){
          const [x,y,w,h]=lights[i];
          const v=i===4||i===7||i===8?.5+.32*sin(5*t+1)+.17*cos(8*t):pulse;
          stamp(shadow,x,y,w,h,.52*(1-v));
          stamp(i===7||i===8||i===5?pink:peach,x,y,w*1.24,h*1.2,.55*v);
          stamp(white,x,y,w*.44,h*.57,.34*v);
        }
        ctx.lineCap='round';
        for(let j=0;j<showers.length;j++){
          const [x0,p,z,n]=showers[j],u=(t/TAU*n+p)%1;
          const x=x0-18*u,y=35+824*u,dy=7+14*z;
          if(!visible(x,y,3,dy+3))continue;
          const a=(.10+z*.4)*ease(u*8)*ease((1-u)*6);
          stroke(x,y,-.65,dy,.57+z*.54,'#fce4df',a);
          stamp(white,x-.65,y+dy,1.35,2.3,a);
        }
        for(let j=0;j<taps.length;j++){
          const [x,y,d]=taps[j],u=(t/TAU*(3+j%2)+j*.618034)%1;
          const v=sat((u-.26)/.74),r=(.36+.64*ease(u/.26))*(1-ease((v-.72)/.28));
          const cy=y+d*v*(.31+.69*v),cx=x-3*v*v;
          stamp(bases[j],x,y,9,11,1);
          const next=ease((u-.42)/.58)*.36;
          if(next>.04)stamp(drop,x,y-4+3*next,4*next,7*next,.88);
          stamp(drop,cx,cy-3*(1-r),3.9*r,7*r,.96);
          stamp(white,cx,cy+4*r,3*r,3*r,.64*r);
        }
        // Reflected points stretch briefly into rings on the wet paving.
        for(let j=0;j<5;j++){
          const u=(t/TAU*(6+j%3)+.39*j)%1;
          const x=42+rand[401+j]*192,y=608+rand[421+j]*254,r=4+32*u;
          if(!visible(x,y,40,11))continue;
          ctx.beginPath();ctx.ellipse(x,y,r,.18*r,0,0,TAU);
          ctx.globalAlpha=.32*sin(Math.PI*u)**2;ctx.lineWidth=1;ctx.strokeStyle='#ffbdac';ctx.stroke();
        }
      };
    }
    function light(){
      plait([[279,400,556],[349,392,579],[450,350,545],[595,359,517],[703,420,524],[816,419,516]],4.7,.3);
      plait([[485,264,376],[638,209,389],[796,117,363],[922,126,310],[1012,143,313]],4.5,1.55);
      plait([[1362,154,317],[1487,171,334],[1564,218,348],[1621,259,340]],3.5,2.3,true);
      // Sample the photographed gaps in the shade once. The sword, petals, rim
      // and foreground flowers are excluded by the polygon and brightness test.
      const x=949,y=806,w=548,h=135;
      const mask=cache(w,h,g=>{
        g.translate(-x,-y);
        g.beginPath();g.moveTo(960,892);g.bezierCurveTo(1000,850,1171,821,1302,826);
        g.lineTo(1270,941);g.lineTo(975,941);g.closePath();
        g.moveTo(1425,819);g.lineTo(1460,818);g.lineTo(1442,866);g.lineTo(1398,888);g.closePath();g.clip();
        g.drawImage(src,0,0);
        const p=g.getImageData(0,0,w,h);
        for(let i=0;i<p.data.length;i+=4){
          const r=p.data[i],b=p.data[i+2],v=p.data[i+1];
          p.data[i+3]=p.data[i+3]*ease((r-179)/61)*ease((v-140)/65)*ease((b-92)/50);
        }
        g.putImageData(p,0,0);
      });
      const pane=cache(w,h,()=>{}),g=pane.getContext('2d');
      const shade=glow('112,55,43');
      return t=>{
        if(!visible(x+w/2,y+h/2,w/2,h/2))return;
        g.clearRect(0,0,w,h);
        for(let i=0;i<9;i++){
          const phase=3*t+i*.88,xx=36+49*i+14*sin(2*t+i*.7),yy=98-6*i+8*sin(phase);
          g.globalAlpha=.24+.20*cos(phase);
          g.drawImage(shade,xx-72,yy-52,144,104);
          g.globalAlpha=.31-.24*cos(phase);
          g.drawImage(white,xx-48,yy-42,96,84);
        }
        g.globalCompositeOperation='destination-in';g.globalAlpha=1;g.drawImage(mask,0,0);
        g.globalCompositeOperation='source-over';ctx.globalAlpha=.75;ctx.drawImage(pane,x,y);
      };
    }
    function maple(){
      // 1672 × 941 redraw. The blade and the face stay fixed, only the flyaways move.
      plait([[777,300,351],[819,268,382],[877,258,409],[954,258,445],[1016,283,463],[1090,328,425],[1137,344,405]],5.4,.2);
      plait([[1145,34,92],[1190,11,97],[1248,17,86],[1281,30,87]],3.7,1.8,true);
      plait([[1263,165,208],[1310,167,273],[1353,169,242],[1381,156,211]],2.7,2.8,true);
      const x=664,y=310,w=121,h=78;
      const sky=cache(w,h,()=>{}),sg=sky.getContext('2d'),background=sg.createImageData(w,h);
      const leaf=cache(w,h,g=>{
        g.drawImage(src,x,y,w,h,0,0,w,h);
        const buf=g.getImageData(0,0,w,h),a=buf.data;
        // Fit the local sky from the sides. Feather the boundary outside the moving silhouette.
        for(let j=0;j<h;j++)for(let k=0;k<w;k++){
          const i=(j*w+k)*4,L=j*w*4,R=L+(w-1)*4;
          const bg=background.data,alpha=sat((a[i]-a[i+1]-5)/115);
          const inside=ease(k/4)*ease((w-k)/4)*ease(j/4)*ease((h-j)/4);
          for(let n=0;n<3;n++){
            const backdrop=a[L+n]*(1-k/w)+a[R+n]*(k/w);
            bg[i+n]=backdrop;
            if(alpha>.01)a[i+n]=backdrop+(a[i+n]-backdrop)/alpha;
          }
          bg[i+3]=255*inside;
          a[i+3]=255*alpha*inside;
        }
        sg.putImageData(background,0,0);g.putImageData(buf,0,0);
      });
      return t=>{
        if(!visible(718,360,121,86))return;
        // Settle one tooth of the leaf on the pads, then lift it with the next gust.
        const p=4*t+.25,hover=(.5+.5*cos(p))**1.65;
        const capture=ease((hover-.71)/.29),air=1-capture;
        const dx=-27*hover+air*(8*sin(p)+1.6*sin(2*p+.3));
        const dy=17.8*hover+air*(-2+3.2*sin(2*p+.5))+capture*.8*cos(3*p);
        ctx.globalAlpha=1;ctx.drawImage(sky,x,y);
        ctx.save();ctx.translate(733+dx,382+dy);
        ctx.rotate(.032*cos(2*p)+.17*sin(p+.7)*air);
        ctx.transform(.97+.03*cos(2*p),0,.052*sin(2*p),1-.04*air,0,0);
        ctx.drawImage(leaf,x-733,y-382);ctx.restore();
      };
    }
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
    if(!ctx||!["bivouac","runeblade","scarletmist","sundapple","maplechase"].includes(key)||!url||!panel){stop();return}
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
