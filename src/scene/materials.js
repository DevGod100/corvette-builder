// Every surface on the car is either a Surface (paint, wrap, metal, carbon) or a Fabric (leather, fur base, wood...).
// Both read the undeformed car-space position ("rest"), so patterns need no UVs and stay put when the body is reshaped.
import * as THREE from 'three';

const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 voro(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(i+g);float d=length(g+o-f);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}return vec3(a,b-a,h21(id+3.7));}
vec2 hexc(vec2 p,out float e){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);vec2 q=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw;vec2 id=dot(h.xy,h.xy)<dot(h.zw,h.zw)?c.xy:c.zw+.5;q=abs(q);e=.5-max(dot(q,s*.5),q.x);return id;}
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
`;
const VERT = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest;varying vec3 vCar;varying vec3 vRN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar=rest;vRN=normal;'); };

export const PATTERNS = ['none', 'carbon', 'forged', 'camo', 'hex', 'digital', 'fade', 'sunset', 'splatter', 'tiger', 'checker', 'marble', 'galaxy', 'topo', 'scales', 'pinstripe', 'leopard', 'brushed', 'patina', 'holo', 'circuit', 'flames', 'shatter', 'dots', 'plaid', 'cow'];
export const STRIPES = ['none', 'dual', 'centre', 'offset', 'stinger', 'triple', 'heritage', 'side', 'hash', 'halfhalf', 'lemans', 'sash'];
export const TWOTONE = ['none', 'lower', 'roof', 'front', 'rear', 'upper'];

// metal, rough, coat, coatRough, flake, shift, sheen, glow
export const FINISHES = {
  gloss: { m: 0, r: .42, c: 1, cr: .015 }, metallic: { m: .62, r: .36, c: 1, cr: .015, f: .55 }, pearl: { m: .35, r: .4, c: 1, cr: .015, f: .4, s: .45, pearl: 1 },
  candy: { m: .92, r: .26, c: 1, cr: .01, f: .45, deep: 1 }, flake: { m: .75, r: .3, c: 1, cr: .01, f: 1, big: 1 }, satin: { m: .35, r: .46, c: .25, cr: .45 }, matte: { m: 0, r: .72, c: 0 },
  mattemetal: { m: .75, r: .55, c: 0, f: .35 }, chrome: { m: 1, r: .02, c: 0 }, satinchrome: { m: 1, r: .24, c: 0 }, liquid: { m: 1, r: .09, c: 1, cr: 0 }, shift: { m: .7, r: .28, c: 1, cr: .01, f: .4, s: 1 },
  velvet: { m: 0, r: .95, c: 0, sheen: 1 }, glow: { m: 0, r: .5, c: 1, cr: .05, glow: 1 }, anodised: { m: 1, r: .32, c: 0, f: .15 }, raw: { m: 1, r: .4, c: 0 }, rubber: { m: 0, r: .88, c: 0 }, ceramic: { m: .1, r: .5, c: .5, cr: .25 },
};
const BODY = /* glsl */`
{
 vec3 c=diffuseColor.rgb;vec3 V=normalize(vViewPosition);float ndv=abs(dot(normal,V));vec3 an=abs(vRN);
 vec2 p2=an.y>an.x&&an.y>an.z?vCar.xz:(an.x>an.z?vCar.zy:vCar.xy);vec2 q=p2*uScale;vec3 q3=vCar*uScale;float px=length(fwidth(q));float two=0.,thr=0.;float body=1.;
 if(uTwo==1)two=1.-smoothstep(uSplit-.004,uSplit+.004,vCar.y);else if(uTwo==2)two=smoothstep(uRoofY-.004,uRoofY+.004,vCar.y);else if(uTwo==3)two=smoothstep(-.004,.004,vCar.z-uSplit+vCar.y*.6);else if(uTwo==4)two=smoothstep(-.004,.004,-vCar.z+uSplit-vCar.y*.6);else if(uTwo==5)two=smoothstep(uSplit-.004,uSplit+.004,vCar.y);
 c=mix(c,uCol2,two);
 if(uPat==1){vec2 g=q*130.;float fd=1.-smoothstep(.25,.8,length(fwidth(g)));vec2 i=floor(g);float t=step(2.,mod(i.x+i.y,4.));vec2 f=fract(g)-.5;float a=t>.5?f.x:f.y;c=mix(c,uCol2,.35);c*=mix(.85,mix(.45,1.35,t)*(1.-a*a*1.6),fd);vec3 tw=t>.5?vec3(a*.55,0,0):vec3(0,a*.55,0);normal=normalize(normal+tw*fd);roughnessFactor=mix(roughnessFactor,.32,fd);}
 else if(uPat==2){vec3 a=voro(q*34.+vn(vec3(q*9.,1.))*2.);vec3 b=voro(q*62.+5.);float t=a.z*.65+b.z*.35;c=mix(c*.35,mix(c,uCol2,.5)*1.9,t*t);normal=normalize(normal+(h33(vec3(a.z*91.,b.z*17.,3.))-.5)*.45);roughnessFactor=mix(.22,.5,b.z);}
 else if(uPat==3){float n=fbm(q3*2.6),m=fbm(q3*3.4+9.);c=n>.52?uCol2:c;c=m>.56?uCol3:c;}
 else if(uPat==4){float e;vec2 id=hexc(q*14.,e);float r=h21(id);c=mix(uCol2,mix(c,uCol3,step(.86,r)),smoothstep(.03,.03+px*20.+.01,e));}
 else if(uPat==5){vec3 b=floor(q3*22.)/22.;float n=fbm(b*3.);c=n>.55?uCol3:n>.45?uCol2:c;}
 else if(uPat==6){float t=smoothstep(-2.,2.,vCar.z*uScale);c=mix(uCol2,c,t);}
 else if(uPat==7){float t=smoothstep(.12,1.05,vCar.y);c=t<.5?mix(uCol3,uCol2,t*2.):mix(uCol2,c,t*2.-1.);}
 else if(uPat==8){float d=1.;for(int i=0;i<3;i++){float s=5.+float(i)*9.;vec3 v=voro(q*s+float(i)*3.1);float r=.1+.32*v.z*v.z;r+=(vn(vec3(q*s*6.,2.))-.5)*.14;if(v.x<r)d=float(i)==1.?.5:0.;}c=d<.25?uCol2:d<.75?uCol3:c;}
 else if(uPat==9){float w=fbm(q3*2.2);float s=sin((vCar.z*uScale*7.+w*9.));c=mix(uCol2,c,smoothstep(-.1,.0,s+(vCar.y-.6)*.8));}
 else if(uPat==10){vec2 g=floor(q*9.);c=mod(g.x+g.y,2.)<1.?uCol2:c;}
 else if(uPat==11){float n=fbm(q3*2.+fbm(q3*4.)*2.2);float v=pow(1.-abs(n*2.-1.),14.);c=mix(c,uCol2,v);c=mix(c,uCol3,smoothstep(.55,.8,n)*.35);}
 else if(uPat==12){float n=fbm(q3*1.7),m=fbm(q3*2.6+4.);c=mix(c*.25,uCol2,smoothstep(.45,.8,n));c=mix(c,uCol3,smoothstep(.55,.85,m)*.8);vec3 s=floor(vCar*190.);float st=step(.9965,h31(s));c+=st*(.5+h31(s+4.))*1.4;}
 else if(uPat==13){float n=fbm(q3*1.6)*14.;float l=abs(fract(n)-.5)/fwidth(n);c=mix(uCol2,c,clamp(l*.55,0.,1.));}
 else if(uPat==14){vec2 g=q*vec2(16.,20.);float row=floor(g.y);g.x+=mod(row,2.)*.5;vec2 f=fract(g)-vec2(.5,.95);float d=length(f*vec2(1.,.8));float d2=length((fract(g+vec2(.5,1.))-vec2(.5,.95))*vec2(1.,.8));float e=d<.62?d:d2;c=mix(uCol2,c,smoothstep(.62,.35,e));normal=normalize(normal+vec3(f.x,.0,0.)*.35);}
 else if(uPat==15){float x=abs(vCar.x);float l=min(abs(x-.32),min(abs(x-.345),abs(vCar.y-.62)));c=mix(uCol2,c,smoothstep(.003,.003+fwidth(vCar.y)+.001,l));}
 else if(uPat==16){vec3 v=voro(q*15.);float r=v.x;float n=vn(vec3(q*60.,3.));c=r<.26?mix(uCol3,c,.35):(r<.42&&n>.3?uCol2:c);}
 else if(uPat==17){float n=vn(vec3(p2.x*3.,p2.y*900.,1.))*.6+vn(vec3(p2.x*6.,p2.y*2300.,4.))*.4;float fd=1.-smoothstep(.0006,.003,length(fwidth(p2)));n=mix(.5,n,fd);c*=.82+.36*n;roughnessFactor=clamp(roughnessFactor+.18*n,.05,1.);}
 else if(uPat==18){float n=fbm(q3*3.2)+.18*(.6-vCar.y);float r=smoothstep(.5,.62,n);vec3 ru=mix(vec3(.22,.075,.025),vec3(.42,.17,.06),fbm(q3*22.));c=mix(c*(.8+.3*fbm(q3*9.)),ru,r);roughnessFactor=mix(roughnessFactor,.95,r);metalnessFactor*=1.-r;thr=r;}
 else if(uPat==19){float t=fract(ndv*1.6+vCar.z*.25*uScale+vCar.y*.4);c=mix(c,hue(t),.72);}
 else if(uPat==20){vec2 g=q*22.;vec2 i=floor(g),f=fract(g)-.5;float r=h21(i);float a=r<.5?abs(f.x):abs(f.y);if(r>.8)a=min(abs(f.x),abs(f.y));float d=r>.9?length(f)-.16:a;float l=1.-smoothstep(.05,.05+px*30.,abs(d));c=mix(c,uCol2,l);totalEmissiveRadiance+=uCol2*l*uGlow*1.5;}
 else if(uPat==21){float h=vCar.z*.62-.72;float n=fbm(vec3(vCar.x*5.,vCar.y*7.,vCar.z*2.4)*uScale);float t=h+n*1.35-.45;c=mix(c,uCol2,smoothstep(.12,.14,t));c=mix(c,uCol3,smoothstep(.3,.33,t));}
 else if(uPat==22){vec3 v=voro(q*3.2);vec3 w=voro(q*3.2+20.);c=v.z<.33?uCol2:v.z<.55?uCol3:c;c*=.75+.5*w.z;c=mix(vec3(.01),c,smoothstep(.0,.03+px,v.y));}
 else if(uPat==23){vec2 f=fract(q*10.)-.5;c=mix(uCol2,c,smoothstep(.26,.26+px*12.+.01,length(f)));}
 else if(uPat==24){vec2 f=abs(fract(q*5.)-.5);float a=step(.3,f.x),b=step(.3,f.y);c=mix(c,uCol2,(a+b)*.5);c=mix(uCol3,c,smoothstep(.012,.02,min(abs(f.x-.12),abs(f.y-.12))));}
 else if(uPat==25){float n=fbm(q3*1.9+3.);c=smoothstep(.5,.515,n)>.5?uCol2:c;}
 if(uStripe>0){float x=vCar.x,ax=abs(x),w=uSW,aa=fwidth(x)+.0008,s=0.,s2=0.;bool top=true;
  if(uStripe==1){s=smoothstep(.05*w-aa,.05*w+aa,ax)*(1.-smoothstep(.29*w-aa,.29*w+aa,ax));}
  else if(uStripe==2){s=1.-smoothstep(.16*w-aa,.16*w+aa,ax);}
  else if(uStripe==3){s=smoothstep(.12,.12+aa*2.,x)*(1.-smoothstep(.12+.3*w,.12+.3*w+aa*2.,x));s2=smoothstep(.05,.05+aa*2.,x)*(1.-smoothstep(.09,.09+aa*2.,x));}
  else if(uStripe==4){float k=clamp((vCar.z-.3)/1.9,0.,1.);float ww=mix(.44,.1,k)*w;s=(1.-smoothstep(ww-aa,ww+aa,ax))*step(.55,vCar.z)*step(.35,vCar.y);s2=(1.-smoothstep(ww+.025-aa,ww+.025+aa,ax))*step(.55,vCar.z)*step(.35,vCar.y)*(1.-s);}
  else if(uStripe==5){s=1.-smoothstep(.1*w-aa,.1*w+aa,ax);s2=smoothstep(.13*w-aa,.13*w+aa,ax)*(1.-smoothstep(.2*w-aa,.2*w+aa,ax));}
  else if(uStripe==6){s=1.-smoothstep(.3*w-aa,.3*w+aa,ax);s2=smoothstep(.325*w-aa,.325*w+aa,ax)*(1.-smoothstep(.345*w-aa,.345*w+aa,ax));}
  else if(uStripe==7){float ay=fwidth(vCar.y)+.0008,y=vCar.y-.43-.05*vCar.z;s=(1.-smoothstep(.05*w-ay,.05*w+ay,abs(y)))*step(.5,an.x);s2=(1.-smoothstep(.006-ay*.5,.006+ay*.5,abs(y-.075*w)))*step(.5,an.x);}
  else if(uStripe==8){float t=vCar.z-uAxF.x+(vCar.y-.7)*-.55;float a=1.-smoothstep(.045*w,.045*w+.004,abs(t+.1)),b=1.-smoothstep(.045*w,.045*w+.004,abs(t-.06));s=max(a,b)*step(.42,x)*step(.5,vCar.y);}
  else if(uStripe==9){s=smoothstep(-aa,aa,x);}
  else if(uStripe==10){float ay=fwidth(vCar.y)+.0008;float k=vCar.y-.36-.09*smoothstep(-2.,2.,vCar.z);s=an.x>.45?1.-smoothstep(.05*w-ay,.05*w+ay,abs(k)):1.-smoothstep(.13*w-aa,.13*w+aa,ax);s2=an.x>.45?1.-smoothstep(.02,.02+ay,abs(k-.1*w)):smoothstep(.17*w-aa,.17*w+aa,ax)*(1.-smoothstep(.23*w-aa,.23*w+aa,ax));}
  else if(uStripe==11){float t=vCar.x*.75+vCar.z*.5+vCar.y*.35-.25,at=fwidth(t)+.0008;s=1.-smoothstep(.17*w-at,.17*w+at,abs(t));s2=1.-smoothstep(.02-at,.02+at,abs(t-.24*w));}
  c=mix(c,uSC2,s2);c=mix(c,uSC,s);}
 if(uShift>0.){float t=1.-ndv;vec3 sc=mix(uShA,uShB,smoothstep(.28,.72,t));c=mix(c,sc,smoothstep(.02,.42,t)*uShift*(1.-thr));}
 if(uFlake>0.){float fs=uBig>.5?380.:1150.;vec3 fp=vCar*fs;float fd=1.-smoothstep(.5,2.2,length(fwidth(fp)));vec3 r=h33(floor(fp));normal=normalize(normal+(r-.5)*uFlake*(uBig>.5?.75:.38)*fd*(1.-thr));c*=1.+(r.x-.5)*uFlake*.35*fd;}
 if(uDeep>.5)c=pow(c,vec3(1.25))*mix(1.25,.7,1.-ndv);
 if(!gl_FrontFacing&&uBack>.5){c=vec3(.012);roughnessFactor=.9;metalnessFactor=0.;}
 totalEmissiveRadiance+=c*uGlow*(uPat==20?.12:1.1);
 diffuseColor.rgb=max(c,vec3(.0));
}`;

const C = v => new THREE.Color(v);
export class Surface extends THREE.MeshPhysicalMaterial {
  constructor(spec = {}, extra = {}) {
    super({ side: THREE.DoubleSide, clearcoat: 1, sheen: 0, ...extra });
    this.u = { uCol2: { value: C('#111') }, uCol3: { value: C('#888') }, uShA: { value: C('#0af') }, uShB: { value: C('#a0f') }, uSC: { value: C('#fff') }, uSC2: { value: C('#999') }, uAxF: { value: new THREE.Vector2(1.2, .35) }, uScale: { value: 1 }, uFlake: { value: 0 }, uBig: { value: 0 }, uDeep: { value: 0 }, uShift: { value: 0 }, uGlow: { value: 0 }, uPat: { value: 0 }, uStripe: { value: 0 }, uSW: { value: 1 }, uTwo: { value: 0 }, uSplit: { value: .4 }, uRoofY: { value: .95 }, uBack: { value: 0 } };
    this.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); VERT(s);
      const decl = Object.entries(this.u).map(([k, v]) => `uniform ${v.value?.isColor ? 'vec3' : v.value?.isVector2 ? 'vec2' : ['uPat', 'uStripe', 'uTwo'].includes(k) ? 'int' : 'float'} ${k};`).join('');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCar;varying vec3 vRN;${decl}${NOISE}`).replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>\n${BODY}`); };
    this.customProgramCacheKey = () => 'surface'; this.set(spec);
  }
  set(o = {}) {
    const f = FINISHES[o.finish] || FINISHES.gloss, u = this.u; if (o.color) this.color.set(o.color);
    const pat = PATTERNS.indexOf(o.pattern || 'none'), cf = pat === 1 || pat === 2;
    this.metalness = cf ? Math.max(f.m, .35) : f.m; this.roughness = f.r; this.clearcoat = f.c ?? 1; this.clearcoatRoughness = f.cr ?? .02; this.specularIntensity = f.c === 1 && f.m < .3 ? .12 : 1; /* Colour under lacquer has almost no shine of its own, so black stays black. */ const sh = f.sheen ? 1 : 0; this.sheen = sh; if (sh) { this.sheenColor.set(o.color).lerp(C('#fff'), .3); this.sheenRoughness = .35; }
    if (o.rough != null) this.roughness = o.rough;
    u.uCol2.value.set(o.color2 || '#111'); u.uCol3.value.set(o.color3 || '#888'); u.uScale.value = o.scale || 1; u.uFlake.value = f.f || 0; u.uBig.value = f.big || 0; u.uDeep.value = f.deep || 0; u.uGlow.value = f.glow ? .9 : 0; u.uPat.value = Math.max(0, pat);
    u.uShift.value = f.s || 0; if (f.pearl) { u.uShA.value.set(o.color || '#fff').lerp(C('#fff'), .45); u.uShB.value.set(o.shiftB || '#ffd9ec').lerp(C(o.color || '#fff'), .4); } else { u.uShA.value.set(o.shiftA || '#00c8ff'); u.uShB.value.set(o.shiftB || '#b400ff'); }
    u.uTwo.value = Math.max(0, TWOTONE.indexOf(o.two || 'none')); u.uSplit.value = o.split ?? .42; if (o.roofY) u.uRoofY.value = o.roofY; u.uBack.value = o.darkBack ? 1 : 0; if (o.axF) u.uAxF.value.set(o.axF, .35);
    const s = o.stripe || {}; u.uStripe.value = Math.max(0, STRIPES.indexOf(s.type || 'none')); u.uSC.value.set(s.color || '#fff'); u.uSC2.value.set(s.color2 || '#888'); u.uSW.value = s.width || 1; return this;
  }
}

// ---- Fabrics: Poly Haven textures projected from three sides ----
const loader = new THREE.TextureLoader(), cache = new Map(); export const ASSET = import.meta.env?.BASE_URL || './';
function tex(name, srgb) { if (!cache.has(name)) { const t = loader.load(`${ASSET}tex/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; cache.set(name, t); } return cache.get(name); }
// scale = texture repeats per metre; tint = how much the chosen colour replaces the photo's own colour
export const FABRICS = {
  leather: { t: 'fabric_leather_01', s: 3.2, r: .55, tint: 1 }, nappa: { t: 'fabric_leather_02', s: 3, r: .5, tint: 1 }, vintage: { t: 'brown_leather', s: 2, r: .7, tint: .25 }, whiteleather: { t: 'leather_white', s: 2.4, r: .55, tint: .8 },
  suede: { t: 'scuba_suede', s: 5, r: 1, tint: 1, sheen: .8 }, velvet: { t: 'velour_velvet', s: 4, r: 1, tint: 1, sheen: 1 }, denim: { t: 'denim_fabric', s: 5, r: 1, tint: .45 }, corduroy: { t: 'ribbed_corduroy', s: 4, r: 1, tint: .9, sheen: .5 },
  teddy: { t: 'curly_teddy_natural', s: 3, r: 1, tint: .9, sheen: .6 }, boucle: { t: 'wool_boucle', s: 3.5, r: 1, tint: .9, sheen: .3 }, jacquard: { t: 'quatrefoil_jacquard_fabric', s: 4, r: .8, tint: .6 }, gingham: { t: 'gingham_check', s: 5, r: 1, tint: .5 }, satin: { t: 'crepe_satin', s: 3, r: .38, tint: 1, sheen: .6 }, geofur: { t: 'faux_fur_geometric', s: 3, r: 1, tint: .5, sheen: .4 },
  fur: { t: 'curly_teddy_natural', s: 4, r: 1, tint: 1, sheen: .8, shells: { len: .03, dens: 300 } }, longfur: { t: 'curly_teddy_natural', s: 4, r: 1, tint: 1, sheen: .8, shells: { len: .07, dens: 190 } }, hay: { t: 'thatch_roof_angled', s: 2.2, r: 1, tint: .15, straw: 1 }, grass: { t: 'curly_teddy_natural', s: 4, r: 1, tint: 1, shells: { len: .045, dens: 240 } },
  wood: { t: 'wood_table_001', s: 1.6, r: .5, tint: .15, coat: .8 }, marble: { t: 'marble_01', s: 1.4, r: .2, tint: .1, coat: 1 }, plastic: { t: 'leather_white', s: 0.01, r: .35, tint: 1, flat: 1 }, clear: { t: 'leather_white', s: .01, r: .06, tint: 1, flat: 1, clear: 1 }, carpet: { t: 'dirty_carpet', s: 3, r: 1, tint: 1, sheen: .3 }, metal: { t: 'leather_white', s: .01, r: .28, tint: 1, flat: 1, metal: 1 }, gold: { t: 'leather_white', s: .01, r: .16, tint: 1, flat: 1, metal: 1 },
};
export class Fabric extends THREE.MeshPhysicalMaterial {
  constructor(spec) { super({ side: THREE.DoubleSide }); this.u = { tD: { value: null }, tN: { value: null }, tR: { value: null }, uS: { value: 3 }, uT: { value: 1 }, uF: { value: 0 }, uQ: { value: 0 } };
    this.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); VERT(s);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCar;varying vec3 vRN;uniform sampler2D tD,tN,tR;uniform float uS,uT,uF,uQ;uniform mat3 normalMatrix;')
        .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
{ if(uF<.5){vec3 n=normalize(vRN),w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;vec2 a=vCar.zy*uS,b=vCar.xz*uS,d=vCar.xy*uS;
 vec3 cc=texture2D(tD,a).rgb*w.x+texture2D(tD,b).rgb*w.y+texture2D(tD,d).rgb*w.z;float l=dot(cc,vec3(.3,.59,.11));
 vec3 own=cc;vec3 tinted=diffuseColor.rgb*clamp(l/max(uAvg,.04),.35,1.9);diffuseColor.rgb=mix(own,tinted,uT);
 roughnessFactor*=clamp(texture2D(tR,a).g*w.x+texture2D(tR,b).g*w.y+texture2D(tR,d).g*w.z+.15,.1,1.);
 vec3 na=texture2D(tN,a).xyz*2.-1.,nb=texture2D(tN,b).xyz*2.-1.,nd=texture2D(tN,d).xyz*2.-1.;vec3 o=vec3(0.,na.y,na.x)*w.x+vec3(nb.x,0.,nb.y)*w.y+vec3(nd.x,nd.y,0.)*w.z;normal=normalize(normal+normalMatrix*o*1.1);}
 if(uQ>.5){vec2 g=(abs(vRN.x)>.75?vCar.zy:abs(vRN.y)>.6?vCar.xz:vCar.xy)*11.;vec2 r=vec2(g.x+g.y,g.x-g.y)*.7071;vec2 f=abs(fract(r)-.5);float e=min(.5-f.x,.5-f.y);float s=smoothstep(0.,.16,e);diffuseColor.rgb*=mix(.5,1.,s);if(uQ<1.5)normal=normalize(normal+normalMatrix*vec3(fract(r).x-.5,0.,fract(r).y-.5)*(1.-s)*.8);} }`)
        .replace('uniform mat3 normalMatrix;', 'uniform mat3 normalMatrix;uniform float uAvg;'); s.uniforms.uAvg = this.u.uAvg; };
    this.u.uAvg = { value: .5 }; this.customProgramCacheKey = () => 'fabric'; this.set(spec); }
  set({ mat = 'leather', color = '#222', quilt = false } = {}) { const f = FABRICS[mat] || FABRICS.leather; this.color.set(color); this.def = f;
    this.u.tD.value = tex(f.t + '_diff', true); this.u.tN.value = tex(f.t + '_nor'); this.u.tR.value = tex(f.t + '_rough'); this.u.uS.value = f.s; this.u.uT.value = f.tint; this.u.uF.value = f.flat || 0; this.u.uQ.value = quilt ? 1 : 0; this.u.uAvg.value = AVG[f.t] || .3;
    this.roughness = f.r; this.metalness = f.metal || 0; this.sheen = f.sheen || 0; this.sheenColor.set(color).lerp(C('#fff'), .25); this.sheenRoughness = .45; this.clearcoat = f.coat || 0; this.clearcoatRoughness = .08; this.transparent = !!f.clear; this.opacity = f.clear ? .32 : 1; this.needsUpdate = true; return this; }
}
export const AVG = {}; // linear mean luminance of each texture, filled at start from public/tex/avg.json
export const loadAverages = () => fetch(`${ASSET}tex/avg.json`).then(r => r.json()).then(j => Object.assign(AVG, j)).catch(() => {});

// Fur and grass: stacked see-through copies of the seat, each a little further out.
export function furShells(mesh, color, { len, dens }, layers = 22) { const g = new THREE.Group();
  for (let i = 1; i <= layers; i++) { const h = i / layers, m = new THREE.MeshStandardMaterial({ color: C(color).multiplyScalar(.35 + .75 * h), roughness: 1, alphaTest: .5, side: THREE.DoubleSide });
    m.onBeforeCompile = s => { s.uniforms.uH = { value: h }; s.uniforms.uL = { value: len }; s.uniforms.uD = { value: dens }; VERT(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uH,uL;').replace('vCar=rest;', 'vCar=rest;vec3 dr=normalize(normal+vec3(0.,-.55,.12)*uH*uH);transformed+=dr*uL*uH;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCar;varying vec3 vRN;uniform float uH,uD;${NOISE}`).replace('#include <alphatest_fragment>', `{vec3 an=abs(vRN);vec2 p=(an.y>an.x&&an.y>an.z?vCar.xz:an.x>an.z?vCar.zy:vCar.xy)*uD;vec2 i=floor(p),f=fract(p)-.5;vec2 r=h22(i);float d=length(f-(r-.5)*.4);float tall=.45+.55*r.x;diffuseColor.a=(uH<tall&&d<.52*(1.-uH/tall)+.05)?1.:0.;diffuseColor.rgb*=.75+.5*r.y;}\n#include <alphatest_fragment>`); };
    m.customProgramCacheKey = () => 'fur'; const s = new THREE.Mesh(mesh.geometry, m); s.castShadow = i === layers; s.raycast = () => {}; g.add(s); } return g; }

export const glassMat = () => new THREE.MeshPhysicalMaterial({ color: '#0b0f12', metalness: 0, roughness: .02, transparent: true, opacity: .42, side: THREE.DoubleSide, envMapIntensity: 1.3, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false });
