(function(){
'use strict';
var D=document,W=window,$=function(i){return D.getElementById(i);};
var RM=W.matchMedia&&W.matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Mars: living lava, heat haze and depth ---------- */
(function(){
  var cv=$('mars'),hero=$('hero');if(!cv||RM)return;
  var gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});if(!gl)return;
  var VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS='precision highp float;varying vec2 v;uniform sampler2D c,m;uniform vec4 k;uniform vec2 q;uniform float t;'+
  'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}'+
  'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
  'float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}'+
  'void main(){vec2 u=vec2(v.x,1.-v.y)*k.xy+k.zw;'+
  'float d=texture2D(m,u).b;d=texture2D(m,u-q*(d-.28)).b;vec2 w=u-q*(d-.28);'+
  'vec3 M=texture2D(m,w).rgb;'+
  'float pp=smoothstep(.52,1.,w.y);vec2 s=vec2(w.x*1.78,w.y*mix(1.,1.9,pp))*mix(38.,10.,pp);'+
  'float a=fb(s+vec2(t*.10,-t*.30)),b=fb(s*1.6+vec2(-t*.14,-t*.42)+a*2.2);'+
  'float L=smoothstep(.25,.75,M.r);'+
  'vec2 o=(vec2(a,b)-.5)*.007*L;o.x+=sin(w.y*190.+t*3.1)*.0006*smoothstep(.0,.2,1.-abs(w.y-.62)*4.)*(1.-L);'+
  'vec3 C=texture2D(c,w+o).rgb;'+
  'float f=smoothstep(.30,.68,b*.75+a*.35);vec3 hot=mix(vec3(.72,.09,.03),mix(vec3(1.,.36,.07),vec3(1.,.83,.25),smoothstep(.45,.95,f)),smoothstep(.05,.5,f));'+
  'C=mix(C,hot,L*.88);'+
  'float G=smoothstep(.2,.8,M.g);float z=.5+.5*sin((w.x*70.+w.y*110.)-t*2.);C=mix(C,mix(vec3(.30,.22,.95),vec3(.62,.86,1.),z),G*.75);'+
  'gl_FragColor=vec4(C,1.);}';
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;}
  var P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);
  if(!gl.getProgramParameter(P,gl.LINK_STATUS))return;gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.bindAttribLocation(P,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(P,'p'),2,gl.FLOAT,false,0,0);
  var U={};['c','m','k','q','t'].forEach(function(x){U[x]=gl.getUniformLocation(P,x);});gl.uniform1i(U.c,0);gl.uniform1i(U.m,1);
  var T=[gl.createTexture(),gl.createTexture()],ar=1,ready=false,mode='',on=true,raf=0,px=0,py=0,tx=0,ty=0,last=0,t0=performance.now();
  function up(i,img){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T[i]);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(e){gl.texParameteri(gl.TEXTURE_2D,e[0],e[1]);});}
  function load(){
    var land=innerWidth>=innerHeight,k=land?'l':'p';if(k===mode)return;mode=k;ready=false;
    var a=new Image(),b=new Image(),c=0;function ok(){if(++c<2||mode!==k)return;up(0,a);up(1,b);ar=a.naturalWidth/a.naturalHeight;ready=true;cv.classList.add('on');}
    a.onload=b.onload=ok;a.src='/images/mars/hero-'+(land?(innerWidth*Math.min(devicePixelRatio||1,1.5)>1250?'l-1600':'l-960'):'p-900')+'.webp';b.src='/images/mars/hero-'+k+'-map.webp';
  }
  function size(){var r=hero.getBoundingClientRect(),q=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(r.width*q);cv.height=Math.round(r.height*q);gl.viewport(0,0,cv.width,cv.height);load();}
  function draw(ts){
    raf=0;if(!on)return;raf=requestAnimationFrame(draw);if(!ready||ts-last<30)return;last=ts;
    px+=(tx-px)*.07;py+=(ty-py)*.07;
    var ca=cv.width/cv.height,sx=1,sy=1;if(ca>ar)sy=ar/ca;else sx=ca/ar;var z=.965;
    gl.uniform4f(U.k,sx*z,sy*z,(1-sx*z)/2,(1-sy*z)*(ca>ar?.8:1)-.004);gl.uniform2f(U.q,px*.022,py*.012);gl.uniform1f(U.t,(ts-t0)/1000%900);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  W.addEventListener('pointermove',function(e){if(e.pointerType==='mouse'){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;}},{passive:true});
  W.addEventListener('scroll',function(){if(innerWidth<innerHeight)ty=Math.min(1,scrollY/500);},{passive:true});
  var rs;W.addEventListener('resize',function(){clearTimeout(rs);rs=setTimeout(size,120);});
  cv.addEventListener('webglcontextlost',function(){on=false;cv.classList.remove('on');});
  new IntersectionObserver(function(e){on=e[0].isIntersecting;if(on&&!raf)raf=requestAnimationFrame(draw);}).observe(hero);
  size();
})();

