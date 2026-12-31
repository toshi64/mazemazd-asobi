/* すなば たからさがし。画面（HTML）を置いてから、遊びを動かす */
window.Asobi.mount(`<section id="screen-sand" hidden aria-label="すなば たからさがし">
  <canvas id="sd-c" aria-label="砂場。指でなぞって掘る"></canvas>
  <div id="sd-quest"><b id="sd-qt">ちょっと まってね</b><div id="sd-dots" aria-hidden="true"></div></div>
  <div id="sd-head">
    <button class="c-round-btn" id="sd-hint" type="button" aria-label="ヒント">💡</button>
    <button class="c-round-btn" id="sd-snd" type="button" aria-label="おと の オンオフ" aria-pressed="true">🔔</button>
  </div>
  <div id="sd-get" aria-hidden="true"></div>
  <div id="sd-say" role="status"></div>
  <button id="sd-next" type="button" hidden>つぎの すなばへ</button>
  <div id="sd-shelf" aria-label="みつけたもの"></div>
</section>`);

(function(){
"use strict";
/* ---------- すなば たからさがし ----------
   指で砂を掘って、埋まっている7つの物を全部見つける遊び。見えた物をタップすると取り出せる。失敗はない。
   ・砂は高さの升目で、WebGL2 で毎コマ計算する（GLSL の sim）。指は砂の表面に乗って、いちばん高い所から薄く削る
   ・埋まっている物は、式で書いた形（toy）を真上から写し取って、高さと色にする（bake）
   ・砂場は6種類、物は45種類。1つの砂場で、まだ見つけていない物を先に出す
   ・掘りやすさは BITE（1回で削る厚み）と RAD（指の太さ）で変える */

/* ---------- GPU で動かす計算 ---------- */
const GLSL={
  vs: `
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}
`,
  /* 砂の計算。x = 表面の高さ、y = 湿り気、z = いま動いている度合い、w = 下にある物の高さ */
  simv: `
uniform sampler2D S;
uniform vec2 ext;uniform vec4 fg[4],ob[8];uniform float rad,bite;uniform int nf;
flat out vec4 F[4];
float H(vec2 p){return textureLod(S,p/ext*.5+.5,0.).x;}
void main(){
  vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);
  for(int k=0;k<4;k++){
    F[k]=vec4(0);if(k>=nf)continue;
    // 指の先が、上から見て最初に砂に触れる所を探す
    vec2 s=fg[k].xy,q=s;float z=.09;for(int i=0;i<46;i++){q=s*(1.-z/DIST)-vec2(0,TILT*z);if(H(q)>=z)break;z-=.0135;}
    q=clamp(q,-ext+rad,ext-rad);
    // 指は、触れている砂のいちばん高い所に乗る。そこから薄く削るので、段差は角から取れていく
    float c=-9.,av=0.,cn=0.;
    for(int i=0;i<25;i++){
      float r=i==0?0.:.35+.30*float((i-1)/8),t=float(i)*.7854;vec2 g=q+rad*r*vec2(cos(t),sin(t));vec4 a=textureLod(S,g/ext*.5+.5,0.);
      if(a.w>FLOOR+.002&&a.x-a.w<.03)continue;                 // 見えているおもちゃには乗らない
      float hh=a.x-rad*.8*(1.-sqrt(1.-r*r));c=max(c,hh);av+=hh;cn+=1.;
    }
    if(cn<1.)c=H(q);else c=mix(c,av/cn,.5);     // 指の重みで、少しだけ低い方へ食い込む
    z=c-1.5*bite*mix(.6,1.,min(length(fg[k].zw),1.));
    // おもちゃの真下までは掘り抜かない
    for(int i=0;i<8;i++)if(ob[i].w>0.&&length(q-ob[i].xy)<ob[i].w*1.25+rad)z=max(z,ob[i].z-ob[i].w*.55);
    vec2 g=smoothstep(ext-.22,ext-rad,abs(q));
    F[k]=vec4(q,max(z,mix(BED-.095-.02*sin(q.x*31.)*sin(q.y*27.),-.30,max(g.x,g.y))),1);
  }
}
`,
  sim: `
uniform sampler2D S;
uniform vec2 ext,N;uniform vec4 fg[4];uniform float rad,cell,rnd,bite;uniform int nf,hop;
flat in vec4 F[4];
out vec4 o;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// 升 i から出ていく砂の量。出す側と受ける側が同じ式を使うので、崩れても砂の量は変わらない
// （指が押す砂だけは、外へかき出したことにして消す）
float over(vec4 a,ivec2 i,out vec2 m){    // 指に押しのけられる量と向き
  vec2 p=((vec2(i)+.5)/N*2.-1.)*ext;m=vec2(0);
  for(int k=0;k<nf;k++){
    vec2 q=(p-F[k].xy)/rad;float r=dot(q,q);
    if(r<1.){
      float z=F[k].z+rad*.8*(1.-sqrt(1.-r));
      if(a.w>FLOOR+.002&&a.x-a.w<.06)z=a.w;   // 物の上に薄く残った砂は、表面に沿って払う
      float e=a.x-max(z,a.w);
      if(e>0.){m=normalize(fg[k].zw*.9+q+1e-4);return e;}
    }
  }
  return 0.;
}
float push(vec4 a,float e,vec2 m,vec4 b,vec2 d){
  if(e<=0.||b.w>a.x+.012)return 0.;
  float c=max(dot(d,m),0.);return min(e,bite*mix(1.5,.75,smoothstep(-.03,-.20,a.x)))*.45*c*c;   // 一度に動かせる量には限りがある。表面はさらっと、深い所は重い
}
float slide(vec4 a,ivec2 i,float e,vec4 b,float l){
  float s=a.x-a.w,df=a.x-b.x;if(e>0.||s<=0.||df<=.08*l*cell)return 0.;
  float t=mix(.86,1.5,a.y)*(.86+.28*hash(vec2(i)))*(1.-.20*a.z)+2.3*smoothstep(-.05,-.30,b.x)*smoothstep(BED+.03,BED+.16,a.x);   // 深い所の湿った砂は、切り立ったまま残る。底はさらさら
  if(a.w>FLOOR+.002)t*=mix(.12,1.,smoothstep(.012,.05,s));       // つるつるした物の上では滑り落ちる
  return min(.11*max(0.,df-t*l*cell),s*.11);
}
void main(){
  ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(N)-1;
  vec4 a=texelFetch(S,i,0);float in_=0.,out_=0.,wi=0.;vec2 ma,mb;
  bool near=false;vec2 p=((vec2(i)+.5)/N*2.-1.)*ext;for(int k=0;k<nf;k++)near=near||distance(p,F[k].xy)<rad+float(hop)*cell*1.6;   // 指から遠い所は、崩れるだけ
  float ea=near?over(a,i,ma):0.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    if(x==0&&y==0)continue;
    ivec2 c=ivec2(x,y),j=i+c;float l=length(vec2(c));
    if(all(greaterThanEqual(j,ivec2(0)))&&all(lessThanEqual(j,m))){
      vec4 b=texelFetch(S,j,0);
      if(a.x>b.x)out_+=slide(a,i,ea,b,l);
      else if(b.x>a.x){float f=slide(b,j,near?over(b,j,mb):0.,a,l);in_+=f;wi+=f*b.y;}
    }
    // 指が押す砂は、外へかき出したことにして消す（まわりに積むと、掘っても掘っても埋まる）
    j=i+c*hop;
    if(near&&all(greaterThanEqual(j,ivec2(0)))&&all(lessThanEqual(j,m))){
      vec4 b=texelFetch(S,j,0);vec2 d=vec2(c)/l;out_+=push(a,ea,ma,b,d);
    }
  }
  float h=a.x-out_+in_,w=a.y;
  w=max(w,smoothstep(-.02,-.12,h)*.95*clamp(out_/.0015,0.,1.));
  if(in_>1e-6)w=mix(w,wi/in_,clamp(in_/.006,0.,1.));
  w=max(0.,w-(hash(vec2(i)+rnd)<.06?.001:0.));
  float bed=BED+.012*(sin(p.x*37.+3.*sin(p.y*19.))+sin(p.y*43.+2.*sin(p.x*23.)));
  if(h<bed&&ea<=0.)h+=(bed-h)*.0009*(.5+hash(vec2(i)));   // 底は、掘ったそばから砂が戻る
  if(h>.075)h-=(h-.075)*.07;
  // 物の上の薄い砂は、指でこすると払い落ち、ごく薄い分は自然に落ちる
  if(a.w>FLOOR+.002&&h>a.w){float c=h-a.w;h-=c*(ea>0.&&c<.09?.12:c<.040?.014:0.);}
  if(any(lessThan(i,ivec2(2)))||any(greaterThan(i,m-2)))h=min(h,.0);
  o=vec4(max(h,a.w),w,max(a.z*.9,clamp((in_+out_)/.0009,0.,1.)),a.w);
}
`,
  /* はじめの砂、物を抜いたあとの穴 */
  reb: `
uniform sampler2D S,A,B;uniform vec2 ext,N;uniform int fresh;uniform float seed;
out vec4 o;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
  vec2 uv=gl_FragCoord.xy/N,p=(uv*2.-1.)*ext+seed;
  float t=texture(B,uv).x;vec4 s=texelFetch(S,ivec2(gl_FragCoord.xy),0);
  if(fresh==1){
    float h=(noise(p*3.)-.5)*.030+(noise(p*8.)-.5)*.014+(noise(p*26.)-.5)*.006+(noise(p*70.)-.5)*.003;
    o=vec4(max(h,t),.0,0,t);return;
  }
  vec4 a=texture(A,uv);float h=s.x;
  if(a.x>FLOOR+.002&&t<=FLOOR+.002)h=max(a.y,FLOOR)+max(s.x-s.w,0.);
  o=vec4(max(h,t),h<s.x-.01?.8:s.y,h<s.x-.01?1.:s.z,t);
}
`,
  /* おもちゃの形 */
  toy: `
uniform int kind;
float el(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-4);}
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xy)-r+e,abs(p.z)-h+e);return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 fold(vec2 p,float n){float c=6.2831853/n,a=atan(p.y,p.x+1e-6);a=abs(mod(a+c*.5,c)-c*.5);return length(p)*vec2(cos(a),sin(a));}
float star(vec2 p,float r,float q){vec2 k=fold(p,5.),a=vec2(r,0),b=q*vec2(cos(.62832),sin(.62832)),e=b-a;return dot(k-a,normalize(vec2(e.y,-e.x)));}
void add(inout vec2 a,float d,float m){if(d<a.x)a=vec2(d,m);}
float rc(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(r,s,t);}   // 先が細くなる棒
float tor(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float hx(vec3 p,vec2 lean,float r,float h){p.xy-=lean*p.z;float k=fold(p.xy,6.).x;return max(max(k-r,k*.75+p.z*.66-h*.66),-p.z-.4)*.8;}
vec2 map2(vec3 p){
  vec2 r=vec2(1e3,0);vec3 q=vec3(abs(p.x),p.yz),y=vec3(p.x,abs(p.y),p.z);
  if(kind==10){            // ロケット
    vec2 k=fold(p.zy,3.);
    add(r,max(el(p-vec3(.02,0,0),vec3(.95,.36,.36)),-p.x-.62),16.);
    add(r,length(p-vec3(.22,0,.29))-.13,17.);
    add(r,bx(vec3(p.x+.62+(k.x-.4)*.5,k.x-.40,k.y),vec3(.20,.24,.045),.03),18.);
    add(r,cyl(vec3(p.yz,p.x+.66),.20,.10,.02),19.);
  }else if(kind==11){      // きかんしゃ
    add(r,cyl(vec3(p.y,p.z-.02,p.x-.22),.30,.52,.05),20.);
    add(r,bx(p-vec3(-.50,0,.14),vec3(.30,.36,.42),.05),21.);
    add(r,bx(p-vec3(-.50,0,.60),vec3(.38,.44,.06),.04),20.);
    add(r,min(cyl(p-vec3(.50,0,.42),.09,.18,.02),cyl(p-vec3(.50,0,.60),.14,.05,.02)),19.);
    add(r,el(p-vec3(.08,0,.32),vec3(.13)),22.);
    add(r,bx(p-vec3(0,0,-.30),vec3(.84,.34,.08),.03),21.);
    float w=p.x-.52*clamp(floor(p.x/.52+.5),-1.,1.);
    add(r,cyl(vec3(w,p.z+.36,y.y-.38),.21,.07,.03),22.);add(r,cyl(vec3(w,p.z+.36,y.y-.44),.08,.04,.02),21.);
  }else if(kind==12){      // ロボット
    add(r,bx(p-vec3(0,.52,0),vec3(.38,.27,.27),.07),23.);
    add(r,bx(p-vec3(0,-.08,0),vec3(.44,.31,.29),.07),20.);
    add(r,min(cap(q,vec3(.52,.10,0),vec3(.68,-.26,.10),.10),cap(p,vec3(0,.75,0),vec3(0,.92,0),.035)),23.);
    add(r,bx(q-vec3(.21,-.60,.02),vec3(.15,.24,.18),.05),23.);
    add(r,min(length(q-vec3(.16,.58,.26))-.095,length(p-vec3(0,.96,0))-.08),22.);
    add(r,min(length(q-vec3(.16,.58,.34))-.04,bx(p-vec3(0,.38,.26),vec3(.17,.03,.03),.01)),24.);
    add(r,length(p-vec3(0,-.02,.27))-.11,21.);
  }else if(kind==13){      // くまさん
    float b=el(p-vec3(0,.36,.02),vec3(.46,.42,.38));
    b=smin(b,length(q-vec3(.35,.72,0))-.17,.05);b=smin(b,el(p-vec3(0,-.30,-.02),vec3(.46,.50,.36)),.08);
    b=smin(b,cap(q,vec3(.38,-.05,.08),vec3(.64,-.24,.20),.14),.05);b=smin(b,cap(q,vec3(.26,-.62,.05),vec3(.42,-.76,.18),.18),.05);
    add(r,b,25.);add(r,min(el(p-vec3(0,.26,.33),vec3(.21,.16,.13)),el(p-vec3(0,-.30,.20),vec3(.27,.30,.17))),26.);
    add(r,min(el(p-vec3(0,.33,.45),vec3(.08,.06,.05)),length(q-vec3(.17,.45,.35))-.055),24.);
  }else if(kind==14){      // ひこうき
    add(r,el(p,vec3(.92,.21,.21)),21.);
    add(r,min(bx(p-vec3(.12,0,-.02),vec3(.21,.90,.045),.04),min(bx(p-vec3(-.74,0,.04),vec3(.13,.36,.035),.03),bx(p-vec3(-.76,0,.20),vec3(.12,.035,.20),.03))),22.);
    add(r,el(p-vec3(.30,0,.15),vec3(.23,.13,.14)),17.);add(r,min(bx(p-vec3(.94,0,0),vec3(.025,.05,.30),.02),length(p-vec3(.94,0,0))-.07),24.);
  }else if(kind==15||kind==16){   // にんじん、だいこん
    float c=kind==15?.27:.31,d=rc(p,vec3(-.92,0,0),vec3(.40,0,0),.03,c);
    if(kind==15)d-=.010*sin(p.x*34.+2.*sin(p.y*9.));
    add(r,d*.85,kind==15?27.:28.);
    float l=rc(y,vec3(.60,0,.02),vec3(.98,.20,.12),.045,.085);l=min(l,rc(p,vec3(.60,0,.02),vec3(1.02,0,.18),.045,.09));
    l-=.02*sin(p.x*40.)*sin(p.y*40.)*step(.68,p.x);add(r,l*.75,29.);
  }else if(kind==17){      // トマト
    float a=atan(p.y,p.x+1e-5),l=length(p.xy);
    add(r,(el(p,vec3(.80,.80,.64))+.030*(1.-abs(cos(a*2.5)))*smoothstep(.05,.5,l))*.8,30.);
    add(r,max(star(p.xy,.44,.12),abs(p.z-.66+l*l*.45)-.035)*.7,29.);add(r,cap(p,vec3(0,0,.6),vec3(.05,0,.84),.05),29.);
  }else if(kind==18){      // なす
    add(r,smin(el(p-vec3(-.36,0,0),vec3(.54,.42,.42)),rc(p,vec3(-.2,0,0),vec3(.42,0,0),.36,.24),.2),31.);
    add(r,smin(max(el(p-vec3(.46,0,0),vec3(.26,.29,.29)),-p.x+.36+.06*sin(atan(p.y,p.z)*5.)),cap(p,vec3(.6,0,0),vec3(.94,0,.06),.06),.08),29.);
  }else if(kind==19){      // とうもろこし
    float a=atan(p.y,p.z);add(r,(el(p-vec3(.12,0,0),vec3(.84,.30,.30))-.018*cos(a*12.)*cos(p.x*34.))*.8,32.);
    add(r,min(max(el(y-vec3(-.48,.18,-.02),vec3(.60,.17,.27)),-el(y-vec3(-.40,.08,.10),vec3(.55,.14,.24))),cap(p,vec3(-.8,0,0),vec3(-1.,0,0),.09))*.8,29.);
  }else if(kind==20){      // じゃがいも
    float d=smin(el(p,vec3(.82,.56,.46)),el(p-vec3(.26,.14,.04),vec3(.52,.50,.44)),.2);
    d+=.025*smoothstep(.75,1.,sin(p.x*7.+1.)*sin(p.y*8.+p.z*5.));add(r,d*.8,33.);
  }else if(kind==21){      // かぼちゃ
    float a=atan(p.y,p.x+1e-5),l=length(p.xy);
    add(r,(el(p,vec3(.84,.84,.60))+.10*(1.-abs(cos(a*4.)))*smoothstep(.0,.6,l)+.10*smoothstep(.35,.0,l))*.65,34.);
    add(r,rc(p,vec3(0,0,.44),vec3(.10,.04,.80),.13,.08),29.);
  }else if(kind==22){      // きのこ
    add(r,max(el(p-vec3(0,0,.10),vec3(.78,.78,.56)),-p.z+.06),35.);add(r,rc(p,vec3(0,0,-.55),vec3(0,0,.1),.30,.22),36.);
  }else if(kind==23){      // おうかん
    vec2 k=fold(p.xy,5.);float l=length(p.xy),a=atan(k.y,k.x)/.62832,t=.42-.42*a;
    add(r,max(abs(l-.70)-.045,max(p.z-t,-p.z-.36))*.6,12.);
    add(r,min(length(vec3(k-vec2(.70,0),p.z-.47))-.085,tor(p+vec3(0,0,.34),.71,.06)),12.);
    add(r,el(vec3(k-vec2(.74,0),p.z+.08),vec3(.08,.12,.12)),37.);
  }else if(kind==24){      // ゆびわ
    add(r,tor(p+vec3(0,.18,0),.58,.10),12.);
    vec3 g=abs(p-vec3(0,.60,0));add(r,max((g.x+g.y+g.z)*.577-.24,max(g.x,max(g.y,g.z))-.31),37.);
  }else if(kind==25){      // たからばこ
    float d=min(bx(p-vec3(0,0,-.20),vec3(.80,.50,.30),.04),max(cyl(vec3(p.y,p.z-.10,p.x),.50,.80,.03),.10-p.z));
    add(r,max(d,-(abs(p.z-.10)-.018)),38.);
    float b=min(abs(q.x-.76),abs(q.x-.30))-.06;add(r,max(d-.03,b),12.);
    add(r,bx(p-vec3(0,-.52,.06),vec3(.13,.05,.15),.03),12.);
  }else if(kind==26){      // きんの さかずき
    float l=length(p.xz);vec3 c=vec3(p.x,(p.y-.34)*.75,p.z);
    float d=max(abs(length(c)-.44)-.045,p.y-.72);d=smin(d,cap(p,vec3(0,-.15,0),vec3(0,-.70,0),.075),.10);
    d=smin(d,cyl(vec3(p.xz,p.y+.76),.38,.05,.03),.12);d=min(d,length(p-vec3(0,-.36,0))-.14);add(r,d*.8,12.);
    float a=atan(p.z,p.x+1e-5);a=mod(a+.3927,.7854)-.3927;add(r,el(vec3(l*cos(a)-.48,p.y-.30,l*sin(a)),vec3(.05,.10,.10)),37.);
  }else if(kind==27){      // こばん
    float e=length(p.xy/vec2(.58,.92)),d=max((e-1.)*.58,abs(p.z)-.085);
    d=max(d,-max(max(e-.84,abs(sin(p.y*17.))*.06-.018),.068-abs(p.z)));add(r,d*.7,12.);
  }else if(kind==28){      // かに
    add(r,el(p-vec3(0,-.05,0),vec3(.58,.42,.30)),39.);float d=9.;
    for(int i=0;i<3;i++){float t=float(i);vec3 a=vec3(.46,-.10-.12*t,0),b=vec3(.82-.06*t,-.02-.26*t,.10),c=vec3(.98-.12*t,-.22-.30*t,-.10);d=min(d,min(cap(q,a,b,.055),rc(q,b,c,.05,.025)));}
    d=min(d,cap(q,vec3(.44,.18,0),vec3(.72,.42,.05),.075));
    d=min(d,max(el(q-vec3(.66,.68,.05),vec3(.21,.29,.14)),-bx(q-vec3(.60,.90,.05),vec3(.045,.22,.3),.02)));
    d=min(d,cap(q,vec3(.16,.26,.10),vec3(.18,.44,.24),.04));add(r,d,39.);add(r,length(q-vec3(.18,.48,.28))-.085,24.);
  }else if(kind==29){      // さかな
    add(r,el(p-vec3(.10,0,0),vec3(.72,.44,.24)),40.);
    add(r,max(max(abs(p.y)+p.x*.9+.36,abs(p.z)-.05),-p.x-.98+.25*cos(p.y*3.))*.7,40.);
    add(r,min(el(p-vec3(.05,.42,0),vec3(.34,.17,.05)),el(p-vec3(-.02,-.40,0),vec3(.22,.16,.05))),40.);
    add(r,length(vec3(p.x-.54,p.y-.10,abs(p.z)-.15))-.085,41.);add(r,length(vec3(p.x-.56,p.y-.10,abs(p.z)-.21))-.05,24.);
  }else if(kind==30){      // まきがい
    float d=9.,x=-.42,w=.50;for(int i=0;i<7;i++){d=smin(d,el(p-vec3(x,.04*sin(float(i)*3.),0),vec3(w*.62,w,w)),.03);x+=w*.62;w*=.70;}
    add(r,max(d,-el(p-vec3(-.62,-.22,.34),vec3(.30,.20,.26)))*.8,42.);
  }else if(kind==31){      // たこ
    vec3 c=p-vec3(0,-.22,-.12);vec2 k=fold(c.xy,8.);float l=length(c.xy);
    float d=rc(vec3(k.x,k.y,c.z-.10*sin(l*7.)),vec3(.2,0,0),vec3(.82,0,0),.17,.06);
    add(r,smin(d*.8,el(p-vec3(0,.22,.10),vec3(.50,.54,.44)),.10),30.);
    add(r,length(q-vec3(.18,.10,.46))-.11,41.);add(r,length(q-vec3(.17,.09,.55))-.055,24.);add(r,tor(p-vec3(0,-.10,.44),.07,.04),36.);
  }else if(kind==32){      // いかり
    float d=min(cap(p,vec3(0,-.72,0),vec3(0,.58,0),.085),tor(p-vec3(0,.74,0),.15,.055));
    d=min(d,cap(q,vec3(0,.40,0),vec3(.36,.40,0),.07));
    d=min(d,max(tor(p-vec3(0,-.08,0),.64,.085),p.y+.22));d=min(d,rc(q,vec3(.62,-.28,0),vec3(.66,-.02,0),.17,.02));add(r,d,43.);
  }else if(kind==33){      // ビン
    float d=smin(cyl(vec3(p.xz,p.y+.36),.35,.52,.10),cyl(vec3(p.xz,p.y-.44),.12,.32,.02),.22);
    add(r,min(d,tor(p.xzy-vec3(0,0,.70),.12,.04)),44.);add(r,cyl(vec3(p.xz,p.y-.82),.10,.10,.03),36.);
    add(r,cyl(vec3(p.xz,p.y+.38),.357,.22,.01),45.);
  }else if(kind==34){      // アンモナイト
    p*=1.38;float l=length(p.xy)+1e-4,a=atan(p.y,p.x)/6.2831853,n=clamp(floor(log(l/.74)/log(.50)-a+.5),0.,4.),R=.74*pow(.50,n+a);
    float d=length(vec2(l-R,p.z))-R*(.335-.022*cos(a*6.2831853*22.));
    add(r,min(d,el(p,vec3(.42,.42,.09)))*.44,46.);
  }else if(kind==35){      // きょうりゅうの たまご
    float c=1.+.22*p.x;add(r,el(vec3(p.x,p.yz*c),vec3(.86,.62,.62))*.8,47.);
  }else if(kind==36){      // すいしょう
    float d=hx(p,vec2(0),.26,.92);d=min(d,hx(p-vec3(.34,.10,0),vec2(.42,.1),.18,.60));d=min(d,hx(p-vec3(-.30,.20,0),vec2(-.40,.25),.19,.66));
    d=min(d,hx(p-vec3(.02,-.36,0),vec2(.05,-.45),.17,.50));add(r,d,48.);add(r,(el(p-vec3(0,0,-.32),vec3(.74,.66,.26))-.02*sin(p.x*13.)*sin(p.y*12.))*.8,49.);
  }else if(kind==37){      // きょうりゅうの がいこつ
    vec3 c=vec3(p.xy,abs(p.z));
    float d=smin(el(p-vec3(-.36,.18,0),vec3(.48,.42,.30)),bx(p-vec3(.32,.12,0),vec3(.56,.19,.19),.10),.18);
    d=max(d,-(length(c-vec3(-.22,.26,.30))-.17));d=max(d,-(length(c-vec3(.66,.20,.20))-.07));d=max(d,-(length(c-vec3(-.60,.22,.28))-.12));
    float j=smin(rc(p,vec3(-.50,-.12,0),vec3(-.36,-.46,0),.12,.09),cap(p,vec3(-.36,-.46,0),vec3(.72,-.36,0),.095),.08);
    float x=p.x-.13*clamp(floor(p.x/.13+.5),0.,6.);
    d=min(d,min(j,min(rc(vec3(x,c.yz),vec3(0,-.02,.12),vec3(0,-.20,.13),.055,.012),rc(vec3(x,c.yz),vec3(0,-.36,.04),vec3(0,-.23,.05),.045,.012))));add(r,d*.85,14.);
  }else if(kind==38){      // きれいな いし
    add(r,(el(p,vec3(.80,.62,.42))+.03*sin(p.x*4.+1.)*sin(p.y*5.))*.85,49.);
  }else if(kind==39){      // きょうりゅうの つめ
    vec2 c=p.xy-vec2(-.05,-.42);float a=clamp(atan(c.y,c.x),.10,2.7),w=mix(.03,.27,pow((a-.10)/2.6,.7));
    add(r,(length(vec3(c-.80*vec2(cos(a),sin(a)),p.z))-w)*.7,50.);
  }else if(kind==40){      // くつ
    add(r,bx(p-vec3(0,0,-.32),vec3(.90,.35,.09),.08),41.);
    float d=smin(el(p-vec3(.42,0,-.12),vec3(.48,.33,.27)),bx(p-vec3(-.42,0,.06),vec3(.42,.30,.36),.16),.22);
    add(r,max(d,-el(p-vec3(-.46,0,.50),vec3(.30,.19,.42))),20.);
    float x=p.x-.02-.14*clamp(floor((p.x-.02)/.14+.5),0.,2.);add(r,cap(vec3(x,y.y,p.z+.46*(p.x-.02)),vec3(0,0,.285),vec3(0,.17,.215),.035),41.);
  }else if(kind==41){      // スプーン
    float d=max(el(p-vec3(.62,0,0),vec3(.36,.26,.13)),-el(p-vec3(.62,0,.09),vec3(.32,.22,.13)));
    add(r,smin(d,el(vec3(p.x+.34,p.y,p.z-.03),vec3(.64,.07+.05*smoothstep(-.3,-.95,p.x),.045)),.06)*.7,51.);
  }else if(kind==42){      // サングラス
    vec3 c=q-vec3(.44,0,0);add(r,min(tor(vec3(c.x,c.y*1.12,c.z),.33,.065),min(cap(q,vec3(0,.10,0),vec3(.14,.10,0),.05),cap(q,vec3(.76,.12,0),vec3(.90,.16,-.10),.06)))*.9,21.);
    add(r,cyl(vec3(c.x,c.y*1.12,c.z),.32,.025,.01)*.9,24.);
  }else if(kind==43){      // でんきゅう
    add(r,smin(length(p-vec3(0,.26,0))-.54,cyl(vec3(p.xz,p.y+.30),.24,.20,.03),.22),52.);
    add(r,(cyl(vec3(p.xz,p.y+.66),.235,.20,.05)-.014*sin(p.y*44.))*.8,51.);add(r,length(p-vec3(0,-.86,0))-.11,24.);
  }else{                   // マグカップ
    float l=length(p.xy);add(r,min(max(cyl(p,.52,.56,.05),-cyl(p-vec3(0,0,.14),.44,.58,.05)),tor(p.xzy-vec3(.56,.0,0),.28,.075)),53.);
  }
  return r;
}
vec2 map(vec3 p){
  vec2 r=vec2(1e3,0);
  if(kind==0){
    vec3 q=vec3(p.x,abs(p.y),p.z);
    float b=bx(p-vec3(0,0,-.08),vec3(.98,.46,.21),.14);
    b=smin(b,bx(p-vec3(-.12,0,.22),vec3(.50,.38,.24),.15),.08);
    b=max(b,-(length((vec3(abs(p.x)-.56,q.y-.5,p.z+.24))*vec3(1,.6,1))-.27));
    add(r,b,1.);
    vec3 w=vec3(abs(p.x)-.56,q.y-.42,p.z+.24);
    add(r,cyl(w.xzy,.23,.10,.04),2.);add(r,cyl((w-vec3(0,.07,0)).xzy,.12,.05,.02),3.);
    add(r,length(p-vec3(.93,sign(p.y)*.28,-.02))-.10,4.);
  }else if(kind==1){
    vec3 q=vec3(p.x,abs(p.y),p.z);
    float b=el(p-vec3(-.1,0,-.05),vec3(.78,.56,.46));
    b=smin(b,el(p-vec3(-.78,0,.2),vec3(.24,.2,.16)),.25);
    b=smin(b,length(p-vec3(.42,0,.52))-.37,.16);
    b=smin(b,el(q-vec3(-.2,.5,.05),vec3(.42,.13,.24)),.05);
    add(r,b,5.);
    add(r,min(el(p-vec3(.82,0,.50),vec3(.22,.20,.065)),el(p-vec3(.78,0,.42),vec3(.17,.15,.05))),6.);
    add(r,length(q-vec3(.67,.19,.64))-.075,7.);
  }else if(kind==2)add(r,length(p)-.85,8.);
  else if(kind==3){
    vec3 a=abs(p),n=step(a.yzx,a)*step(a.zxy,a);
    add(r,bx(p,vec3(.62),.13),9.);
  }else if(kind==4){
    vec2 k=fold(p.xy,5.);float t=clamp(k.x/.98,0.,1.);
    float d=length(vec3(k.x-t*.98,k.y,p.z*1.35))-mix(.30,.10,t);
    d=smin(d,el(p,vec3(.38,.38,.24)),.12)-.012*sin(k.x*26.)*sin(k.y*30.);
    add(r,d*.75,10.);
  }else if(kind==5){
    float a=atan(p.x,p.y+.82),l=length(p.xy+vec2(0,.82));
    float d=el(p-vec3(0,.02,-.08),vec3(.90,.82,.46));
    d-=.035*cos(a*24.)*smoothstep(.15,.9,l);
    d=max(d,-(el(p-vec3(0,.02,-.16),vec3(.82,.74,.42))));d=max(d,-p.z-.08);
    add(r,d*.7,11.);add(r,bx(p-vec3(0,-.72,-.02),vec3(.34,.13,.07),.05),11.);
  }else if(kind==6){
    float d=cyl(p,.85,.10,.03),z=abs(p.z);
    d=max(d,-max(length(p.xy)-.72,.065-z));
    d=min(d,max(star(p.xy,.56,.24),z-.095));add(r,d*.8,12.);
  }else if(kind==7){
    vec2 k=fold(p.xy+vec2(.58,0),4.);
    float d=length(vec2(length(p.xy+vec2(.58,0))-.29,p.z))-.095;
    d=smin(d,cap(p,vec3(-.27,0,0),vec3(.92,0,0),.082),.06);
    d=min(d,bx(p-vec3(.80,-.19,0),vec3(.075,.17,.055),.02));
    d=min(d,bx(p-vec3(.56,-.15,0),vec3(.065,.13,.055),.02));
    d=min(d,length(vec2(length(p.yz)-.09,p.x+.18))-.045);add(r,d,13.);
  }else if(kind==8){
    vec3 q=vec3(abs(p.x),abs(p.y),p.z);
    add(r,smin(cap(q,vec3(0),vec3(.65,0,0),.155),length(q-vec3(.76,.19,0))-.235,.16),14.);
  }else if(kind>9)r=map2(p);
  else{
    vec2 k=fold(p.xy,8.);
    float d=max(k.x*.62+p.z*.78-.60,k.x*.80-p.z*.60-.56);
    vec2 j=fold(mat2(.92388,.38268,-.38268,.92388)*p.xy,8.);
    d=max(d,max(j.x*.80+p.z*.60-.665,max(p.z-.36,k.x-.86)));add(r,d,15.);
  }
  return r;
}
vec3 nrm(vec3 p){vec2 e=vec2(.004,-.004);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float dotp(vec2 u,vec2 c){return smoothstep(.02,-.02,length(u-c)-.115);}
vec3 paint1(float m,vec3 p){
  if(m<1.5){
    if(p.z>.17&&p.z<.36&&(abs(p.x+.12)<.36||abs(p.y)<.28))return vec3(.03,.07,.11);
    return abs(abs(p.y)-.13)<.055?vec3(.95,.9,.8):vec3(.78,.025,.02);
  }
  if(m<2.5)return vec3(.025);
  if(m<3.5)return vec3(.7);
  if(m<4.5)return vec3(1.,.85,.4);
  if(m<5.5)return vec3(.98,.62,.02);
  if(m<6.5)return vec3(.95,.20,.01);
  if(m<7.5)return length(p-vec3(.74,sign(p.y)*.2,.69))<.035?vec3(1):vec3(.01);
  if(m<8.5){
    if(abs(p.z)>.80)return vec3(.93);
    int i=int(floor((atan(p.y,p.x)+3.14159)/1.0472));
    return i==0?vec3(.85,.03,.03):i==2?vec3(.02,.22,.75):i==4?vec3(1.,.62,.02):vec3(.93);
  }
  if(m<9.5){
    vec3 a=abs(p);vec2 u;int n;
    if(a.z>a.x&&a.z>a.y){u=p.xy;n=p.z>0.?5:2;}else if(a.x>a.y){u=p.yz;n=p.x>0.?1:6;}else{u=p.xz;n=p.y>0.?3:4;}
    float d=0.;const float g=.29;
    if(n==1)return mix(vec3(.93,.91,.86),vec3(.8,.02,.02),smoothstep(.02,-.02,length(u)-.17));
    if(n==3||n==5)d+=dotp(u,vec2(0));
    if(n>1)d+=dotp(u,vec2(g))+dotp(u,vec2(-g));
    if(n>3)d+=dotp(u,vec2(g,-g))+dotp(u,vec2(-g,g));
    if(n==6)d+=dotp(u,vec2(g,0))+dotp(u,vec2(-g,0));
    return mix(vec3(.93,.91,.86),vec3(.03,.04,.12),min(d,1.));
  }
  if(m<10.5){vec2 k=fold(p.xy,5.);float s=smoothstep(.5,.9,sin(k.x*26.)*sin(k.y*30.+1.6));return mix(vec3(.85,.20,.04),vec3(1.,.62,.30),max(s,smoothstep(.05,.0,k.y)*.6));}
  if(m<11.5){float l=length(p.xy+vec2(0,.82));return mix(vec3(.93,.72,.60),vec3(.80,.24,.22),.5+.5*sin(l*17.))*(.85+.15*cos(atan(p.x,p.y+.82)*24.));}
  if(m<12.5)return vec3(1.,.55,.09);
  if(m<13.5)return vec3(.95,.48,.10);
  if(m<14.5)return vec3(.88,.80,.62);
  vec2 k=fold(p.xy,8.),j=fold(mat2(.92388,.38268,-.38268,.92388)*p.xy,8.);
  float h=fract(sin(dot(floor(vec2(k.x*4.5-k.y*3.,j.x*5.+j.y*4.)),vec2(12.9,78.2)))*43758.5);
  return mix(vec3(.0,.08,.50),vec3(.12,.62,1.),h)*(p.z>.33?1.15:.9);
}
float cell2(vec2 p,float n){vec2 i=floor(p*n),f=fract(p*n)-.5;vec2 h=fract(sin(vec2(dot(i,vec2(12.9,78.2)),dot(i,vec2(39.3,11.1))))*43758.5)-.5;return length(f-h*.5);}
vec4 paint(float m,vec3 p){            // 色と、素材の種類
  int i=int(m+.5);
  if(i==10||i==11||i==14)return vec4(paint1(m,p),3);
  if(i==12||i==13)return vec4(paint1(m,p),1);
  if(i<15)return vec4(paint1(m,p),0);
  if(i==15)return vec4(paint1(m,p),2);
  if(i==16)return vec4(p.x>.46?vec3(.85,.05,.03):abs(p.x+.18)<.05?vec3(.05,.18,.6):vec3(.92),0);
  if(i==17)return vec4(.03,.28,.62,0);
  if(i==18)return vec4(.85,.05,.03,0);
  if(i==19)return vec4(.16,.17,.20,0);
  if(i==20)return vec4(.03,.20,.72,0);
  if(i==21)return vec4(.82,.05,.03,0);
  if(i==22)return vec4(1.,.62,.03,0);
  if(i==23)return vec4(.48,.60,.68,0);
  if(i==24)return vec4(.012,.012,.016,0);
  if(i==25)return vec4(vec3(.42,.19,.06)*(.85+.3*fract(sin(dot(floor(p*46.),vec3(12.9,78.2,37.7)))*43758.5)),3);
  if(i==26)return vec4(.80,.58,.34,3);
  if(i==27)return vec4(vec3(1.,.27,.02)*(1.-.35*smoothstep(.8,1.,sin(p.x*34.+2.*sin(p.y*9.)))),0);
  if(i==28)return vec4(mix(vec3(.93,.92,.86),vec3(.45,.68,.18),smoothstep(.18,.5,p.x)),0);
  if(i==29)return vec4(vec3(.10,.38,.05)*(.8+.4*sin(p.x*30.+p.y*22.)*.5),3);
  if(i==30)return vec4(.85,.045,.025,0);
  if(i==31)return vec4(.055,.012,.10,0);
  if(i==32)return vec4(1.,.66,.05,0);
  if(i==33)return vec4(mix(vec3(.62,.42,.20),vec3(.34,.21,.09),smoothstep(.22,.05,cell2(p.xy+p.z,3.3))),3);
  if(i==34)return vec4(mix(vec3(.72,.20,.01),vec3(1.,.40,.03),abs(cos(atan(p.y,p.x+1e-5)*4.))),0);
  if(i==35){float d=min(length(p.xy)-.20,length(vec2(abs(p.x)-.42,abs(p.y)-.30))-.13);d=min(d,min(length(p.xy-vec2(0,.58)),length(p.xy+vec2(0,.58)))-.10);return vec4(mix(vec3(.95,.92,.85),vec3(.80,.03,.02),smoothstep(-.01,.02,d)),0);}
  if(i==36)return vec4(.85,.72,.50,3);
  if(i==37)return vec4(.85,.02,.05,2);
  if(i==38)return vec4(vec3(.34,.13,.035)*(.75+.5*fract(sin(floor(p.z*7.)*12.9+floor(p.x*2.2)*4.)*437.5))*smoothstep(-.02,.06,abs(fract(p.z*7.)-.5)*.5),0);
  if(i==39)return vec4(mix(vec3(.90,.13,.02),vec3(1.,.55,.25),smoothstep(-.05,-.25,p.z)),0);
  if(i==40){float b=min(abs(p.x-.30),min(abs(p.x+.16),abs(p.x+.62)));return vec4(b<.075?vec3(.95):b<.11?vec3(.02):vec3(1.,.27,.01),0);}
  if(i==41)return vec4(.93,.92,.88,0);
  if(i==42)return vec4(mix(vec3(.93,.80,.62),vec3(.62,.26,.12),smoothstep(-.2,.6,sin(p.x*22.+atan(p.y,p.z)))),0);
  if(i==43)return vec4(.30,.40,.52,1);
  if(i==44)return vec4(.03,.36,.20,0);
  if(i==45)return vec4(abs(p.x)<.05&&abs(p.y+.38)<.14?vec3(.75,.10,.05):vec3(.92,.86,.68),3);
  if(i==46)return vec4(mix(vec3(.30,.17,.09),vec3(.72,.52,.32),.5+.5*cos(atan(p.y,p.x)*22.)),0);
  if(i==47)return vec4(mix(vec3(.16,.34,.28),vec3(.80,.82,.62),smoothstep(.22,.34,cell2(p.xy+p.z*.6,4.2))),3);
  if(i==48)return vec4(mix(vec3(.30,.05,.75),vec3(.72,.42,1.),smoothstep(-.1,.8,p.z)),2);
  if(i==49)return vec4(mix(vec3(.30,.33,.36),vec3(.62,.62,.58),smoothstep(.3,.8,.5+.5*sin(p.x*5.+p.y*9.+3.*sin(p.y*4.)))),0);
  if(i==50)return vec4(mix(vec3(.10,.07,.05),vec3(.45,.32,.18),smoothstep(.3,-.7,p.x)),0);
  if(i==51)return vec4(.72,.76,.82,1);
  if(i==52)return vec4(1.,.82,.30,0);
  float l=length(p.xy);return vec4(l>.49&&abs(p.z)<.16?vec3(.05,.35,.75):vec3(.93,.91,.86),0);
}
`,
  lit: `
const vec3 L=vec3(-.6090,.4568,.6484);
vec3 env(vec3 r){float s=max(dot(r,L),0.);return mix(vec3(.50,.38,.24),mix(vec3(.85,.92,1.),vec3(.25,.48,.85),clamp(r.z,0.,1.)),smoothstep(-.15,.25,r.z+r.y*.4))+vec3(1.,.9,.7)*(pow(s,40.)*2.+pow(s,6.)*.25);}
// 素材: 0 = つやのあるもの、1 = 金属、2 = 宝石、3 = つやのないもの
vec3 toyLit(vec3 c,vec3 n,vec3 v,int k,float sh,float ao){
  float d=max(dot(n,L),0.)*sh;vec3 r=reflect(-v,n);float fr=pow(1.-max(dot(n,v),0.),5.);
  vec3 sp=vec3(1.,.95,.85)*pow(max(dot(normalize(L+v),n),0.),k==3?18.:90.)*sh;
  if(k==1){vec3 e=env(r);e=mix(vec3(dot(e,vec3(.3,.5,.2))),e,.25)*vec3(1.12,1.,.80);return c*(e*(.40+.60*sh)*1.45*ao+.25*d)+c*sp*1.8;}
  if(k==2){
    vec3 q=refract(-v,n,.6);float g=.5+.5*sin(dot(q,vec3(17.,23.,11.))+dot(n,vec3(9.,5.,13.)));
    return c*(.25+1.5*g*g)*(.45+.55*sh)*ao+mix(c,vec3(1),.45)*pow(g,8.)*.9*sh+env(r)*(.10+.7*fr)*ao+sp*1.5;
  }
  float gl=k==3?.07:.30;
  return c*(vec3(2.3,2.05,1.65)*d+vec3(.50,.60,.75)*ao*(.6+.4*n.z)+vec3(.20,.14,.07)*ao)+sp*gl*2.2+env(r)*(.03+.5*fr)*gl*2.*ao;
}
vec3 tone(vec3 c){c*=.72;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`,
  /* 埋める物を真上から写し取る。高さ(上・下)、向き、色 */
  bake: `
uniform vec2 ext,M2;uniform vec3 pos;uniform float sc;uniform mat3 rot;uniform float slot;
layout(location=0) out vec4 a;layout(location=1) out vec4 b;
void main(){
  vec2 p=((gl_FragCoord.xy/M2)*2.-1.)*ext-pos.xy;
  vec3 o=rot*vec3(p/sc,1.6),d=rot*vec3(0,0,-1);float t=0.,m=0.;bool hit=false;
  for(int i=0;i<110;i++){vec2 h=map(o+d*t);if(h.x<.002){hit=true;m=h.y;break;}t+=h.x*.75;if(t>3.2)break;}
  if(!hit)discard;
  vec3 q=o+d*t,n=transpose(rot)*nrm(q),o2=rot*vec3(p/sc,-1.6);float u=0.;
  for(int i=0;i<70;i++){float h=map(o2-d*u).x;if(h<.003)break;u+=h*.8;}
  a=vec4(max(pos.z+(1.6-t)*sc,FLOOR+.004),pos.z+(-1.6+u)*sc,n.xy);
  vec4 c=paint(m,q);b=vec4(sqrt(c.rgb),(slot+8.*c.a+1.)/64.);
}
`,
  /* 何割見えているか */
  expo: `
uniform sampler2D S,C;uniform vec2 ext;uniform vec4 ob[8];
out vec4 o;
void main(){
  int k=int(gl_FragCoord.x);float n=0.,e=0.;
  for(int y=0;y<14;y++)for(int x=0;x<14;x++){
    vec2 u=(ob[k].xy+(vec2(x,y)/13.*2.-1.)*ob[k].z)/ext*.5+.5;
    ivec2 z=textureSize(C,0);
    int id=int(texelFetch(C,clamp(ivec2(u*vec2(z)),ivec2(0),z-1),0).a*64.+.5)-1;
    if(id>=0&&(id&7)==k){n+=1.;vec4 s=texture(S,u);if(s.x-s.w<.008)e+=1.;}
  }
  o=vec4(n>0.?e/n:0.,0,0,1);
}
`,
  /* 画面 */
  fs: `
uniform sampler2D S,A,C;
uniform vec2 R,ext,N;uniform float cell;uniform vec4 sand;
out vec4 o;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec2 U(vec2 p){return p/ext*.5+.5;}
vec2 W(vec2 s,float z){return s*(1.-z/DIST)-vec2(0,TILT*z);}   // 画面の点を、高さ z の面に下ろす
float surf(vec2 p){vec2 u=U(p);return max(textureLod(S,u,0.).x,textureLod(A,u,0.).x);}
float cub(vec2 p){
  vec2 x=U(p)*N-.5,f=fract(x);x-=f;vec2 f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
  vec2 g0=w0+w1,g1=w2+w3,a=(x-.5+w1/g0)/N,b=(x+1.5+w3/g1)/N;
  return g0.y*(g0.x*textureLod(S,a,0.).x+g1.x*textureLod(S,vec2(b.x,a.y),0.).x)+g1.y*(g0.x*textureLod(S,vec2(a.x,b.y),0.).x+g1.x*textureLod(S,b,0.).x);
}
void main(){
  float mr=min(R.x,R.y);vec2 s=(gl_FragCoord.xy-.5*R)/mr;
  // 少し手前から見下ろす
  float z=.17,dz=.026;vec2 q=s;
  for(int i=0;i<36;i++){q=W(s,z);if(surf(q)>=z)break;z-=dz;}
  float lo=z,hi=z+dz;for(int i=0;i<5;i++){float m=.5*(lo+hi);if(surf(W(s,m))>=m)lo=m;else hi=m;}
  z=lo;q=W(s,z);float dp=clamp(-z/.6,0.,1.);
  vec2 u=U(q);vec4 st=texture(S,u),a=texture(A,u);
  // 砂粒。高さごとに別の粒なので、掘ると新しい粒が出てくる
  float G=min(560.,mr/2.3);vec2 g=q*G,gi=floor(g),gf=g-gi,id=vec2(0),go=vec2(0);float md=9.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=vec2(x,y),h=hash3(vec3(gi+c,7.)).xy,d=c+h-gf;float l=dot(d,d);if(l<md){md=l;id=gi+c;go=d;}}
  float ly=floor(st.x*G*.55+hash(id)*7.);
  vec3 r=hash3(vec3(id,ly+40.)),r2=hash3(vec3(id.yx+9.,ly+11.));
  float film=st.x-a.x;
  bool toy=a.x>FLOOR+.002&&film<.0012+.0060*r.x*r.x;
  float e=cell*1.1;
  vec2 gr=vec2(cub(q+vec2(e,0))-cub(q-vec2(e,0)),cub(q+vec2(0,e))-cub(q-vec2(0,e)))/(2.*e);
  // 影と、くぼみの暗さ
  float sh=1.,j=hash(gl_FragCoord.xy);
  vec3 p0=vec3(q,z+.003);
  for(int i=0;i<22;i++){float t=.004+.0125*(float(i)+j)*(1.+float(i)*(.05+.11*dp));vec3 p=p0+L*t;if(p.z>.17)break;sh=min(sh,1.+(p.z-surf(p.xy))/(t*.10+.002));if(sh<=0.)break;}
  sh=smoothstep(0.,1.,clamp(sh,0.,1.));
  float ao=0.;for(int i=0;i<10;i++){float t=float(i)*2.399+j*.6,l=(.012+.0085*float(i))*(1.+1.6*dp);ao+=max(0.,surf(q+l*vec2(cos(t),sin(t)))-z)/(l+.02);}
  ao=max(1./(1.+ao*.16),.46);
  vec3 v=normalize(vec3(-s/DIST-vec2(0,TILT),1)),col;
  if(toy){
    vec4 c=texture(C,u);int k=max(int(texelFetch(C,ivec2(u*vec2(textureSize(C,0))),0).a*64.+.5)-1,0)>>3;
    vec3 n=vec3(a.zw,sqrt(max(0.,1.-dot(a.zw,a.zw))));
    vec3 al=c.rgb*c.rgb;
    al=mix(al,sand.rgb*.9,.16*noise(q*55.)*smoothstep(.2,.9,n.z));   // うっすら砂ぼこり
    col=toyLit(al,normalize(n),v,k,sh,max(ao,.5));
  }else{
    // 深い所ほど湿って暗く、ところどころに地層の筋
    float lay=z+.018*noise(q*7.)+.006*noise(q*31.);
    float w=clamp(max(st.y,smoothstep(-.05,-.42,lay)),0.,1.)*(1.-.30*dp);
    vec3 al=sand.rgb*(.90+.20*noise(q*5.));
    al*=1.-.30*smoothstep(.55,.9,noise(vec2(lay*34.,3.)))*smoothstep(-.03,-.08,z);
    al=mix(al,al*vec3(.80,.86,1.),smoothstep(-.34,-.5,lay));
    al*=.72+.56*r.y;
    al=mix(al,vec3(.90,.83,.72),step(.90,r.z)*sand.a);
    al=mix(al,vec3(.13,.085,.06),step(r.z,.055)*.85);
    al=mix(al,vec3(.62,.27,.10),step(.95,r2.x)*.6);
    al*=mix(vec3(1.),vec3(.40,.34,.30),w);
    vec3 gn=vec3(-go*1.25+(r2.yz-.5)*.75,1.);
    vec3 n=normalize(vec3(-gr,1.)+vec3(gn.xy*mix(.62,.38,w),0.));
    vec3 n0=normalize(vec3(-gr,1.));
    float d=max(dot(n,L),0.)*smoothstep(-.05,.25,dot(n0,L))*sh;
    float gap=mix(1.,.62,smoothstep(.10,.55,md));
    col=al*(vec3(2.25,1.88,1.38)*d+vec3(.26,.34,.47)*ao*(.55+.45*n0.z)+vec3(.20,.12,.05)*ao*ao)*gap;
    // きらっと光る粒、湿った砂のつや
    vec3 f=normalize(vec3(r.xy-.5,.55));
    col+=vec3(1.,.95,.85)*pow(max(dot(reflect(-v,f),L),0.),60.)*step(.80,r2.y)*1.6*sh*(1.-w*.5);
    col+=vec3(.8,.85,.9)*pow(max(dot(n,normalize(L+v)),0.),24.)*w*.22*sh;
  }
  col*=1.-.10*dot(s,s);
  o=vec4(tone(col),1);
}
`,
  /* 取り出したおもちゃ */
  show: `
uniform vec4 box;uniform mat3 rot;
out vec4 o;
void main(){
  vec2 s=(gl_FragCoord.xy-box.xy)/box.z*2.-1.;
  vec3 e=vec3(0,0,5.),w=normalize(vec3(s*1.25,-5.));
  vec3 ro=rot*e,rd=rot*w;float t=3.4,m=0.,cl=9.;bool hit=false;
  for(int i=0;i<90;i++){vec2 h=map(ro+rd*t);cl=min(cl,h.x);if(h.x<.002){hit=true;m=h.y;break;}t+=h.x*.8;if(t>6.6)break;}
  if(!hit){float a=smoothstep(3.2/box.z,0.,cl)*.8;o=vec4(vec3(.12,.07,.03)*a,a);return;}
  vec3 p=ro+rd*t,n=nrm(p),nw=transpose(rot)*n;
  float ao=clamp(.35+.65*map(p+n*.22).x/.22,0.,1.),sh=1.;vec3 l=rot*L;
  float q=.05;for(int i=0;i<18;i++){float h=map(p+n*.01+l*q).x;sh=min(sh,9.*h/q);q+=clamp(h,.03,.2);if(sh<.01||q>2.)break;}
  vec4 c=paint(m,p);o=vec4(tone(toyLit(c.rgb,nw,-w,int(c.a+.5),clamp(sh,0.,1.),ao)),1);
}
`,
  ptv: `
layout(location=0) in vec4 p;layout(location=1) in vec4 c;uniform vec2 asp;uniform float px;out vec4 k;
void main(){gl_Position=vec4(p.xy*asp,0,1);gl_PointSize=p.z*px;k=c;}
`,
  ptf: `
in vec4 k;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float a=k.a>1.5?clamp(.035/(abs(q.x*q.y)+.02)-length(q)*.9,0.,1.)*(k.a-2.):smoothstep(1.,.6,length(q))*k.a;o=vec4(k.rgb*a,a);}
`
};

/* 選択画面のカードの絵 */
const CARD=`<svg class="menu-scene" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<rect x="-600" y="-600" width="1500" height="1560" fill="#f0c987"/>
<g fill="none" stroke="#dfae66" stroke-width="7" stroke-linecap="round"><path d="M-60 46Q-20 30 22 44M214 30Q262 14 318 34M-30 330Q20 314 70 330M228 338Q270 324 330 338M104 20Q134 10 166 20"/></g>
<g fill="#fff3d6"><circle cx="40" cy="92" r="4"/><circle cx="262" cy="78" r="4"/><circle cx="90" cy="66" r="3"/><circle cx="196" cy="60" r="3.5"/><circle cx="30" cy="292" r="4"/><circle cx="186" cy="340" r="3.5"/><circle cx="276" cy="300" r="3"/></g>
<ellipse cx="150" cy="212" rx="132" ry="82" fill="#ffe0a8"/><ellipse cx="150" cy="216" rx="112" ry="66" fill="#c08a49"/><path d="M42 224Q52 282 150 282T258 224Q236 256 150 256T42 224Z" fill="#96642f"/>
<g class="sd-pop">
<path d="M92 236V176Q92 140 150 140T208 176V236Z" fill="#a4552a"/><path d="M92 190V176Q92 140 150 140T208 176V190Z" fill="#c26a37"/>
<path d="M108 236V150Q112 146 122 144V236ZM178 236V144Q188 146 192 150V236Z" fill="#f3b42c"/><rect x="86" y="184" width="128" height="13" rx="5" fill="#f3b42c"/><rect x="136" y="178" width="28" height="32" rx="7" fill="#ffd968"/><circle cx="150" cy="191" r="5" fill="#7c4322"/><path d="M147 191H153L155 203H145Z" fill="#7c4322"/>
<circle cx="128" cy="222" r="5" fill="#43302a"/><circle cx="172" cy="222" r="5" fill="#43302a"/><path d="M141 224Q150 233 159 224" fill="none" stroke="#43302a" stroke-width="4" stroke-linecap="round"/>
</g>
<path d="M66 232Q96 216 120 236Q150 222 178 237Q206 218 236 232Q222 270 150 270T66 232Z" fill="#dfae66"/>
<g class="sd-dig"><path d="M236 76L214 178" stroke="#e8432f" stroke-width="13" stroke-linecap="round"/><path d="M222 70L252 77" stroke="#e8432f" stroke-width="13" stroke-linecap="round"/><path d="M194 168L238 178Q240 214 206 234Q184 206 194 168Z" fill="#4aa3c7"/><path d="M203 178L213 180Q212 204 205 218Q196 202 203 178Z" fill="#8fd3e6"/></g>
<g fill="#fff"><path class="sd-tw" d="M76 128L81 143L96 148L81 153L76 168L71 153L56 148L71 143Z"/><path class="sd-tw sd-late" d="M150 88L154 101L167 105L154 109L150 122L146 109L133 105L146 101Z"/></g>
</svg>`;

const $=id=>document.getElementById('sd-'+id),scr=document.getElementById('screen-sand'),cv=$('c'),TILT=.34,FLOOR=-.72,DIST=2.4;
const TOYS=[ // 名前、大きさ、上の出っぱり、寝かせて見せるか、見つけたときの声
  ['くるま',.150,.46,0,'ブッブー！ くるまを みつけたよ！'],['あひる',.135,.90,0,'ガアガア！ あひるさんが いたね！'],['ボール',.115,.85,0,'ポーン！ ボールだ！'],['さいころ',.115,.62,0,'コロコロ、さいころだ！'],
  ['ヒトデ',.150,.24,1,'やったー！ おほしさま？ ヒトデだ！'],['かいがら',.140,.38,1,'わあ、きれいな かいがら！'],['コイン',.120,.10,1,'チャリーン！ コインだ！'],['かぎ',.160,.10,1,'かぎだ！ なにが あくのかな？'],
  ['ほね',.150,.24,1,'ほねだ！ だれの ほねかな？'],['ほうせき',.120,.36,0,'キラキラ！ ほうせきだ！'],
  ['ロケット',.160,.40,1,'3、2、1、はっしゃ！ ロケットだ！'],['きかんしゃ',.150,.65,0,'シュッシュッポッポ！ きかんしゃだ！'],['ロボット',.150,.36,1,'ウィーン！ ロボットだ！'],['くまさん',.155,.50,1,'くまさん、こんなところに いたの！'],['ひこうき',.160,.34,1,'ビューン！ ひこうきだ！'],
  ['にんじん',.160,.28,1,'にんじんが ぬけたよ！'],['だいこん',.165,.32,1,'よいしょ！ おおきな だいこん！'],['トマト',.115,.80,0,'まっかな トマトだ！'],['なす',.145,.42,1,'つやつやの なすだ！'],['とうもろこし',.155,.32,1,'とうもろこし、おいしそう！'],['じゃがいも',.125,.50,1,'ごろごろ、じゃがいもだ！'],['かぼちゃ',.135,.76,0,'おおきな かぼちゃだ！'],['きのこ',.125,.66,0,'ぴょこん！ きのこだ！'],
  ['おうかん',.140,.54,0,'おうさまの かんむりだ！'],['ゆびわ',.120,.24,1,'ピカーン！ ゆびわだ！'],['たからばこ',.150,.60,0,'すごーい！ たからばこだ！'],['きんの さかずき',.145,.46,1,'きんぴかの さかずきだ！'],['こばん',.130,.09,1,'こばんだ！ おおがねもち！'],
  ['かに',.145,.36,1,'チョキチョキ！ かにさんだ！'],['さかな',.150,.26,1,'さかなさん、みーつけた！'],['まきがい',.140,.50,1,'まきがいだ！ うみの おとが するかな？'],['たこ',.150,.56,1,'にゅるにゅる！ たこさんだ！'],['いかり',.155,.16,1,'おもたーい！ ふねの いかりだ！'],['ビン',.145,.36,1,'ビンだ！ おてがみかな？'],
  ['アンモナイト',.150,.28,1,'ぐるぐる！ アンモナイトだ！'],['きょうりゅうの たまご',.135,.62,1,'きょうりゅうの たまごだ！ うまれるかな？'],['すいしょう',.145,.90,0,'キラキラの すいしょうだ！'],['きょうりゅうの がいこつ',.160,.32,1,'ガオー！ きょうりゅうの がいこつだ！'],['つるつるの いし',.125,.45,1,'つるつるの いし、みつけた！'],['きょうりゅうの つめ',.150,.26,1,'おおきな つめ！ きょうりゅうのだ！'],
  ['くつ',.150,.44,0,'あれれ？ くつが でてきたよ！'],['スプーン',.160,.10,1,'スプーンだ！ いただきまーす！'],['サングラス',.150,.08,1,'かっこいい！ サングラスだ！'],['でんきゅう',.140,.54,1,'ピカッ！ でんきゅうだ！'],['マグカップ',.125,.56,0,'マグカップだ！ なにを のもうかな？']];
const N=7,STAGES=[ // 名前、砂の色と白い粒の量、埋まっている物
  ['おもちゃの すなば',[.62,.42,.225,.75],[0,1,2,3,10,11,12,13,14]],
  ['やさいばたけ',[.23,.125,.065,.25],[15,16,17,18,19,20,21,22]],
  ['おたからの すなば',[.72,.40,.15,.60],[6,7,9,23,24,25,26,27]],
  ['うみの すなば',[.74,.60,.42,.85],[4,5,28,29,30,31,32,33]],
  ['きょうりゅうの すなば',[.56,.27,.13,.50],[8,34,35,36,37,38,39]],
  ['ごちゃまぜの すなば',[.62,.42,.225,.75],null]];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl=null,ready=false,raf=0,wake=0;
const fail=m=>{$('qt').textContent=m};
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n#define TILT '+TILT+'\n#define FLOOR ('+FLOOR.toFixed(3)+')\n#define DIST '+DIST+'\n// これより下は、掘ってもまわりの砂が戻ってくる\n#define BED (-.47)\n';
const src=(...a)=>HEAD+a.map(i=>GLSL[i]).join('\n');
// GLSL の変換は、頼むだけ頼んで裏で進めてもらう（待つと、その間は画面が固まる）。全部済んだら programs が入れ物を返す
function compile(v,f){
  const p=gl.createProgram(),hs=[[gl.VERTEX_SHADER,[v]],[gl.FRAGMENT_SHADER,f]].map(([t,n])=>{
    const h=gl.createShader(t);gl.shaderSource(h,src(...n));gl.compileShader(h);gl.attachShader(p,h);return h});
  gl.linkProgram(p);return {p,hs,f};
}
let jobs=null;
function programs(){
  const x=gl.getExtension('KHR_parallel_shader_compile');
  if(!jobs)jobs={sim:compile('simv',['sim']),reb:compile('vs',['reb']),bake:compile('vs',['toy','bake']),expo:compile('vs',['expo']),fs:compile('vs',['lit','fs']),show:compile('vs',['toy','lit','show']),pt:compile('ptv',['ptf'])};
  const all=Object.entries(jobs);
  if(x&&!all.every(([,j])=>gl.getProgramParameter(j.p,x.COMPLETION_STATUS_KHR)))return null;
  jobs=null;
  return Object.fromEntries(all.map(([n,{p,hs,f}])=>{
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(f+': '+hs.map(h=>gl.getShaderInfoLog(h)).join('')+gl.getProgramInfoLog(p));
    return [n,{p,u:new Proxy({},{get:(c,k)=>k in c?c[k]:c[k]=gl.getUniformLocation(p,k)})}]}));
}
function texture(w,h,f,lin=true){
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);
  const q=lin?gl.LINEAR:gl.NEAREST;
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,q],[gl.TEXTURE_MAG_FILTER,q],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return t;
}
function target(...ts){
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  ts.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));
  gl.drawBuffers(ts.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('framebuffer');
  return f;
}
const use=(P,tx={})=>{gl.useProgram(P.p);Object.entries(tx).forEach(([n,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(P.u[n],i)})};
const tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);
// 回転。返す配列は、そのまま「画面 → おもちゃ」の行列になる
const mul=(a,b)=>a.map((_,i)=>{const r=i/3|0,c=i%3;return a[r*3]*b[c]+a[r*3+1]*b[c+3]+a[r*3+2]*b[c+6]});
const Rz=a=>[Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a),0,0,0,1],Rx=a=>[1,0,0,0,Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a)],Ry=a=>[Math.cos(a),0,Math.sin(a),0,1,0,-Math.sin(a),0,Math.cos(a)];

