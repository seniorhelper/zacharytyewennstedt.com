// One clay shader family lights everything: sun with baked shadow heights, sky bounce, lava glow, fingerprints.
import * as THREE from 'three';
import { hex, clamp } from './util.js';
import { clayTexture, noiseTexture, envTexture, solidTexture, detailTexture } from './textures.js';

export const shared = { uTime: { value: 0 }, uTwos: { value: 0 }, uClay: { value: null }, uNoise: { value: null }, uRock: { value: null }, uSand: { value: null } };
let blank = null;
export function initTextures() {
  shared.uClay.value = clayTexture(); shared.uNoise.value = noiseTexture(); blank = solidTexture(0, 255, 0, 0);
  // stone and sand detail: flat stand-ins until the real maps arrive
  shared.uRock.value = solidTexture(128, 128, 150, 255); shared.uSand.value = solidTexture(128, 128, 140, 255);
  detailTexture('/labyrinth/play/tex/rock.webp', t => { shared.uRock.value = t; }); detailTexture('/labyrinth/play/tex/sand.webp', t => { shared.uSand.value = t; });
}

const nrm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
export const THEMES = {
  noon: { hor: '#FFC48A', mid: '#F7A8B8', top: '#A98BDC', ground: '#C8452E', sun: '#FFE9C4', sunC: [2.0, 1.55, 1.15], sky: [0.72, 0.55, 0.78], gnd: [0.42, 0.17, 0.16], fog: '#F9B894', fogK: 0.0085, stars: 0, dusk: 0, sunDir: nrm([0.62, 0.78, 0.36]) },
  forge: { hor: '#FF9E5E', mid: '#EE7F8E', top: '#7A4FA8', ground: '#A93A2C', sun: '#FFD9A0', sunC: [1.9, 1.25, 0.8], sky: [0.62, 0.42, 0.68], gnd: [0.44, 0.15, 0.13], fog: '#F0895E', fogK: 0.012, stars: 0.12, dusk: 0, sunDir: nrm([-0.55, 0.62, 0.5]) },
  rose: { hor: '#FFD2B0', mid: '#F29CC0', top: '#8F7BE0', ground: '#C04A48', sun: '#FFE6D8', sunC: [1.8, 1.42, 1.3], sky: [0.66, 0.58, 0.95], gnd: [0.4, 0.18, 0.22], fog: '#F3AEB8', fogK: 0.0095, stars: 0.05, dusk: 0, sunDir: nrm([0.5, 0.8, -0.5]) },
  dusk: { hor: '#9ED8FF', mid: '#2F6BFF', top: '#1B1450', ground: '#5A2A4E', sun: '#E4F6FF', sunC: [0.75, 1.15, 1.9], sky: [0.3, 0.34, 0.85], gnd: [0.3, 0.1, 0.24], fog: '#4A62C8', fogK: 0.012, stars: 1, dusk: 1, sunDir: nrm([-0.7, 0.52, -0.55]) },
  void: { hor: '#F27FB0', mid: '#7A3FC0', top: '#1D1050', ground: '#C8452E', sun: '#FFE9C4', sunC: [1.6, 1.42, 1.35], sky: [0.62, 0.5, 0.95], gnd: [0.45, 0.2, 0.4], fog: '#5A3FA0', fogK: 0.001, stars: 1, dusk: 1, sunDir: nrm([0.35, 0.62, 0.7]) },
  indoor: { hor: '#F7A8B8', mid: '#A98BDC', top: '#3A1E5C', ground: '#6A2A3E', sun: '#FFE9C4', sunC: [1.35, 1.1, 0.95], sky: [0.7, 0.58, 0.85], gnd: [0.5, 0.26, 0.32], fog: '#4A2352', fogK: 0.012, stars: 0.6, dusk: 0, sunDir: nrm([0.4, 0.82, 0.42]) },
};
const envs = {};
export function themeEnv(name) { return envs[name] || (envs[name] = envTexture(THEMES[name])); }

