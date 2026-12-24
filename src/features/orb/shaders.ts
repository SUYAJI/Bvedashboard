// GLSL for Blue's orb. The core is a sphere of slow fluid: warped noise wound around the vertical
// axis, with fine ribs that follow the flow. The ribbed shell adds the hairline rings on the glass.

/** 3D simplex noise by Ian McEwan and Stefan Gustavson (Ashima Arts), MIT licence. */
const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){
  float a=0.5;float f=0.0;
  for(int i=0;i<4;i++){f+=a*snoise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=0.5;}
  return f;
}`;

export const VERTEX = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  vPos=position;
  vec4 mv=modelViewMatrix*vec4(position,1.0);
  vNormal=normalize(normalMatrix*normal);
  vView=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}`;

export const CORE_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uWarmth;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
${SIMPLEX}
void main(){
  vec3 p=normalize(vPos);
  float t=uTime*(0.08+0.2*uEnergy);

  // Wind the fluid around the axis that faces the viewer, tighter toward the middle.
  float r=length(p.xy);
  float a=(1.0-r)*2.6+t*1.2;
  vec3 q=p;
  q.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xy;

  float w=fbm(q*1.3+vec3(0.0,0.0,t));
  float n=fbm(q*2.0+w*1.9+vec3(t*0.5,-t*0.3,0.0));
  float m=smoothstep(-0.12,0.72,n);

  // Fine ribs that follow the flow. They fade out wherever they would be thinner than a pixel.
  float phase=(w*4.0+n*1.4+r*2.0)*18.0;
  float thin=fwidth(phase);
  float ribs=smoothstep(0.93-thin*0.2,1.0,abs(sin(phase)))*(1.0-smoothstep(0.5,1.5,thin));

  vec3 deep=vec3(0.004,0.014,0.085);
  vec3 cobalt=vec3(0.03,0.16,0.86);
  vec3 cyan=vec3(0.20,0.74,1.0);
  vec3 white=vec3(0.88,0.97,1.0);
  vec3 amber=vec3(1.0,0.58,0.26);

  vec3 col=mix(deep,cobalt,smoothstep(0.1,0.6,m));
  col=mix(col,cyan,smoothstep(0.55,0.88,m));
  col=mix(col,white,smoothstep(0.9,1.0,m));
  col=mix(col,mix(col,amber,0.6),uWarmth*smoothstep(0.35,0.9,m));
  col+=ribs*mix(cyan,white,0.5)*0.42*smoothstep(0.3,0.75,m);

  // A bright heart, and darkness toward the limb, so the sphere reads as deep.
  float fres=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),2.0);
  col+=cyan*0.22*pow(1.0-r,3.0)*(0.5+uEnergy);
  col*=1.0-0.72*fres;
  col*=0.95+0.6*uEnergy;

  gl_FragColor=vec4(col,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const RIB_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  vec3 p=normalize(vPos);
  float fres=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),2.6);
  float lat=asin(clamp(p.y,-1.0,1.0));
  float lines=abs(sin(lat*36.0+uTime*0.2));
  lines=smoothstep(0.94,1.0,lines);
  float alpha=(lines*0.4*fres+0.16*pow(fres,4.0))*(0.7+0.5*uEnergy);
  gl_FragColor=vec4(vec3(0.5,0.74,1.0)*alpha,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