let P={},va,vaP,bufP,W=null,dpr=1,expF,thumbs=[];
// 画面の幅と高さ。端末を横にしていても、縦向きに戻した画面の中の寸法になる
const vw=()=>scr.clientWidth||1,vh=()=>scr.clientHeight||1,mn=()=>Math.min(vw(),vh());
const resize=()=>{cv.width=Math.max(1,Math.round(vw()*dpr));cv.height=Math.max(1,Math.round(vh()*dpr))};

function showToy(k,rot,x,y,size){       // x,y,size は描画先のピクセル
  use(P.show);const u=P.show.u;
  gl.viewport(x-size/2,y-size/2,size,size);
  gl.uniform1i(u.kind,k);gl.uniform4f(u.box,x-size/2,y-size/2,size,0);gl.uniformMatrix3fv(u.rot,false,rot);tri();
}
const pose=(k,a)=>mul(Rx(TOYS[k][3]?-.5:-1.05),Rz(a));
function makeThumbs(){
  const n=128,t=texture(n,n,gl.RGBA8),f=target(t),px=new Uint8Array(n*n*4),c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');
  thumbs=TOYS.map((_,k)=>{
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,n,n);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    showToy(k,pose(k,-.35),n/2,n/2,n);gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,px);
    const d=x.createImageData(n,n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const s=((n-1-j)*n+i)*4,e=(j*n+i)*4,a=px[s+3];for(let q=0;q<3;q++)d.data[e+q]=a?px[s+q]*255/a:0;d.data[e+3]=a}
    x.putImageData(d,0,0);return c.toDataURL()});
  gl.deleteFramebuffer(f);gl.deleteTexture(t);
}