export function makeUniforms(themeName) {
  const t = THEMES[themeName];
  return {
    theme: t, themeName,
    u: {
      ...shared,
      uSpaceInv: { value: new THREE.Matrix4() }, uClip: { value: new THREE.Vector4() }, uClipOn: { value: 0 },
      uSun: { value: new THREE.Vector3(...t.sunDir) }, uSunC: { value: new THREE.Vector3(...t.sunC) }, uSkyC: { value: new THREE.Vector3(...t.sky) }, uGndC: { value: new THREE.Vector3(...t.gnd) },
      uFog: { value: new THREE.Vector3(...hex(t.fog)) }, uFogK: { value: t.fogK }, uLM: { value: blank }, uLMx: { value: new THREE.Vector4(1, 1, 0, 0) }, uLMon: { value: 0 }, uEnv: { value: themeEnv(themeName) }, uExp: { value: 1 },
    },
  };
}

const VERT = /* glsl */`
attribute vec4 aCol;
uniform mat4 uSpaceInv; uniform vec4 uClip; uniform float uClipOn; uniform float uTime; uniform float uTwos;
varying vec3 vL; varying vec3 vN; varying vec2 vU; varying vec4 vC; varying vec3 vV;
#ifdef K_WAVE
uniform sampler2D uNoise;
#endif
void main(){
  vec3 pp = position; vec3 nn = normal;
  #ifdef K_WAVE
    float wv = texture2D(uNoise, uv*K_WAVE.xy + vec2(0., uTime*K_WAVE.z)).r;
    pp += nn*(wv-.5)*K_WAVE.w;
  #endif
  vec4 lp = vec4(pp,1.);
  vC = vec4(aCol.rgb*aCol.rgb, aCol.a);
  #ifdef USE_INSTANCING
    lp = instanceMatrix*lp; nn = mat3(instanceMatrix)*nn;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC.rgb *= instanceColor;
  #endif
  vec4 w = modelMatrix*lp; vec4 l = uSpaceInv*w; vL = l.xyz;
  vN = mat3(uSpaceInv)*(mat3(modelMatrix)*nn);
  vV = (uSpaceInv*vec4(cameraPosition,1.)).xyz - vL;
  vU = uv;
  gl_Position = projectionMatrix*viewMatrix*w;
  if(uClipOn>.5) gl_Position.z = dot(uClip,w) - gl_Position.w;
  #ifdef K_SKY
    gl_Position.z = gl_Position.w*.999995;
  #endif
}`;