/* ---------- clay machine runs while you can see it ---------- */
var mc=D.querySelector('.machine');
if(mc&&!RM)new IntersectionObserver(function(e){mc.classList.toggle('on',e[0].isIntersecting);}).observe(mc);

/* ---------- pick a job ---------- */
var JOBS=[
 ['Answering the same questions',['A visitor asks at 2 a.m.','A chatbot trained on your answers replies in your voice','You wake up to a name, a number and what they need']],
 ['Sorting and routing leads',['A form or email comes in','The agent saves it, scores it and sends it to the right person','You call the hot ones first']],
 ['Writing quotes',['A customer answers a few questions','Your pricing rules turn that into a draft quote','You check it, fix anything odd and hit send']],
 ['Chasing follow-ups',['A quote goes quiet for three days','The agent drafts a friendly nudge with the details filled in','You approve it, or it waits']],
 ['Booking appointments',['Someone wants a time','The agent offers open slots from your calendar','It lands on your calendar with their notes']],
 ['Posts and weekly reports',['You finish a job and snap a photo','The agent drafts the post and logs the numbers','Friday morning, one page tells you how the week went']]
];
var jb=D.querySelector('.jobs'),ch=D.querySelector('.chain ol'),hr=$('hrs'),cur=0;
if(jb&&ch&&hr){
  JOBS.forEach(function(j,i){var b=D.createElement('button');b.type='button';b.textContent=j[0];b.setAttribute('aria-pressed','false');b.addEventListener('click',function(){pick(i);});jb.appendChild(b);});
  var pick=function(i){cur=i;[].forEach.call(jb.children,function(b,k){b.setAttribute('aria-pressed',k===i?'true':'false');});ch.innerHTML='';JOBS[i][1].forEach(function(s){var l=D.createElement('li');l.textContent=s;ch.appendChild(l);});};
  var sum=function(){var h=+hr.value,y=h*52;$('hrsV').textContent=h;$('hrsOut').innerHTML='That&rsquo;s <b>'+y.toLocaleString('en-US')+' hours</b> a year, or '+(y/40).toFixed(y%40?1:0)+' forty-hour weeks. Some of it needs you. A lot of it doesn&rsquo;t.';};
  hr.addEventListener('input',sum);pick(0);sum();
}

/* ---------- links that fill in the form ---------- */
var auto='';
D.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('[data-want]');if(!a)return;
  var r=D.querySelector('.wants input[value="'+a.getAttribute('data-want')+'"]');if(r)r.checked=true;
  var m=$('tg-msg');if(!m)return;if(m.value&&m.value!==auto)return;auto=a.id!=='autoGo'?'':'I want to automate this: '+JOBS[cur][0].toLowerCase()+'. I spend about '+hr.value+' hours a week on it.';m.value=auto;
});
})();