// ---- 砂場を作る ----
let items=[],done=0,stage=Math.random()*STAGES.length|0,fin=null,expo=new Float32Array(8),busy=null,found={};
function world(){
  if(W){W.t.forEach(t=>gl.deleteTexture(t));W.f.forEach(f=>gl.deleteFramebuffer(f))}
  const m=mn(),hx=vw()/m/2,hy=vh()/m/2,ext=[hx*1.13,(hy+.06)*1.13],big=Math.max(...ext);
  const n=ext.map(e=>Math.round(512*e/big)),b=ext.map(e=>Math.round(1536*e/big));
  const s=[0,1].map(()=>texture(...n,gl.RGBA16F)),a=[0,1].map(()=>texture(...b,gl.RGBA16F)),c=[0,1].map(()=>texture(...b,gl.RGBA8));
  const fs=s.map(t=>target(t)),fb=a.map((t,i)=>target(t,c[i]));
  W={hx,hy,ext,n,b,s,a,c,fs,fb,cell:2*big/512,cur:0,cb:0,asp:vw()/vh(),t:[...s,...a,...c],f:[...fs,...fb]};
}
function bury(){                        // 埋まっている物を写し取る
  W.cb=1-W.cb;gl.bindFramebuffer(gl.FRAMEBUFFER,W.fb[W.cb]);gl.viewport(0,0,...W.b);
  gl.clearBufferfv(gl.COLOR,0,[FLOOR,FLOOR,0,0]);gl.clearBufferfv(gl.COLOR,1,[0,0,0,0]);
  use(P.bake);const u=P.bake.u;gl.uniform2f(u.ext,...W.ext);gl.uniform2f(u.M2,...W.b);gl.enable(gl.SCISSOR_TEST);
  items.forEach((o,i)=>{
    if(o.out)return;
    const r=o.sc*1.35,c=[o.x,o.y].map((v,j)=>((v-r)/W.ext[j]*.5+.5)*W.b[j]|0),z=[0,1].map(j=>Math.ceil(r/W.ext[j]*W.b[j]));
    gl.scissor(c[0],c[1],z[0],z[1]);
    gl.uniform1i(u.kind,o.k);gl.uniform3f(u.pos,o.x,o.y,o.z);gl.uniform1f(u.sc,o.sc);gl.uniform1f(u.slot,i);gl.uniformMatrix3fv(u.rot,false,o.rot);tri()});
  gl.disable(gl.SCISSOR_TEST);
}
function rebase(fresh){
  gl.disable(gl.BLEND);gl.bindVertexArray(va);bury();gl.bindFramebuffer(gl.FRAMEBUFFER,W.fs[1-W.cur]);gl.viewport(0,0,...W.n);
  use(P.reb,{S:W.s[W.cur],A:W.a[1-W.cb],B:W.a[W.cb]});const u=P.reb.u;
  gl.uniform2f(u.ext,...W.ext);gl.uniform2f(u.N,...W.n);gl.uniform1i(u.fresh,fresh?1:0);gl.uniform1f(u.seed,Math.random()*50);tri();W.cur=1-W.cur;
}
const shuffle=a=>{for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// 浅い所に3つ、中くらいに3つ、深い所に1つ。いちばん深くても、ひと所を何回かこすれば届く
const DEEP=[.045,.065,.085,.125,.15,.175,.235];
function start(){
  world();const m=mn(),q=$('quest'),top=(q.offsetTop+q.offsetHeight+8*window.Asobi.u())/m,bot=(vh()-$('shelf').offsetTop)/m;
  // まだ見つけていない物を先に出す。ごちゃまぜは全部の中から選ぶ
  const all=TOYS.map((_,i)=>i),odd=all.slice(40);
  const pool=STAGES[stage][2]||[...shuffle(odd.slice()).slice(0,3),...shuffle(all.slice(0,40)).slice(0,N-3)];
  const ks=shuffle(pool.slice()).sort((a,b)=>(found[a]?1:0)-(found[b]?1:0)).slice(0,N),dep=shuffle(DEEP.slice());
  // いちばん深い所には、見つけやすい厚みのある物を置く（23 の王冠は真ん中が空いているので除く）
  const fat=ks.findIndex(k=>TOYS[k][2]>=.34&&k!==23),low=dep.indexOf(DEEP[N-1]);if(fat>=0)[dep[fat],dep[low]]=[dep[low],dep[fat]];
  items=[];
  ks.forEach((k,n)=>{
    const [,sc,up]=TOYS[k];let best=null;
    for(let t=0;t<90;t++){
      const x=(Math.random()*2-1)*Math.max(.05,W.hx-.17),y=-W.hy+bot+.13+Math.random()*Math.max(.05,2*W.hy-top-bot-.26);
      const d=Math.min(9,...items.map(o=>Math.hypot(o.x-x,o.y-y)));if(!best||d>best.d)best={x,y,d};if(d>.40)break;
    }
    const yaw=Math.random()*6.28,q=.45,rot=mul(mul(Rx((Math.random()-.5)*q),Ry((Math.random()-.5)*q)),Rz(yaw)),z=-dep[n]-up*sc;
    items.push({k,sc,yaw,rot,x:best.x*(1-z/DIST),y:best.y*(1-z/DIST)-TILT*z,z,out:false});
  });
  done=0;expo.fill(0);busy=fin=null;parts.length=0;scr.classList.remove('sd-fin');
  rebase(true);$('next').hidden=true;ui();
}
function ui(){
  const n=items.length-done;
  $('qt').textContent=n?STAGES[stage][0]:'ぜんぶ みつけたね！';
  $('dots').innerHTML=items.map((_,i)=>`<i class="${i<done?'sd-on':''}"></i>`).join('');
  $('shelf').innerHTML=items.map(o=>`<img src="${thumbs[o.k]}" class="${o.got?'sd-on':''}" alt="${o.got?TOYS[o.k][0]:'まだ'}">`).join('');
}

// ---- 音 ----
let ac,rub;
const on=()=>window.__asobi.soundOn;
function audio(){
  if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}
  try{
    ac=new(window.AudioContext||window.webkitAudioContext)();const n=ac.sampleRate*2,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(.35+.65*Math.random()**6);
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),h=ac.createBiquadFilter();rub=ac.createGain();rub.gain.value=0;
    s.buffer=b;s.loop=true;f.type='bandpass';f.frequency.value=3400;f.Q.value=.5;h.type='highpass';h.frequency.value=900;
    s.connect(f).connect(h).connect(rub).connect(ac.destination);s.start();
  }catch{ac=null}
}
function chime(ns){
  if(!ac||!on())return;
  ns.forEach((n,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.11;o.type='triangle';o.frequency.value=523.25*2**(n/12);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.7);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.75)});
}
// 読み上げ。端末に入っている日本語の声を使う（なければ文字だけ）
const syn=window.speechSynthesis;let voice=null;
const voices=()=>{const v=syn.getVoices().filter(v=>/^ja/i.test(v.lang));voice=v.find(v=>/Kyoko|O-ren|Nanami|Google/i.test(v.name))||v[0]||null};
if(syn){voices();syn.addEventListener?.('voiceschanged',voices)}
function speak(t,cut=true){
  if(!syn||!on())return;
  try{if(cut)syn.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';if(voice)u.voice=voice;u.pitch=1.25;u.rate=1;syn.speak(u)}catch{}
}
function showSound(o){$('snd').textContent=o?'🔔':'🔕';$('snd').setAttribute('aria-pressed',o)}
$('snd').onclick=()=>{const o=window.__asobi.soundOn=!on();showSound(o);if(!o&&syn)syn.cancel()};

// ---- 指 ----
const ptr=new Map(),at=e=>{const p=window.__toStagePoint(e.clientX,e.clientY);return[(p.x-vw()/2)/mn(),(vh()/2-p.y)/mn()]};
const spot=o=>{const z=o.z+TOYS[o.k][2]*o.sc,d=1-z/DIST;return[o.x/d,(o.y+TILT*z)/d]};
// 指の下にある、少しでも見えている物のうち、いちばん近い物
function under(x,y){
  let b=-1,m=9;items.forEach((o,i)=>{if(o.out||expo[i]<.07)return;const s=spot(o),d=Math.hypot(s[0]-x,s[1]-y)/o.sc;if(d<1&&d<m){m=d;b=i}});return b;
}
cv.addEventListener('pointerdown',e=>{
  audio();const [x,y]=at(e);
  if(fin)return poke(x,y);
  if(ptr.size>=4)return;
  try{cv.setPointerCapture(e.pointerId)}catch{}
  ptr.set(e.pointerId,{x,y,px:x,py:y,dx:0,dy:0,sx:x,sy:y,far:0,t:performance.now(),hit:under(x,y)});
});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(p){[p.x,p.y]=at(e);p.far=Math.max(p.far,Math.hypot(p.x-p.sx,p.y-p.sy))}});
const up=e=>{
  const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);
  // 触る前から見えていた物を、指を動かさずに離したときだけ取る
  if(e.type==='pointerup'&&!busy&&p.far<.035&&performance.now()-p.t<700){const i=p.hit;if(i>=0&&!items[i].out)pick(i);}
};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);