const FRAG = /* glsl */`
uniform float uTime; uniform vec3 uSun,uSunC,uSkyC,uGndC,uFog; uniform float uFogK; uniform sampler2D uClay,uNoise,uLM,uEnv,uRock,uSand; uniform vec4 uLMx; uniform float uLMon; uniform float uExp;
uniform vec4 uTint; uniform float uBump; uniform float uAlpha;
#ifdef K_MAP
uniform sampler2D uMap;
#endif
varying vec3 vL; varying vec3 vN; varying vec2 vU; varying vec4 vC; varying vec3 vV;
vec3 env(vec3 d, float b){ vec2 e = vec2(atan(d.z,d.x)*.15915494+.5, asin(clamp(d.y,-1.,1.))*.31830989+.5); vec3 c = texture2D(uEnv,e,b).rgb; return c*c; }
vec3 bump(vec3 N, vec3 t, float k){
  vec3 dp1=dFdx(vL), dp2=dFdy(vL); vec2 d1=dFdx(vU), d2=dFdy(vU);
  vec3 a=cross(dp2,N), b=cross(N,dp1); vec3 T=a*d1.x+b*d2.x, B=a*d1.y+b*d2.y;
  float m=max(dot(T,T),dot(B,B)); if(m<1e-12) return N; float inv=1./sqrt(m);
  return normalize(N + (T*t.x+B*t.y)*inv*k);
}
void main(){
  float dist=length(vV); vec3 V=vV/dist; vec3 N=normalize(vN);
  #ifndef K_FRONT
  if(!gl_FrontFacing) N=-N;
  #endif
  vec3 alb=vC.rgb*uTint.rgb; float gloss=min(vC.a,.5)*2.; float glow=max(vC.a-.5,0.)*2.;
  vec4 lm=vec4(0.,1.,0.,0.); vec3 col; float alpha=uAlpha;
  #ifdef K_MAP
    vec4 mp=texture2D(uMap,vU); alb*=mp.rgb;
    #ifdef K_CUT
      alpha*=mp.a;
    #endif
  #endif
  #ifdef K_UNLIT
    #ifdef K_VA
      alpha*=vC.a; col=alb;
    #else
      col=alb*(1.+glow);
    #endif
  #else
  if(uLMon>.5) lm=texture2D(uLM,(vL.xz+N.xz*.22)*uLMx.xy+uLMx.zw);
  float hs=lm.r*4.;
  float sh=uLMon>.5? 1.-smoothstep(vL.y+.08,vL.y+.95,hs) : 1.;
  float ao=mix(lm.g,1.,clamp(vL.y*.8,0.,1.)*step(.5,uLMon)); if(uLMon<.5) ao=1.;
  #ifdef K_METAL
    vec3 br=texture2D(uNoise,vU*vec2(.35,9.)).rgb; vec3 t4=texture2D(uClay,vU*.5).rgb;
    N=normalize(N+vec3((br.b-.5)*.05,(br.g-.5)*.34,(br.b-.5)*.05)+vec3(t4.xy-.5,0.)*.22);
    vec3 R=reflect(-V,N); vec3 e=env(R,1.2+br.g*1.5); float fr=pow(1.-max(dot(N,V),0.),4.);
    float nl=max(dot(N,uSun),0.)*sh; vec3 H=normalize(V+uSun); float sp=pow(max(dot(N,H),0.),60.);
    col=alb*(e*1.75*mix(.6,1.,ao)+uSkyC*.12+uSunC*nl*.2)+e*fr*.6+uSunC*sp*sh*1.1;
    col*=.82+.3*br.g;
    vec3 g0=normalize(vN); vec2 mp=mix(vL.xy,vL.zy,step(abs(g0.z),abs(g0.x))); float sc=texture2D(uRock,mp*vec2(.9,.12)).b; col*=.86+.3*sc;
    float ru=texture2D(uNoise,mp*.23).r+texture2D(uRock,mp*.5).b*.35-clamp(vL.y*.16,0.,.3); float rm=smoothstep(.62,.86,ru);
    col=mix(col,vec3(.36,.13,.055)*(uSkyC*.7+uSunC*(.25+nl*.6))*(.7+.6*sc),rm*.72);
  #elif defined(K_LAVA)
    vec2 q=vU*vec2(.5,.42)+vec2(0.,uTime*.055); vec4 n1=texture2D(uNoise,q); vec4 n2=texture2D(uNoise,q*2.3+vec2(n1.r*.22,uTime*.04));
    float crust=smoothstep(.42,.70,n1.r*.62+n2.b*.42); float edge=smoothstep(.0,.35,n2.b);
    float pulse=.92+.08*sin(uTime*1.7+vL.x*.7+vL.z*.6);
    vec3 hot=mix(vec3(1.,.55,.02)*1.35, vec3(1.,.10,.012), smoothstep(.12,.62,n1.r+n2.g*.22-.12));
    hot=mix(hot,vec3(1.,.80,.24)*1.4,smoothstep(.34,.12,n1.r)*.9);
    vec3 cr=mix(vec3(.10,.012,.018),vec3(.032,.008,.03),n2.a)*(1.2+max(dot(N,uSun),0.)*2.2*sh);
    col=mix(hot*pulse,cr,crust*mix(.55,1.,edge)*.93); col+=vec3(1.,.16,.0)*(1.-edge)*crust*.35;
  #elif defined(K_ICE)
    vec3 t4=texture2D(uClay,vU*.7).rgb; vec4 nz=texture2D(uNoise,vU*.6+vL.xy*.05);
    N=normalize(N+vec3(t4.x-.5,t4.y-.5,t4.x-.5)*.3);
    vec3 R=reflect(-V,N), F=refract(-V,N,.76); float fr=pow(1.-max(dot(N,V),0.),2.6);
    vec3 inner=env(F,2.5); float crack=smoothstep(.075,.0,nz.b)*smoothstep(.42,.75,nz.r)+pow(nz.a,5.)*.25; float deep=smoothstep(.2,.8,nz.r); float nl=dot(N,uSun)*.5+.5;
    col=alb*(inner*.85+uSkyC*.35+uSunC*nl*mix(.35,1.,sh)*.34)+env(R,1.)*(.10+fr*.85);
    col*=.72+.5*deep; col+=vec3(.55,.95,1.)*crack*.42+vec3(.2,.75,.95)*fr*.28;
    vec3 H=normalize(V+uSun); col+=uSunC*pow(max(dot(N,H),0.),90.)*sh*.9;
  #elif defined(K_WATER)
    vec2 q=vU*vec2(.55,.16); vec4 n1=texture2D(uNoise,q+vec2(uTime*.01,uTime*.21)); vec4 n2=texture2D(uNoise,q*vec2(2.6,1.7)+vec2(-uTime*.02,uTime*.46));
    float w=n1.r*.6+n2.g*.5; float streak=smoothstep(.62,.86,n2.r*.7+n1.a*.45);
    N=normalize(N+vec3((n1.g-.5)*.9,(n2.r-.5)*.7,(n1.g-.5)*.9)); float fr=pow(1.-max(dot(N,V),0.),2.2);
    float ca=pow(1.-abs(sin((n1.r+n2.b*.35)*9.+uTime*.7)),6.);
    vec3 deep=mix(vec3(.010,.16,.26),vec3(.05,.52,.55),w);
    col=deep*(uSkyC*.75+uSunC*(.25+.35*sh))+env(reflect(-V,N),1.5)*(.12+fr*.7)+vec3(.7,1.,.95)*ca*.18;
    float foam=streak*.7+smoothstep(.36,.0,vL.y+n2.r*.3)*.9+smoothstep(2.2,2.42,vL.y+n2.r*.2)*.6; foam=clamp(foam,0.,1.);
    col=mix(col,vec3(.86,1.,.98)*(uSkyC*.5+uSunC*.42),foam*.75); alpha*=clamp(.46+foam*.45+fr*.35,0.,.95);
  #elif defined(K_GLOWFX)
    col=alb; 
  #else
    vec4 t4=texture2D(uClay,vU); vec3 tn=vec3(t4.x-.502,t4.y-.502,0.)*2.;
    float cav=0.;
    #ifdef K_TERRA
      float up=smoothstep(.42,.66,abs(N.y)); float xd=step(abs(N.z),abs(N.x)); vec2 wuv=mix(vL.xy,vL.zy,xd);
      vec3 rk=texture2D(uRock,wuv*.31).rgb; vec3 sd=texture2D(uSand,vL.xz*.46).rgb; vec3 dt=mix(rk,sd,up); vec2 dn=(dt.xy-.5)*2.;
      vec3 Tw=mix(mix(vec3(1.,0.,0.),vec3(0.,0.,1.),xd),vec3(1.,0.,0.),up); vec3 Bw=mix(vec3(0.,1.,0.),vec3(0.,0.,1.),up);
      N=bump(N,tn,uBump*.5); N=normalize(N+(Tw*dn.x+Bw*dn.y)*mix(.6,.5,up));
      float strata=texture2D(uNoise,vec2((vL.x+vL.z)*.045,vL.y*.62)).r;
      alb*=mix(.72,1.26,dt.b); cav=smoothstep(.38,.10,dt.b)*(1.-up*.5); alb*=1.-cav*.4;
      alb=mix(alb,alb*vec3(.78,.62,.72),smoothstep(.45,.75,strata)*(1.-up)*.6);
      alb=mix(alb,alb*vec3(1.2,1.06,.84),smoothstep(.55,.2,strata)*(1.-up)*.32);
      alb=mix(alb,alb*vec3(1.16,1.04,.9),(1.-up)*smoothstep(.75,.0,vL.y)*sd.b*.5);
    #else
      N=bump(N,tn,uBump);
    #endif
    alb*=.80+.36*t4.z; alb=mix(alb,alb*alb*1.25+alb*.12,(1.-ao)*.55);
    float nl=dot(N,uSun); float wrap=smoothstep(-.22,1.,nl); wrap*=wrap*.35+.65; float lit=wrap*sh;
    vec3 hemi=mix(uGndC,uSkyC,N.y*.5+.5)*ao; float fr=pow(1.-max(dot(N,V),0.),3.);
    vec3 H=normalize(V+uSun); float pr=mix(1.,.6+.8*t4.z,t4.a); float sp=pow(max(dot(N,H),0.),mix(10.,46.,gloss))*(.05+gloss*.55)*pr*(1.-cav);
    col=alb*(hemi*1.05+uSunC*lit)+uSunC*sp*sh*(.4+lit)+alb*uSkyC*fr*.55+uSkyC*fr*.035;
    float lg=lm.b*(1.-.28*vL.y*step(0.,vL.y))*(.75+.25*max(0.,1.-N.y));
    col+=(alb+.05)*vec3(1.5,.42,.07)*max(lg,0.)*1.5;
    col+=(alb*.7+.1)*vec3(.06,.5,.62)*lm.a*(.7+lm.a*1.5);
    col=mix(col,vC.rgb*uTint.rgb*1.6,glow);
  #endif
  #ifndef K_LAVA
  if(uLMon>.5 && vL.y<-.04){ float d=clamp(-vL.y/3.6,0.,1.); col=mix(col,vec3(.013,.003,.03),d*(2.-d)*(1.-glow)); }
  #endif
  float f=1.-exp(-dist*uFogK*(1.+dist*uFogK)); 
  #ifdef K_LAVA
    f*=.5;
  #endif
  f*=1.-glow*.6; col=mix(col,uFog+uSunC*.16*pow(max(dot(-V,uSun),0.),5.),f*.92);
  #endif
  col*=uExp; col=col/(1.+max(max(col.r,max(col.g,col.b))-.82,0.)*.62);
  gl_FragColor=vec4(col,alpha);
  #include <colorspace_fragment>
}`;

