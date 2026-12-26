// Thermal camera view of a body. Heat per muscle = sets done / sets planned.
// Rendered at low resolution on purpose: that is how thermal cameras look, and it is cheap.
const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const fs = `precision highp float;
uniform vec2 res; uniform float time, yaw;
const float SHOULDERS=1., LEGS=1., CORE=.9, CHEST=.62, BACK=.6, ARMS=.3, HEAD=.7;

float ell(vec3 p, vec3 r){ float a=length(p/r), b=length(p/(r*r)); return a*(a-1.)/b; }
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba=b-a; float l2=dot(ba,ba), rr=r1-r2, a2=l2-rr*rr, il2=1./l2;
  vec3 pa=p-a; float y=dot(pa,ba), z=y-l2; vec3 xv=pa*l2-ba*y; float x2=dot(xv,xv), y2=y*y*l2, z2=z*z*l2;
  float k=sign(rr)*rr*rr*x2;
  if(sign(z)*a2*z2>k) return sqrt(x2+z2)*il2-r2;
  if(sign(y)*a2*y2<k) return sqrt(x2+y2)*il2-r1;
  return (sqrt(x2*a2*il2)+y*rr)*il2-r1;
}
vec2 un(vec2 a, vec2 b, float k){ float h=clamp(.5+.5*(b.x-a.x)/k,0.,1.); return vec2(mix(b.x,a.x,h)-k*h*(1.-h), mix(b.y,a.y,h)); }

vec2 body(vec3 p){
  vec3 q=vec3(abs(p.x),p.yz);
  vec2 d=vec2(ell(p-vec3(0,1.665,.015),vec3(.07,.1,.09)),HEAD);
  d=un(d,vec2(ell(p-vec3(0,1.605,.04),vec3(.055,.055,.058)),HEAD),.02);
  d=un(d,vec2(cone(p,vec3(0,1.45,-.015),vec3(0,1.58,.0),.06,.047),.72),.03);
  d=un(d,vec2(cone(q,vec3(.03,1.51,-.03),vec3(.15,1.44,-.025),.04,.05),SHOULDERS*.9),.05);
  d=un(d,vec2(ell(p-vec3(0,1.27,-.01),vec3(.16,.2,.108)),BACK),.05);
  d=un(d,vec2(cone(q,vec3(.125,1.32,-.03),vec3(.075,1.1,-.015),.082,.06),BACK),.05);
  d=un(d,vec2(ell(q-vec3(.079,1.335,.07),vec3(.094,.06,.042)),CHEST),.05);
  d=un(d,vec2(ell(p-vec3(0,1.08,.0),vec3(.118,.15,.085)),CORE),.06);
  d=un(d,vec2(ell(q-vec3(.034,1.13,.075),vec3(.034,.1,.024)),CORE),.02);
  d=un(d,vec2(ell(p-vec3(0,.94,-.005),vec3(.142,.1,.098)),LEGS*.9),.05);
  d=un(d,vec2(ell(q-vec3(.07,.91,-.065),vec3(.08,.09,.07)),LEGS),.04);
  // legs
  d=un(d,vec2(cone(q,vec3(.09,.88,.0),vec3(.135,.5,.01),.09,.052),LEGS),.035);
  d=un(d,vec2(ell(q-vec3(.118,.7,.035),vec3(.062,.17,.062)),LEGS),.03);
  d=un(d,vec2(cone(q,vec3(.135,.5,.005),vec3(.155,.1,-.02),.05,.032),LEGS*.88),.025);
  d=un(d,vec2(ell(q-vec3(.146,.36,-.03),vec3(.052,.12,.052)),LEGS*.95),.03);
  d=un(d,vec2(cone(q,vec3(.155,.05,-.035),vec3(.19,.03,.13),.04,.028),.6),.03);
  // arms
  vec2 a=vec2(cone(q,vec3(.225,1.36,-.005),vec3(.3,1.1,-.015),.05,.038),ARMS);
  a=un(a,vec2(ell(q-vec3(.255,1.235,.014),vec3(.046,.09,.05)),ARMS),.025);
  a=un(a,vec2(cone(q,vec3(.3,1.1,-.015),vec3(.355,.87,.03),.043,.026),ARMS),.02);
  a=un(a,vec2(cone(q,vec3(.36,.84,.035),vec3(.365,.765,.04),.032,.026),ARMS*1.1),.02);
  a=un(a,vec2(ell(q-vec3(.213,1.385,-.008),vec3(.074,.083,.076)),SHOULDERS),.045);
  return un(d,a,.022);
}
// The iron in the right hand stays cold
float iron(vec3 p){
  p-=vec3(-.367,.485,.04);
  float b=max(length(p)-.12,-(p.y+.1));
  vec3 h=p-vec3(0,.18,0);
  vec2 e=abs(h.xy)-vec2(.045,.045); float ring=length(max(e,0.))+min(max(e.x,e.y),0.)-.03;
  return min(b, length(vec2(ring,h.z))-.0165);
}
vec3 pal(float t){
  t=clamp(t,0.,1.);
  vec3 c=mix(vec3(.030,.012,.11),vec3(.17,.05,.52),smoothstep(0.,.2,t));
  c=mix(c,vec3(.58,.06,.60),smoothstep(.18,.4,t));
  c=mix(c,vec3(.95,.22,.20),smoothstep(.38,.6,t));
  c=mix(c,vec3(1.,.65,.10),smoothstep(.58,.8,t));
  return mix(c,vec3(1.,.97,.80),smoothstep(.78,1.,t));
}
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
float noise(vec3 p){ return sin(p.x*31.+sin(p.y*23.))*sin(p.y*27.+p.z*19.)*sin(p.z*29.+p.x*11.); }
void main(){
  vec2 uv=(gl_FragCoord.xy-vec2(.5*res.x,res.y))/res.y;
  float c=cos(yaw), s=sin(yaw); mat2 R=mat2(c,-s,s,c);
  vec3 ro=vec3(0,1.0,5.2), rd=normalize(vec3(uv.x*2.72,(uv.y+.35)*2.72,-5.2));
  float t=3.9, near=1.; vec2 h; float hit=0., m=0.;
  for(int i=0;i<72;i++){
    vec3 p=ro+rd*t; p.xz=R*p.xz;
    h=body(p); float k=iron(p);
    near=min(near,h.x);
    if(k<h.x){ if(k<.0015){hit=2.;break;} t+=k*.85; }
    else { if(h.x<.0015){hit=1.;m=h.y;break;} t+=h.x*.85; }
    if(t>6.8) break;
  }
  float temp=.045+.055*smoothstep(-1.,0.,uv.y);
  temp+=.2*exp(-max(near,0.)*17.);
  // warm footprints on the floor
  vec2 f=vec2(abs(uv.x)-.055,(uv.y+.712)*3.4); temp+=.3*exp(-dot(f,f)*330.)*(1.-step(.5,hit));
  if(hit>0.5){
    vec3 p=ro+rd*t; p.xz=R*p.xz; vec2 e=vec2(.002,0);
    vec3 rr=rd; rr.xz=R*rr.xz;
    if(hit<1.5){
      vec3 n=normalize(vec3(body(p+e.xyy).x-body(p-e.xyy).x,body(p+e.yxy).x-body(p-e.yxy).x,body(p+e.yyx).x-body(p-e.yyx).x));
      float f=clamp(dot(n,-rr),0.,1.);
      float ao=clamp(body(p+n*.045).x/.045,0.,1.);
      temp=m*mix(.5,1.,pow(f,.62))*mix(.8,1.,ao)+.028*noise(p*.8);
      temp=max(temp,.16+.12*f);
    } else {
      vec3 n=normalize(vec3(iron(p+e.xyy)-iron(p-e.xyy),iron(p+e.yxy)-iron(p-e.yxy),iron(p+e.yyx)-iron(p-e.yyx)));
      temp=.0+.13*pow(1.-clamp(dot(n,-rr),0.,1.),2.2);
    }
  }
  temp+=(hash(gl_FragCoord.xy+floor(time*12.))-.5)*.022;
  gl_FragColor=vec4(pal(temp),1.);
}`;

export function startHeat(canvas) {
  canvas.width = Math.round(canvas.clientWidth * 0.8);
  canvas.height = Math.round(canvas.clientHeight * 0.8);
  const gl = canvas.getContext('webgl', { antialias: false });
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);
  gl.uniform2f(u('res'), canvas.width, canvas.height);
  const time = u('time'), yaw = u('yaw');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  let last = 0;
  const loop = (now) => {
    // 30 frames per second are enough for a slow turn
    if (now - last > 32) {
      last = now;
      const t = still ? 0 : (now - t0) / 1000;
      gl.uniform1f(time, t);
      gl.uniform1f(yaw, 0.42 * Math.cos(t * 0.45));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!still) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