// ---- 取り出す ----
const parts=[];
function say(t){$('say').textContent=t;$('say').className='sd-on';clearTimeout(say.t);say.t=setTimeout(()=>$('say').className='',2700)}
function pick(i){
  const o=items[i],s=spot(o);o.out=true;$('get').style.display='none';
  busy={o,s,i,t:0};done++;
  rebase(false);
  for(let n=0;n<260;n++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*o.sc,c=.55+.45*Math.random();
    parts.push({x:s[0]+Math.cos(a)*r,y:s[1]+Math.sin(a)*r,vx:(Math.random()-.5)*.5,vy:.35+Math.random()*.9,g:2.6,l:.5+Math.random()*.8,z:.004+.004*Math.random(),c:[.86*c,.69*c,.46*c,1]})}
  chime([0,4,7,12,16]);if(navigator.vibrate)navigator.vibrate(20);
  say(TOYS[o.k][4]);speak(TOYS[o.k][4]);
}
function finish(){
  const k=busy.o.k;busy.o.got=true;found[k]=(found[k]||0)+1;
  busy=null;ui();if(done===items.length)finale();
}
// ---- ぜんぶ見つけたら、みんなで踊る ----
function finale(){
  ptr.clear();scr.classList.add('sd-fin');fin={t:0,hop:items.map(()=>-9)};
  const t='やったー！ ぜんぶ みつけたよ！';say(t);speak(t,false);chime([0,4,7,12,7,12,16,19]);party();
  setTimeout(()=>{if(fin)$('next').hidden=false},1800);
}
function seat(i){                       // 踊る場所と大きさ
  const wide=vw()>vh()*1.05,rows=wide?[4,3]:[2,3,2];let r=0,c=i;while(c>=rows[r]){c-=rows[r];r++}
  const g=wide?Math.min(.36,W.hx*2/4.3):.31,h=wide?.33:Math.min(.42,(2*W.hy-.7)/3);
  return [(c-(rows[r]-1)/2)*g,((rows.length-1)/2-r)*h-.03,g*1.12];
}
function poke(x,y){                     // 踊っている物を触ると、跳ねて名前を言う
  let b=-1,m=.17;items.forEach((_,i)=>{const s=seat(i),d=Math.hypot(s[0]-x,s[1]-y);if(d<m){m=d;b=i}});
  if(b>=0){fin.hop[b]=fin.t;chime([7+b,12+b]);speak(TOYS[items[b].k][0]+'！')}
}
function dance(mr){
  const T=fin.t;
  items.forEach((o,i)=>{
    const s=seat(i),e=ease((T-i*.12)/.6);if(e<=0)return;
    const b=T*4.6+i*.9,a=calm?.25:1,j=T-fin.hop[i],hop=j<.7?Math.sin(j/.7*Math.PI)*.11:0,sp=j<.7?ease(j/.7)*6.283:0;
    const bob=Math.abs(Math.sin(b))*.035*a+hop,rot=mul(Rz(Math.sin(b)*.20*a),mul(Rx(TOYS[o.k][3]?-.5:-1.05),Rz(-.35+Math.sin(b*.5+i)*.5*a+sp)));
    showToy(o.k,rot,cv.width/2+(s[0]+Math.sin(b*.5)*.012*a)*mr,cv.height/2+(s[1]*e-(W.hy+.3)*(1-e)+bob)*mr,s[2]*mr*(1+.04*Math.sin(b*2)*a));
  });
}
function party(){
  const cs=[[1,.3,.2],[1,.75,.1],[.2,.65,1],[.3,.85,.4],[1,.5,.75]];
  for(let n=0;n<(calm?30:160);n++)parts.push({x:(Math.random()*2-1)*W.hx,y:W.hy+Math.random()*.4,vx:(Math.random()-.5)*.3,vy:-.2-Math.random()*.3,g:.35,l:3.5,z:.012+.012*Math.random(),c:[...cs[n%5],1]});
}
let hintT=0,hintO=null;
$('hint').onclick=()=>{
  audio();if(busy||fin)return;
  // まだの物のうち、いちばん浅い物を教える
  const o=items.filter(o=>!o.out).sort((a,b)=>b.z+TOYS[b.k][2]*b.sc-a.z-TOYS[a.k][2]*a.sc)[0];if(!o)return;
  hintT=performance.now()+2600;hintO=o;lastE=0;const c=spot(o);
  for(let n=0;n<14;n++){const a=Math.random()*6.28,r=Math.random()*o.sc*1.1;
    parts.push({x:c[0]+Math.cos(a)*r,y:c[1]+Math.sin(a)*r,vx:0,vy:.02,g:0,l:.7+n*.14,z:.05+.05*Math.random(),c:[1,1,.8,3]})}
  chime([12,19]);
};
$('next').onclick=()=>{
  audio();stage=(stage+1)%STAGES.length;
  start();hello();
};