const SKY = /* glsl */`
uniform vec3 cTop,cMid,cHor,cSun,cGnd; uniform vec3 uSun; uniform float uStars,uDusk,uTime; uniform sampler2D uNoise,uClay; varying vec3 vL;
varying vec3 vN; varying vec2 vU; varying vec4 vC; varying vec3 vV;
float disc(vec3 d, vec3 c, float r, out vec2 p){ vec3 x=normalize(cross(vec3(0.,1.,0.),c)), y=cross(c,x); p=vec2(dot(d,x),dot(d,y))/r; return dot(d,c)>0.? length(p):9.; }
vec3 moon(vec3 col, vec3 d, vec3 c, float r, vec3 tint, float nk){
  vec2 p; float l=disc(d,c,r,p); if(l>1.02) return col; float z=sqrt(max(0.,1.-l*l)); vec3 n=vec3(p,z);
  float cr=0.; for(int i=0;i<7;i++){ float fi=float(i)*nk; vec2 q=vec2(sin(fi*2.4+c.x*9.),cos(fi*3.7+c.x*5.))*.72*fract(fi*.37+.35); float rr=.11+.13*fract(fi*.61); float dd=length(p-q)/rr; cr+=smoothstep(1.,.75,dd)-smoothstep(1.25,1.,dd)*.45; } float lum=texture2D(uClay,p*.4*nk).b;
  float s=smoothstep(-.1,.9,dot(n,normalize(vec3(.6,.55,.5)))); vec3 m=tint*(.38+.75*s)*(1.-.26*cr)*(.75+.45*lum);
  return mix(col,mix(m,col,.18*(1.-uDusk)),smoothstep(1.02,.97,l));
}
void main(){
  vec3 d=normalize(vL); float h=d.y;
  vec3 col=h<.28? mix(cHor,cMid,smoothstep(-.02,.28,h)) : mix(cMid,cTop,smoothstep(.28,.95,h));
  float az=atan(d.z,d.x); float s=max(dot(d,uSun),0.);
  vec4 n=texture2D(uNoise,vec2(az*.478,h*1.9+uTime*.0006)); 
  float band=smoothstep(.5,.78,n.r)*smoothstep(.02,.14,h)*smoothstep(.62,.2,h); col=mix(col,mix(cHor,vec3(1.),.35),band*mix(.42,.16,uDusk));
  if(uStars>.01){ vec2 g=vec2(az*42.,asin(clamp(h,-1.,1.))*42.); vec2 id=floor(g), f=fract(g)-.5; float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
    float r2=fract(r*917.3); vec2 o=vec2(r2-.5,fract(r*331.7)-.5)*.6; float m=smoothstep(.09+.07*r2,.0,length((f-o)*vec2(max(cos(asin(clamp(h,-1.,1.))),.25),1.)))*step(.84,r); col+=vec3(.9,.95,1.)*m*uStars*smoothstep(.0,.3,h); }
  col+=cSun*(pow(s,900.)*2.+pow(s,60.)*.34+pow(s,7.)*.16);
  col=mix(col,cSun*1.05,smoothstep(.9988,.9991,dot(d,uSun)));
  col=moon(col,d,normalize(vec3(-.42,.50,-.76)),.092,vec3(.95,.80,.72),1.);
  col=moon(col,d,normalize(vec3(.30,.66,-.62)),.042,vec3(.80,.86,.92),1.7);
  { vec2 p; vec3 e=normalize(vec3(.58,.36,-.70)); float l=disc(d,e,.0052,p); col=mix(col,vec3(.10,.36,.95),smoothstep(1.2,.8,l)); col+=vec3(.2,.5,1.)*.35*smoothstep(4.,.8,l)*(.5+uDusk); }
  #ifdef K_VOID
    float v1=texture2D(uNoise,vec2(az*.32,h*.8+.3)).r, v2=texture2D(uNoise,vec2(az*.64+.4,h*1.7)).g; vec3 vc=mix(cTop*.55,cMid*.6,smoothstep(.35,.8,v1)); vc=mix(vc,cHor*.8,smoothstep(.55,.95,v1*.6+v2*.55)*.6); vec3 st=col-mix(cMid,cTop,smoothstep(.28,.95,h));
    vec2 g=vec2(az*42.,asin(clamp(h,-1.,1.))*42.), id=floor(g), f=fract(g)-.5; float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), r2=fract(r*917.3); vc+=vec3(1.,.96,.9)*smoothstep(.07+.09*r2,0.,length((f-vec2(r2-.5,fract(r*331.7)-.5)*.6)*vec2(max(cos(asin(clamp(h,-1.,1.))),.25),1.)))*step(.80,r);
    col=moon(vc,d,normalize(vec3(-.30,.36,-.80)),.085,vec3(.95,.80,.72),1.); col=moon(col,d,normalize(vec3(.52,.30,-.74)),.26,vec3(.92,.33,.20),1.3); { vec2 p; vec3 e=normalize(vec3(-.62,.16,-.70)); float l=disc(d,e,.02,p); col=mix(col,mix(vec3(.10,.36,.95),vec3(.2,.7,.35),step(.55,texture2D(uNoise,p*.3).r)),smoothstep(1.05,.95,l)); col+=vec3(.2,.5,1.)*.3*smoothstep(2.4,.9,l); }
    gl_FragColor=vec4(min(col,vec3(1.)),1.);
    #include <colorspace_fragment>
    return;
  #endif
  { float a0=atan(-.92,-.18); float da=abs(mod(az-a0+3.14159,6.28318)-3.14159); float rough=(texture2D(uNoise,vec2(az*1.3,.2)).r-.5)*.012;
    float o=.215*exp(-pow(da/.40,2.)*1.1); o=min(o,.176+.004*sin(az*60.)); o+=rough; float t=smoothstep(.003,-.003,h-o);
    vec3 mt=mix(cHor,mix(cGnd,cTop,.35),.50+.25*smoothstep(.0,.2,h)); mt*=1.+.25*(texture2D(uNoise,vec2(az*4.,h*2.)).r-.5); col=mix(col,mt,t*step(-.02,h)); }
  { float r=texture2D(uNoise,vec2(az*.955,.6)).r; float o=.045+.075*smoothstep(.42,.55,r)+.02*texture2D(uNoise,vec2(az*5.,.3)).g; float t=smoothstep(.0025,-.0025,h-o);
    vec3 mt=mix(cHor,cGnd,.62+.16*step(.5,fract(h*46.+r))); col=mix(col,mt,t); }
  if(h<.0) col=mix(col,cHor*.8,smoothstep(0.,-.05,h));
  gl_FragColor=vec4(min(col,vec3(1.)),1.);
  #include <colorspace_fragment>
}`;

