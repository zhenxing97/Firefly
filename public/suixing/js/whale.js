// The persisted wall key remains "whale". Motion is in source-image coordinates.
window.whaleScene = (() => {
  const {sin, cos, PI, exp, pow} = Math;
  const tau = 2 * PI;
  const wrap = (x, n) => x - n * Math.floor(x / n);
  const pulse = a => pow(.5 + .5 * cos(a), 4);
  let seed = 419;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const plankton = Array.from({length: 176}, () => ({
    x: random() * 1700, y: random() * 980, z: random() ** 2, phase: random() * tau
  }));

  // Soft-edged light shafts and points are rasterized just once.
  function sprite(w, h, paint) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    paint(el.getContext('2d'), w, h);
    return el;
  }
  const ray = sprite(96, 384, (g, w, h) => {
    const fade = g.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(110,248,255,0)');
    fade.addColorStop(.13, '#6ffaff');
    fade.addColorStop(.55, 'rgba(50,183,255,.37)');
    fade.addColorStop(1, 'rgba(25,130,255,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    for (let y = 0; y < h; y++) {
      const r = 8 + 40*y/h;
      const edge = g.createLinearGradient(48-r, 0, 48+r, 0);
      for (let k = -5; k <= 5; k++)
        edge.addColorStop(.5+k/10, 'rgba(255,255,255,'+exp(-k*k*.25)+')');
      g.fillStyle = edge;
      g.fillRect(0, y, w, 1);
    }
  });
  const light = sprite(96, 96, g => {
    const glow = g.createRadialGradient(48,48,0,48,48,48);
    glow.addColorStop(0,'#efffff');
    glow.addColorStop(.11,'#a6faff');
    glow.addColorStop(.24,'rgba(64,210,255,.45)');
    glow.addColorStop(1,'rgba(30,115,255,0)');
    g.fillStyle = glow;
    g.fillRect(0,0,96,96);
  });

  function water(c,t) {
    for (let i = 0; i < 13; i++) {
      const a = 2.4*i, spread = 58 + 49*cos(a) + 44*(i%2);
      c.save();
      c.translate(1100+i*22+26*sin(.43*t+a), -26);
      c.transform(1,0,-1.24+.078*i+.12*sin(.39*t+a*.12),1,0,0);
      c.globalAlpha = .088+.05*sin(.76*t+a);
      c.drawImage(ray,-spread,0,spread*2,680+160*sin(a));
      c.restore();
    }
  }

  function motes(c,t,near) {
    for (const {x,y,z,phase} of plankton) {
      if ((z>.78) !== near) continue;
      const u = wrap(x-t*(4+12*z)+sin(t*.46+phase)*23,1700)-50;
      const v = wrap(y-t*(10+34*z)+9*sin(.7*t+phase),980)-40;
      const r = 2.4+z*8;
      c.globalAlpha = (.19+.52*z)*(.72+.28*sin(t*1.5+phase));
      c.drawImage(light,u-r,v-r,r*2,r*2);
    }
    c.globalAlpha = 1;
  }

  // Cache a translucent bell from an ellipsoidal surface with a scalloped margin.
  // Oblique lighting and grazing reflections reveal thickness without a contour.
  function bell(seed) {
    return sprite(420,280,(g,W,H) => {
      const pixels = g.createImageData(W,H);
      for(let j=0;j<H;j++) for(let i=0;i<W;i++) {
        const y=(j-202)/185, x=(i-210)/196 + .06*y*y;
        const radius=Math.sqrt(x*x+y*y);
        const u=Math.atan2(x,-y);
        const edge=1+.012*sin(9*u+seed)+.006*sin(21*u);
        const r=radius/edge;
        if(r>=1) continue;
        const z=Math.sqrt(1-r*r);
        const a=Math.atan2(x,z);
        const hem=.17*z+.048*sin(a*11+seed)+.022*cos(a*23+seed)+.06*x;
        if(y>hem) continue;
        const fresnel=pow(1-z,2);
        const sun=Math.max(0,.54*x-.78*y+.32*z);
        const glint=exp(-30*((x-.42)**2+(y+.78)**2));
        const vein=pow(.5+.5*cos(18*a+sin(7*y+seed)+.7*sin(5*a)),10);
        const core=exp(-6*x*x-16*(y+.15+.09*cos(10*x+seed))**2);
        const lip=exp(-32*(hem-y));
        const fleck=(random()-.5)*.055;
        const v=Math.max(0,.035+.12*sun+.36*fresnel+.21*glint+
          .19*exp(-((r-.91)**2)*680)*sun+.36*core+.35*lip+
          (.045+.12*lip)*vein+fleck);
        const k=(j*W+i)*4;
        pixels.data[k]=v*143+core*43;
        pixels.data[k+1]=v*224;
        pixels.data[k+2]=v*249+core*22;
        pixels.data[k+3]=255*Math.min(1,(1-r)*70,(hem-y)*90);
      }
      g.putImageData(pixels,0,0);
    });
  }
  let bells;

  function jelly(c,t,x,y,size,offset,speed,index) {
    const phase=t*speed+offset, squeeze=pulse(phase);
    const w=92-19*squeeze, h=58+17*squeeze;
    c.save();
    c.translate(x+62*sin(.29*t+offset)+13*cos(.67*t+offset),
      y+54*sin(.34*t+offset)-16*sin(phase-.35)-4*sin(2*phase-.7));
    c.rotate(.26*sin(.43*t+offset)-.29+.22*index);
    c.scale(size,size);
    const depth=[.86,.56,.38][index];
    c.globalAlpha=depth*.12;
    c.drawImage(light,-196,-225,392,392);

    // Thin marginal filaments and frilled, translucent oral arms share a current.
    for(let j=0;j<28;j++) {
      const arm=j>=22, strand=j*2.399+offset;
      const root=(arm ? .31 : .93)*sin(strand);
      const length=arm ? 118+39*cos(strand) : 190+87*sin(j*3.61)+39*cos(strand);
      const steps=arm?64:32;
      c.beginPath();
      for(let k=0;k<=(arm?2*steps:steps);k++) {
        const f=1-Math.abs(1-k/steps);
        const lag=phase-f*length*.013;
        const drift=f*(42*sin(t*.64-f*3+offset)+17*sin(f*5-t*.87+strand)+23);
        const fold=sin(f*38+3*sin(f*9+strand)-t*2+strand);
        const frill=arm ? (k>steps?1:-1)*(9+5*fold+2*sin(f*87+strand))*(1-f**3) : 0;
        const u=root*(w+16*(squeeze-pulse(lag)))*(1-.43*f)+drift+frill+
          (arm?3*fold:2*sin(12*f-t+strand))*f;
        const v=5-16*root*root+length*f+12*f*sin(lag)+
          (arm?4*cos(f*36+strand-t)*f:0);
        c.lineTo(u,v);
      }
      if(arm) {
        c.closePath();
        c.globalAlpha=depth*.092;
        c.fillStyle=j%2?'#a58cca':'#8bcedf';
        c.fill();
      }
      c.lineWidth=arm?1.4:.62+.26*sin(strand);
      c.globalAlpha=depth*(arm ? .15 : .19+.07*cos(strand));
      c.strokeStyle='#b6e8f3';
      c.stroke();
    }
    c.globalAlpha=depth;
    c.drawImage(bells[index],-210*w/196,-202*h/185,420*w/196,280*h/185);
    c.restore();
  }

  return (c,img,t) => {
    c.save();
    c.scale(img.width/1600,img.height/900);
    c.globalCompositeOperation='lighter';
    if (!bells) bells = [bell(.2),bell(2),bell(4.6)];
    water(c,t);
    motes(c,t,false);
    jelly(c,t,1080,580,.31,3.4,2.03,2);
    jelly(c,t,1130,241,.46,1.2,1.75,1);
    jelly(c,t,856,405,.77,0,1.55,0);
    motes(c,t,true);
    c.restore();
  };
})();