// ---- 毎コマ ----
let prev=0,slow=0,cnt=0,trial=null,fixed=false,passes=12,lastE=0,awake=0;
const BITE=.0036,RAD=.082;               // 指がひと掻きで削る厚み（大きいほど軽い砂）と、指の太さ
function tune(ms){
  if(fixed||ms>200)return;slow+=ms;if(++cnt<45)return;const m=slow/cnt;slow=cnt=0;
  if(trial){if(m>trial.m*.92){dpr=trial.d;passes=trial.p;fixed=true;trial=null;resize();return}trial=null}
  if(m>19&&dpr>.8){trial={m,d:dpr,p:passes};dpr=Math.max(.8,dpr*.82);passes=Math.max(8,passes-2);resize()}
}
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
function frame(now){
  raf=requestAnimationFrame(frame);if(!W||gl.isContextLost())return;
  const ms=now-prev||16;prev=now;tune(ms);const dt=Math.min(ms/1000,.05);
  gl.bindVertexArray(va);gl.disable(gl.BLEND);
  // 砂を動かす
  const fs=[...ptr.values()];let sp=0;
  const far=Math.max(0,...fs.map(p=>Math.hypot(p.x-p.px,p.y-p.py)))/W.cell/3;
  if(fs.length||busy)awake=now+1800;
  const n=now>awake?2:Math.max(4,Math.min(passes*2.5|0,Math.max(Math.round(passes*dt*60),Math.ceil(far))));
  for(const p of fs){const x=p.x-p.px,y=p.y-p.py,l=Math.hypot(x,y);sp+=l/dt;if(l>.0008){p.dx+=(x/l-p.dx)*.5;p.dy+=(y/l-p.dy)*.5}else{p.dx*=.8;p.dy*=.8}}
  use(P.sim,{S:W.s[W.cur]});const u=P.sim.u,fg=new Float32Array(16);
  gl.uniform2f(u.ext,...W.ext);gl.uniform2f(u.N,...W.n);gl.uniform1f(u.cell,W.cell);gl.uniform1f(u.rad,RAD);gl.uniform1f(u.bite,BITE*Math.min(2.5,Math.max(1,dt*720/n))*Math.min(1.9,Math.max(.8,sp/.65)));   // 計算の回数を減らした端末でも、掘る力は同じ。速くこするほどよく削れる
  gl.uniform1i(u.nf,fs.length);gl.uniform1f(u.rnd,Math.random()*60);
  const ob=new Float32Array(32);items.forEach((o,i)=>{if(!o.out)ob.set([o.x,o.y,o.z,o.sc],i*4)});gl.uniform4fv(u.ob,ob);
  gl.viewport(0,0,...W.n);
  for(let i=1;i<=n;i++){
    fs.forEach((p,k)=>fg.set([p.px+(p.x-p.px)*i/n,p.py+(p.y-p.py)*i/n,p.dx,p.dy],k*4));gl.uniform4fv(u.fg,fg);gl.uniform1i(u.hop,[7,4,2,1][i&3]);
    gl.bindTexture(gl.TEXTURE_2D,W.s[W.cur]);gl.bindFramebuffer(gl.FRAMEBUFFER,W.fs[1-W.cur]);tri();W.cur=1-W.cur;
  }
  for(const p of fs){p.px=p.x;p.py=p.y}
  if(rub)rub.gain.setTargetAtTime(on()?Math.min(.5,sp*.16):0,ac.currentTime,.05);
  // 見えている割合を調べる
  if(now-lastE>220){
    lastE=now;gl.bindFramebuffer(gl.FRAMEBUFFER,expF);gl.viewport(0,0,8,1);
    use(P.expo,{S:W.s[W.cur],C:W.c[W.cb]});gl.uniform2f(P.expo.u.ext,...W.ext);
    const ob=new Float32Array(32);items.forEach((o,i)=>ob.set([o.x,o.y,o.sc*1.1,0],i*4));gl.uniform4fv(P.expo.u.ob,ob);tri();
    const px=new Uint8Array(32);gl.readPixels(0,0,8,1,gl.RGBA,gl.UNSIGNED_BYTE,px);for(let i=0;i<8;i++)expo[i]=px[i*4]/255;
    const i=now<hintT&&!busy&&!hintO.out?items.indexOf(hintO):-1,g=$('get').style;   // ヒントの輪
    if(i<0)g.display='none';else{const s=spot(items[i]),m=mn();g.display='block';g.left=vw()/2+s[0]*m+'px';g.top=vh()/2-s[1]*m+'px'}
  }
  // 描く
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);
  use(P.fs,{S:W.s[W.cur],A:W.a[W.cb],C:W.c[W.cb]});const v=P.fs.u;
  gl.uniform2f(v.R,cv.width,cv.height);gl.uniform2f(v.ext,...W.ext);gl.uniform2f(v.N,...W.n);gl.uniform1f(v.cell,W.cell);
  gl.uniform4f(v.sand,...STAGES[stage][1]);tri();
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const mr=Math.min(cv.width,cv.height);
  if(busy){
    const b=busy;b.t+=Math.min(ms/1000,.25);const e=ease(b.t/.7),f=ease((b.t-2.1)/.6),k=b.o.k;
    const sf=$('shelf'),sl=sf.children[b.i],lw=sl.offsetWidth,m=mn(),tx=(sf.offsetLeft+sl.offsetLeft+lw/2-vw()/2)/m,ty=(vh()/2-sf.offsetTop-sl.offsetTop-sl.offsetHeight/2)/m;
    const x=(b.s[0]*(1-e))*(1-f)+tx*f,y=(b.s[1]*(1-e)+.10*Math.sin(Math.PI*e))*(1-f)+ty*f;
    const z=(b.o.sc*2.5*(1-e)+.78*e)*(1-f)+lw/m*f;
    const tilt=(TOYS[k][3]?-.5:-1.05)*e,q=b.o.yaw+((calm?0:6.2832)+(5.933-b.o.yaw))*ease(b.t/2.2);   // 最後は正面を向く
    showToy(k,mul(Rx(tilt),Rz(q)),cv.width/2+x*mr,cv.height/2+y*mr,z*mr);
    if(b.t>2.7)finish();
  }
  if(fin){fin.t+=Math.min(ms/1000,.1);dance(mr)}
  if(parts.length){
    const d=[];for(let i=parts.length;i--;){const p=parts[i];p.l-=dt;if(p.l<=0){parts.splice(i,1);continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
      const a=p.c[3]>1.5?2+.99*Math.max(0,Math.sin(Math.min(1,p.l/.7)*Math.PI)):Math.min(1,p.l*4);d.push(p.x,p.y,p.z,0,p.c[0],p.c[1],p.c[2],a)}
    gl.viewport(0,0,cv.width,cv.height);use(P.pt);gl.bindVertexArray(vaP);gl.bindBuffer(gl.ARRAY_BUFFER,bufP);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);
    gl.uniform2f(P.pt.u.asp,2*mr/cv.width,2*mr/cv.height);gl.uniform1f(P.pt.u.px,mr);gl.drawArrays(gl.POINTS,0,d.length/8);
  }
}
function init(){
  gl.getExtension('EXT_color_buffer_float');gl.getExtension('EXT_color_buffer_half_float');
  va=gl.createVertexArray();vaP=gl.createVertexArray();bufP=gl.createBuffer();
  gl.bindVertexArray(vaP);gl.bindBuffer(gl.ARRAY_BUFFER,bufP);
  for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}
  gl.bindVertexArray(va);expF=target(texture(8,1,gl.RGBA8,false));W=null;
  if(!fixed)dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2.1e6/(vw()*vh())));
  resize();makeThumbs();start();ready=true;
}