// opts: kind metal|lava|ice|water|unlit, map, cut, transparent, side, bump, tint, wave
export function clayMaterial(U, o = {}) {
  const defines = {};
  if (o.kind === 'metal') defines.K_METAL = 1; if (o.kind === 'lava') defines.K_LAVA = 1; if (o.kind === 'ice') defines.K_ICE = 1;
  if (o.kind === 'water') defines.K_WATER = 1; if (o.kind === 'unlit') defines.K_UNLIT = 1;
  if (o.terra) defines.K_TERRA = 1; if (o.map) defines.K_MAP = 1; if (o.cut) defines.K_CUT = 1; if (o.va) defines.K_VA = 1; if (o.wave) defines.K_WAVE = `vec4(${o.wave.map(x => x.toFixed(4)).join(',')})`;
  if (o.side === undefined) defines.K_FRONT = 1;
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, defines, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? !o.transparent, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    polygonOffset: !!o.offset, polygonOffsetFactor: o.offset ? -2 : 0, polygonOffsetUnits: o.offset ? -2 : 0,
  });
  m.uniforms = { ...U.u, uTint: { value: new THREE.Vector4(...(o.tint || [1, 1, 1]), 1) }, uBump: { value: o.bump ?? 0.55 }, uAlpha: { value: o.alpha ?? 1 }, uMap: { value: o.map || null } };
  return m;
}
export function skyMaterial(U) {
  const t = U.theme, c = h => ({ value: new THREE.Vector3(...hex(h)) });
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SKY, defines: U.themeName === 'void' ? { K_SKY: 1, K_VOID: 1 } : { K_SKY: 1 }, side: THREE.BackSide, depthWrite: false });
  m.uniforms = { ...U.u, cTop: c(t.top), cMid: c(t.mid), cHor: c(t.hor), cSun: c(t.sun), cGnd: c(t.ground), uStars: { value: t.stars }, uDusk: { value: t.dusk } };
  return m;
}

