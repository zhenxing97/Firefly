// 夜蓝棱影 · 长虹玻璃. 76 flutes at 22 px pitch.
// The compact light probe contains samples of diffuse illumination only.
// Specular response and internal caustics are evaluated in lens coordinates.
window.cityLights=(img,{W,H,layer})=>{
  const {sin,cos,asin,tan,sqrt,min,max,exp,PI,abs}=Math;
  const probe=Uint8Array.from(atob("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"),v=>v.charCodeAt(0));
  const count=76,pitch=W/count,rows=80;
  const film=Float32Array.from({length:1201},(_,i)=>i<754?i/4:188.5+70.5*(1-exp(-(i/4-188.5)/70.5)));
  const roll=value=>value<188?value:film[min(1200,(value*4)|0)];
  const plate=layer(W,rows,()=>{}),c=plate.getContext('2d');
  const buf=c.createImageData(W,rows),out=buf.data;
  const gauss=x=>exp(-x*x);
  const gaussian=Float32Array.from({length:4097},(_,i)=>gauss(i/1024));
  const G=z=>gaussian[min(4096,abs(z*1024)|0)];
  const lens=[];
  for(let j=0;j<pitch;j++){
    const n=(j+.5)*2/pitch-1, gap=(1-abs(n))*pitch/2;
    const i=asin(.945*n), r=asin(sin(i)/1.51), bend=tan(i-r);
    const F=.041+.959*(1-cos(i))**5;
    const seam=gauss(gap/2.65),wall=gauss(gap/6.6);
    const edge=gauss((gap-4.42)/1.08),line=gauss((gap-6.15)/.89);
    const crown=1-sqrt(1-.996*n*n);
    const T=(1-F)*(.99-.18*seam-.06*wall);
    lens.push({n,gap,F,bend,seam,wall,edge,line,crown,T});
  }
  const grain=new Float32Array(W*rows);
  let seed=5925;
  for(let i=0;i<grain.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    grain[i]=(seed/4294967296-.5)*1.22;
  }
  const band=new Float32Array(rows*3);
  return (g,t)=>{
    const a=2*PI*((t%24)/24);
    // An area source and its deeper return travel at different phases.
    const focus=.715+.101*sin(a)+.018*sin(2*a);
    for(let cell=0;cell<=count;cell++){
      const u=cell/count, centre=cell*pitch;
      const phase=6.22*u-a, wave=sin(phase);
      const pool=gauss((u-focus)/.229), outer=gauss((u-.67-.072*sin(a+1))/.35);
      const side=.47+.53*min(1,u*1.63), tilt=sin(8.1*u-2*a+.41);
      const drift=42*(wave-sin(6.22*u))+19*(tilt-sin(8.1*u+.41));
      const h0=535+162*(.72-u)+drift;
      const glint=.6+.4*cos(12*u-2*a+1.5);
      const e=.91+.054*cos(10*u-a-.43)+.04*pool;
      // Integrate radiance across the finite aperture of one flute.
      const q=max(0,min(19.999,20*u-1.65*sin(a)-.27*sin(2*a)));
      const l=q|0,s=q-l;
      for(let y=0;y<rows;y++){
        const v=(y+.5)/rows;
        const p=max(0,min(30.999,(v-drift/H*.70)*32-.5));
        const row=p|0,f=p-row;
        for(let ch=0;ch<3;ch++){
          let value=0;
          for(let m=-1;m<=1;m++){
            const idx=3*(min(30,max(0,row+m))*21+l)+ch;
            const low=probe[idx]*(1-s)+probe[idx+3]*s;
            const high=probe[idx+63]*(1-s)+probe[idx+66]*s;
            value+=(low+(high-low)*f)*(m===0?.5:.25);
          }
          band[y*3+ch]=value*e;
        }
      }
      const caustic1=h0+98+73*sin(11.63*u+.8-a)+22*cos(u*17+.21);
      const caustic2=h0-157+97*cos(13.26*u+2*a)+33*sin(u*21);
      const caustic3=759+52*cos(10.3*u-a)+33*sin(14*u);
      const flicker=sin(u*18+2*a+.3);
      const key1=494+48*sin(a),key2=819+91*sin(a+.05),key3=1491+62*sin(a+.03);
      for(let j=0;j<pitch;j++){
        const x=centre+j-pitch/2;
        if(x<0||x>=W)continue;
        const {n,gap,F,bend,seam,wall,edge,line,crown,T}=lens[j];
        const right=n>0?1:0;
        const spill=.83+.17*cos(2.4*n+.8*tilt);
        const glow=.779+.146*n+.13*wall+.08*cos(n*3+phase);
        const bevel=(.47+.48*right)*edge+(.13+.11*(1-right))*line;
        const core=gauss((gap-4.38)/1.26)*right;
        const inside=gauss((gap-8.7)/2.76);
        const angle=54*wave+30*tilt+18*flicker;
        const arcY=caustic1-17*crown+angle*n*.12;
        const arcZ=caustic2-18*crown-8*tilt*n;
        const arcR=caustic3-15*crown+6*wave*n;
        const intens=.21+.84*gauss((n-.59*wave-.23*flicker)/.74);
        const reef=(.8+.32*flicker)*(.12+.88*outer)*intens;
        const lightY=h0-64*bend+16*wave*n;
        const glintA=gauss((x-key1)/46), glintB=gauss((x-key2)/53),glintC=gauss((x-key3)/46);
        const yA=429+119*sin(a),yB=534+92*sin(a+.31),yC=288+100*cos(2*a+.37);
        const gloss=(bevel*32+core*182+gauss(gap/7.2)*41+gauss(gap/19)*12)*(.45+.55*right);
        const ribbon=gauss((gap-4.88)/1.04);
        const returnX=gauss((n-.44*wave)/.51);
        const accent=gauss((n-.48*tilt)/.48);
        const trail=1/(17+28*crown);
        const shade=.34*outer*returnX;
        const nearReturn=(.15+.85*glint)*(.54+.46*flicker);
        const backReturn=(.5+.5*tilt)*(.43+.57*gauss((n+.55*tilt)/.92));
        const width=1/(19+20*crown);
        const face=T*glow;
        // Refract one continuous moving wave through the fixed lens array.
        const v=(centre+10*n-4*bend)/W;
        const crest=626-330*v+67*sin(8*v-a)+22*sin(14*v-2*a+.6)
                    -7*crown+4*tilt*n;
        const energy=T*(.13+.87*outer)*(.68+.32*glint);
        const offset=(abs(n)-.5)*(118+34*outer)+6*bend;
        for(let r=0;r<rows;r++){
          // Fold the entire transmitted field together at the fixed ridge edges.
          const y=(r+.5)*H/rows+offset;
          const idx=3*max(0,min(rows-1,(y*rows/H)|0));
          const underside=G((y-arcY)*trail),undertow=G((y-arcY+32)/48);
          const top=G((y-arcZ)*width),returning=G((y-arcR)/14);
          const diffused=G((y-lightY)/178);
          const key=G((y-lightY)/103);
          const caustic=T*reef*((41*underside+28*undertow)*(.64+.36*glint)+(27+39*accent)*top*(.31+backReturn)+26*returning*nearReturn);
          const body=face*(.985+.062*diffused-shade*G((y-arcZ+55)/47)-.24*accent*G((y-arcY-46)/44));
          const gleam=glintA*G((y-yA)/47)+glintB*G((y-yB)/48)+glintC*G((y-yC)/40);
          const reflection=.32*(gleam*gloss+(bevel*(52+80*diffused)+inside*(6+10*undertow)+F*40+ribbon*(18+28*diffused)*glint)*side+27*seam*diffused*outer);
          const liquid=pool*spill*T*(19*diffused+34*key);
          const inner=.77*caustic+.73*liquid;
          const blue=energy*(65*G((y-crest)/35)+29*G((y-crest)/97)
                     +21*G((y-crest-92-22*wave)/23));
          const ambient=side*(1-.46*seam)*(2+6*wall);
          const p=r*W+x, h=p*4,d=grain[p];
          out[h]=roll(1+band[idx]*body+blue*.42+inner*.90+.89*reflection+.41*ambient+d);
          out[h+1]=roll(2+band[idx+1]*body+blue*.94+inner*1.06+reflection+ambient+d);
          out[h+2]=roll(5+band[idx+2]*body*1.055+blue*1.55+inner*1.38+1.21*reflection+ambient*1.75+d);
          out[h+3]=255;
        }
      }
    }
    c.putImageData(buf,0,0);g.imageSmoothingEnabled=true;g.drawImage(plate,0,0,W,H);
  }
};