// ---- 画面に入る・出る ----
// 砂場は、はじめて入ったときに作る（形の計算に少し時間がかかるので、選択画面を遅くしない）。
// 出ている間は止めておき、また入ると、掘りかけの続きから遊べる
function enter(){
  audio();cancelAnimationFrame(raf);clearTimeout(wake);
  wake=setTimeout(open,ready?0:60);      // 「まってね」が画面に出てから作る
}
function open(){
  try{
    if(!gl){
      gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
      if(!gl)return fail('この ブラウザでは あそべません');
    }
    if(gl.isContextLost())return;        // 戻ってきたら、下の webglcontextrestored で作り直す
    if(ready)fit();
    else{
      const p=programs();if(!p){wake=setTimeout(open,50);return}
      P=p;init();hello();
    }
  }catch(e){console.error(e);return fail('すなばを つくれませんでした')}
  prev=performance.now();raf=requestAnimationFrame(frame);
}
function leave(){
  cancelAnimationFrame(raf);clearTimeout(wake);clearTimeout(say.t);ptr.clear();
  $('say').className='';$('get').style.display='none';hintT=0;
  if(rub){rub.gain.cancelScheduledValues(0);rub.gain.value=0}
}
const shown=()=>window.__asobi.screen==='sand';
const hello=()=>{const t=STAGES[stage][0]+'だよ！';say(t);speak(t)};
// 画面の形が変わったら、砂場を作り直す
function fit(){resize();if(W&&Math.abs(vw()/vh()/W.asp-1)>.12)start()}
addEventListener('resize',()=>{if(shown()&&ready)fit()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;jobs=null;cancelAnimationFrame(raf);clearTimeout(wake)});
cv.addEventListener('webglcontextrestored',()=>{if(shown())enter()});

window.Asobi.register({
  id:'sand',name:'すなば たからさがし',card:CARD,note:392,
  enter,leave,soundButton:'sd-snd',showSound
});
})();