// The wormhole: a slow spiral of slime green, ice blue and violet.
const SWIRL = /* glsl */`
uniform float uTime,uGo; uniform sampler2D uNoise; uniform vec4 uTint; varying vec3 vL; varying vec3 vN; varying vec2 vU; varying vec4 vC; varying vec3 vV;
void main(){
  vec3 col; float alpha=1.;
  #ifdef K_TUBE
    float a=vU.x, z=vU.y*3.-uTime*.32*uGo; vec4 n=texture2D(uNoise,vec2(a*2.,z*.5+a)); vec4 n2=texture2D(uNoise,vec2(a*3.-z*.3,z*.9));
    float b=smoothstep(.35,.7,n.r*.7+n2.g*.4); col=mix(vec3(.035,.008,.09),vec3(.13,.05,.42),n2.r); col=mix(col,vec3(.05,.45,.75),b*.75); col=mix(col,vec3(.20,.62,.10),smoothstep(.62,.95,n.r*.6+n2.b*.5)*.7);
    col=mix(col,vec3(.95,.5,.62),smoothstep(.7,.95,n2.a+n.g*.3)*.35); float end=smoothstep(.5,1.,vU.y); col=mix(col,vec3(.75,1.,.62),end*end*.9);
  #else
    vec2 p=vU*2.-1.; float r=length(p), a=atan(p.y,p.x)*.15915494; float tw=log(max(r,.02))*.55; vec4 n=texture2D(uNoise,vec2(a*2.+tw*2.-uTime*.10,tw-uTime*.09)); vec4 n2=texture2D(uNoise,vec2(a*3.+tw*3.-uTime*.13,tw*1.4-uTime*.12));
    float arm=smoothstep(.38,.72,n.r*.65+n2.g*.45); col=mix(vec3(.05,.012,.14),vec3(.06,.38,.78),arm); col=mix(col,vec3(.32,.92,.14),smoothstep(.6,.85,n.r*.55+n2.b*.55)); col=mix(col,vec3(.93,1.,.80),smoothstep(.34,.0,r)); col*=1.15-.35*r;
    if(r>1.) discard;
  #endif
  gl_FragColor=vec4(col*uTint.rgb,alpha);
  #include <colorspace_fragment>
}`;
export function swirlMaterial(U, tubeMode) {
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SWIRL, defines: tubeMode ? { K_TUBE: 1 } : {}, side: THREE.DoubleSide });
  m.uniforms = { ...U.u, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, uGo: { value: 1 } }; return m;
}

// Shader for stencil doorways: one pass marks the doorway, the next clears depth behind it.
export function portalMaterials() {
  const vs = 'uniform float uFar; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); if(uFar>.5) gl_Position.z=gl_Position.w; }';
  const fs = 'void main(){ gl_FragColor=vec4(0.,0.,0.,1.); }';
  const base = { vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide, colorWrite: false, stencilWrite: true, stencilRef: 1 };
  const mark = new THREE.ShaderMaterial({ ...base, uniforms: { uFar: { value: 0 } }, depthWrite: false, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  const clear = new THREE.ShaderMaterial({ ...base, uniforms: { uFar: { value: 1 } }, depthWrite: true, depthFunc: THREE.AlwaysDepth, stencilFunc: THREE.EqualStencilFunc });
  return { mark, clear };
}
export const lum = clamp;
