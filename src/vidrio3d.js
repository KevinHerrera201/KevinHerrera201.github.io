import { WebGLRenderTarget, HalfFloatType, LinearMipmapLinearFilter, LinearFilter, OrthographicCamera, Scene, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';

// Ambiente de cada parada: tres tonos por cuadro, apagados a propósito.
const TONOS = [
  ['#C3CFDB', '#E4E9EE', '#A9B9CA'],
  ['#B4C2D0', '#DCE3E9', '#94A8BC'],
  ['#D2CABF', '#ECE7E0', '#B9AD9E'],
  ['#BCCBC6', '#E0E8E4', '#9DB1AA'],
  ['#26364B', '#4A5F78', '#17222F']
].map(t => t.map(h => new Vector3(...[1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2))));

const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

const fondoFs = `
uniform vec3 a,b,c;uniform float t;uniform float asp;varying vec2 vUv;
float m(vec2 p,vec2 q,float r){return smoothstep(r,0.,length(p-q));}
void main(){
  vec2 p=vec2(vUv.x*asp,vUv.y);
  vec3 k=mix(a,b,smoothstep(0.,1.,vUv.y)*.5);
  k=mix(k,b,m(p,vec2(asp*(.22+.05*sin(t*.21)),.86+.05*cos(t*.17)),.95)*.9);
  k=mix(k,c,m(p,vec2(asp*(.88+.04*cos(t*.15)),.12+.06*sin(t*.2)),.9)*.75);
  k=mix(k,c,m(p,vec2(asp*(.04+.04*sin(t*.12)),.06),.62)*.45);
  k=mix(k,b,m(p,vec2(asp*(.62+.05*cos(t*.19)),.5+.08*sin(t*.13)),.5)*.4);
  gl_FragColor=vec4(k,1.);
}`;

// Vidrio: formas por distancia con signo, unidas como líquido; el bisel desvía la luz y separa los colores.
const vidrioFs = `
uniform sampler2D tx;uniform vec2 res;uniform vec4 lente,gota,barra,tarj;uniform vec2 radios;uniform float pl,pb,pt,zoom,t,oscuro;uniform vec2 luz;varying vec2 vUv;
float caja(vec2 p,vec4 r,float k){vec2 q=abs(p-r.xy)-r.zw+k;return length(max(q,0.))+min(max(q.x,q.y),0.)-k;}
float une(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float fL(vec2 p){return une(caja(p,lente,min(lente.w,radios.x)),length(p-gota.xy)-gota.z,56.);}
float fB(vec2 p){return caja(p,barra,barra.w);}
float fT(vec2 p){return caja(p,tarj,radios.y);}
vec3 lee(vec2 p,float l){return textureLod(tx,vec2(p.x,res.y-p.y)/res,l).rgb;}
float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 borroso(vec2 p,float l,float r){vec3 s=vec3(0.);float g=azar(p)*6.283;for(int i=0;i<10;i++){float f=float(i)+.5;float an=g+f*2.39996;s+=lee(p+vec2(cos(an),sin(an))*sqrt(f/10.)*r,l);}return s/10.;}
vec3 brillo(vec3 k,vec2 n,float d,float fuerza){
  float fino=smoothstep(2.2,.2,abs(d+1.1)),ancho=exp(d/9.);
  float f1=pow(max(dot(n,luz),0.),1.6),f2=pow(max(dot(n,-luz),0.),2.4);
  k+=vec3(1.)*(fino*(f1*.95+f2*.6+.1)+ancho*(f1*.22+f2*.1))*fuerza;
  return k;
}
void main(){
  vec2 p=vec2(vUv.x,1.-vUv.y)*res;vec3 k=lee(p,0.);vec2 e=vec2(1.,0.);
  float dT=fT(p),dB=fB(p),dL=fL(p);
  k*=1.-pt*.2*exp(-max(fT(p-vec2(0.,20.)),0.)/34.)*step(0.,dT);
  if(dT<1.&&pt>.01){
    vec2 n=normalize(vec2(fT(p+e.xy)-fT(p-e.xy),fT(p+e.yx)-fT(p-e.yx))+1e-5);
    float b=clamp(1.+dT/34.,0.,1.);vec2 o=-n*b*b*b*46.;
    vec3 v=borroso(p+o,3.2,20.);
    v=mix(v,mix(vec3(1.),vec3(.012,.022,.04),oscuro),mix(.56,.84,oscuro));
    v=brillo(v,n,dT,.75);k=mix(k,v,smoothstep(1.,-1.,dT)*pt);
  }
  if(dB<1.&&pb>.01){
    vec2 n=normalize(vec2(fB(p+e.xy)-fB(p-e.xy),fB(p+e.yx)-fB(p-e.yx))+1e-5);
    float b=clamp(1.+dB/24.,0.,1.);
    vec3 v=borroso(p-n*b*b*b*38.,2.2,10.);v=mix(v,mix(vec3(1.),vec3(.012,.022,.04),oscuro),mix(.62,.72,oscuro));
    v=brillo(v,n,dB,.75);k=mix(k,v,smoothstep(1.,-1.,dB)*pb);
  }
  k*=1.-pl*.3*exp(-max(fL(p-vec2(0.,16.)),0.)/22.)*step(0.,dL);
  if(dL<1.&&pl>.01){
    vec2 n=normalize(vec2(fL(p+e.xy)-fL(p-e.xy),fL(p+e.yx)-fL(p-e.yx))+1e-5);
    float gr=clamp(radios.x*.62,14.,46.),b=clamp(1.+dL/gr,0.,1.),b3=b*b*b;vec2 q=lente.xy+(p-lente.xy)/zoom,o=-n*b3*gr*1.25;
    vec3 v=vec3(lee(q+o*.86,b*1.2).r,lee(q+o,b*1.2).g,lee(q+o*1.16,b*1.2).b);
    v=mix(v,vec3(1.),.05);v*=1.-b3*.16;
    v=brillo(v,n,dL,1.25);
    k=mix(k,v,smoothstep(1.,-1.,dL)*pl);
  }
  gl_FragColor=vec4(k+(azar(p+t)-.5)/200.,1.);
  #include <colorspace_fragment>
}`;

export function vidrio(r, movil) {
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1), plano = new PlaneGeometry(2, 2);
  const rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: movil ? 2 : 4, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  const fondo = new ShaderMaterial({ vertexShader: vs, fragmentShader: fondoFs, depthTest: false, depthWrite: false, uniforms: { a: { value: new Vector3() }, b: { value: new Vector3() }, c: { value: new Vector3() }, t: { value: 0 }, asp: { value: 1 } } });
  const mallaFondo = new Mesh(plano, fondo);
  mallaFondo.frustumCulled = false; mallaFondo.renderOrder = -1;
  const u = { tx: { value: rt.texture }, res: { value: new Vector2() }, lente: { value: new Vector4() }, gota: { value: new Vector4() }, barra: { value: new Vector4(-999, -999, 1, 1) }, tarj: { value: new Vector4(-999, -999, 1, 1) }, radios: { value: new Vector2(80, 34) }, pl: { value: 0 }, pb: { value: 0 }, pt: { value: 0 }, zoom: { value: 1.14 }, t: { value: 0 }, oscuro: { value: 0 }, luz: { value: new Vector2(-0.55, -0.83) } };
  const escena = new Scene();
  escena.add(new Mesh(plano, new ShaderMaterial({ vertexShader: vs, fragmentShader: vidrioFs, uniforms: u, depthTest: false, depthWrite: false })));
  escena.children[0].frustumCulled = false;
  return {
    u, mallaFondo,
    medir(w, h) { const d = r.getPixelRatio(); rt.setSize(Math.round(w * d), Math.round(h * d)); u.res.value.set(w, h); fondo.uniforms.asp.value = w / h; },
    tono(p, t) {
      const i = Math.min(TONOS.length - 2, Math.floor(p)), f = Math.min(1, Math.max(0, (p - i - 0.25) / 0.5)), s = f * f * (3 - 2 * f);
      ['a', 'b', 'c'].forEach((k, j) => fondo.uniforms[k].value.lerpVectors(TONOS[i][j], TONOS[i + 1][j], s));
      fondo.uniforms.t.value = t; u.t.value = t % 10;
      u.oscuro.value = i === 3 ? s : 0;
    },
    pintar(e, c) { r.setRenderTarget(rt); r.clear(); r.render(e, c); r.setRenderTarget(null); r.render(escena, cam); }
  };
}
