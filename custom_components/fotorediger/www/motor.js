/* Billedmotor: alt regnes på grafikchippen (WebGL2). Originalen ændres aldrig; P er listen over indstillinger. */
'use strict';
const Motor = (() => {
  const NUL = {
    loft: 0, eksp: 0, kontrast: 0, hoj: 0, skyg: 0, hvid: 0, sort: 0, temp: 0, tint: 0, maet: 0, levende: 0,
    struk: 0, klar: 0, fin: 0, skarp: 0, stoj: 0, naer: 0, fjern: 0, graense: 50, varmN: 0, varmF: 0, mLys: 0, bLys: 0,
    lov: 0, gylden: 0, dis: 0, taage: 0, sh: 0, shR: 0, shG: 0, shB: 0, vig: 0, vigS: 50, korn: 0, kornS: 40,
    himmel: '', hH: 0, hS: 0, hX: 0, hSpejl: 0, hLys: 45, hDis: 25, hSlor: 0, hTemp: 0, hEv: 0, hStop: 0,
    hud: 0, glans: 0, ansLys: 0, ojne: 0, poser: 0, taender: 0, laeber: 0, slank: 0, ojenstr: 0, smil: 0, form: [],
    slor: 0, slorKilde: 'motiv', slorF: 80, slorD: 25, slorForm: 0, slorLys: 40,
    lysv: 0, glod: 0, glodS: 50, koldv: 0, himD: 0, eff: '', effS: 80,
    stem: '', stemS: 80, kurve: null, mix: null,
    rot: 0, fh: 0, fv: 0, vinkel: 0, pv: 0, ph: 0, rect: null, fmt: 'fri',
    visk: 0, sks: 85, mv: { himmel: 0, motiv: 0 },
  };
  const VS = `#version 300 es
  in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const H = `#version 300 es
  precision highp float;precision highp sampler2D;precision highp sampler3D;in vec2 uv;
  float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  `;
  const FS = {
    kopi: `uniform sampler2D T;out vec4 o;void main(){o=texture(T,uv);}`,
    // --- styret filter (kantbevarende grundlag) for lysstyrke i to størrelser
    gm: `uniform sampler2D T;out vec4 o;void main(){float l=lum(texture(T,uv).rgb);o=vec4(l,l*l,l,l*l);}`,
    blur2: `uniform sampler2D T;uniform vec2 d;uniform float r1,r2;out vec4 o;void main(){vec4 s=vec4(0.);vec2 n=vec2(0.);
      for(int i=-8;i<=8;i++){float f=float(i)/8.;float w=exp(-f*f*2.2);s.rg+=texture(T,uv+d*f*r1).rg*w;s.ba+=texture(T,uv+d*f*r2).ba*w;n+=w;}o=vec4(s.rg/n.x,s.ba/n.y);}`,
    gab: `uniform sampler2D T;out vec4 o;void main(){vec4 m=texture(T,uv);float v1=max(0.,m.g-m.r*m.r),v2=max(0.,m.a-m.b*m.b);
      float a=v1/(v1+.0035),b=v2/(v2+.011);o=vec4(a,m.r*(1.-a),b,m.b*(1.-b));}`,
    // --- hududjævning: farve-grundlag
    sm1: `uniform sampler2D T;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){vec3 c=texture(T,uv).rgb;o=vec4(c,1.);q=vec4(c*c,1.);}`,
    sblur: `uniform sampler2D T,U;uniform vec2 d;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){vec4 a=vec4(0.),b=vec4(0.);float n=0.;
      for(int i=-7;i<=7;i++){float f=float(i)/7.;float w=exp(-f*f*2.);a+=texture(T,uv+d*f)*w;b+=texture(U,uv+d*f)*w;n+=w;}o=a/n;q=b/n;}`,
    sab: `uniform sampler2D T,U;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){vec3 m=texture(T,uv).rgb,v=max(texture(U,uv).rgb-m*m,0.);vec3 a=v/(v+.0022);o=vec4(a,1.);q=vec4(m*(1.-a),1.);}`,
    // --- trin 1: støj, hud, ansigt og himmel lægges ind i originalen
    trin1: `uniform sampler2D T,M,F,G,A,B,S,HE,HF;uniform float hSpor,hMalt;uniform vec2 px;uniform float stoj,hud,glans,ansLys,ojne,poser,taender,laeber;uniform vec3 hudf[3];uniform int nh;
      uniform float hstop,himmel,hLys,hDis,hSlor,hEv,hTemp,hb;uniform vec4 hk;uniform vec3 hAvg,sAvg,hHor;out vec4 o;
      vec2 cbcr(vec3 c){float l=lum(c);return vec2(c.b-l,c.r-l);}
      void main(){vec3 c=texture(T,uv).rgb;vec4 m=texture(M,uv),f=texture(F,uv),g=texture(G,uv);
        if(stoj>0.){vec3 s=c;float n=1.;float sig=mix(.02,.11,stoj);for(int i=0;i<20;i++){float a=float(i)*2.39996,r=sqrt(float(i)+.6)*1.15;vec3 q=texture(T,uv+vec2(cos(a),sin(a))*r*px).rgb;vec3 d=q-c;float w=exp(-dot(d,d)/(2.*sig*sig));s+=q*w;n+=w;}
          vec3 k=s/n;float l=mix(lum(c),lum(k),stoj*.85);c=clamp(l+(k-lum(k)),0.,1.);}
        if(nh>0){
          float sk=0.;vec3 sm=texture(A,uv).rgb*c+texture(B,uv).rgb;vec2 q=cbcr(sm);float sl=lum(sm);
          for(int i=0;i<3;i++){if(i>=nh)break;vec2 d=q-cbcr(hudf[i])*clamp(sl/max(.1,lum(hudf[i])),.5,1.25);sk=max(sk,exp(-dot(d,d)*520.));}
          sk*=smoothstep(.10,.24,sl)*max(m.g,g.r)*(1.-f.a)*smoothstep(.0,.7,sk);
          if(hud>0.||glans>0.){vec3 fine=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;fine+=texture(T,uv+vec2(cos(a),sin(a))*px*1.6).rgb;}fine/=8.;
            vec3 res=sm+(c-fine)*mix(1.,.75,hud);
            res+=(c-sm)*.12;
            c=mix(c,res,sk*min(1.,hud*1.15));
            float lys=smoothstep(.62,.95,lum(c))*(1.-smoothstep(.12,.42,(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(.01,max(c.r,max(c.g,c.b)))));
            vec3 mat=hudf[0]*(.96+.1*lum(sm));c=mix(c,mix(c,mat,.62),lys*glans*max(sk,g.r*(1.-f.a)));}
          if(ansLys!=0.){float w=g.r;c=pow(clamp(c,0.,1.),vec3(exp2(-ansLys*.75*w)));}
          if(poser>0.){float w=g.g*poser;float l=lum(c),tl=lum(hudf[0]);vec3 t=c*mix(1.,clamp(tl*.93/max(.05,lum(sm)),1.,1.45),w);c=mix(c,mix(t,t*(hudf[0]/max(.05,tl))/max(vec3(.05),sm/max(.05,lum(sm))),.55),w);}
          if(ojne>0.){float w=f.r*ojne;vec3 e=(c-.42)*(1.+.45*w)+.42+.11*w;c=mix(c,clamp(e,0.,1.),w);}
          if(taender>0.){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float w=f.g*taender*smoothstep(.62,.30,(mx-mn)/max(.01,mx))*smoothstep(.22,.45,mx);float l=lum(c);c=mix(c,clamp(mix(c,vec3(l),.62)*1.10+.01,0.,1.),w);}
          if(laeber>0.){float w=f.b*laeber;float l=lum(c);c=mix(c,clamp(l*.93+(c-l)*1.5+vec3(.035,-.015,.0),0.,1.),w*.8);}
        }
        if(himmel>.5){float a=m.r;if(hstop<1.)a*=1.-smoothstep(hstop-.004,hstop+.004,uv.y);
          vec3 gl0=sAvg;float gg=0.;if(hSpor>.5){vec3 E=texture(HE,uv).rgb;vec4 q4=texture(HF,uv);gg=mix(q4.g,max(q4.g,q4.b),hMalt);vec3 fo=vec3(q4.r),dd=E-fo;float tt=dot(c-fo,dd)/max(dot(dd,dd),.001);float ov=length(c-(fo+tt*dd));gl0=mix(sAvg,E,.85);a*=mix(1.,clamp((tt-.06)/.80,0.,1.)*(1.-smoothstep(.10,.22,ov)),gg);}vec2 s=vec2((uv.x-.5)*hk.x+.5+hk.z,1.-(hb-uv.y)*hk.y+hk.w);s.x=abs(mod(s.x+1.,2.)-1.);s.x=clamp(s.x,.002,.998);
          vec2 sy=vec2(s.x,clamp(s.y,.002,.998));vec3 sk=textureLod(S,sy,hSlor*4.5).rgb;
          float ned=smoothstep(.32,.0,hb-uv.y);sk=mix(sk,hHor,ned*hDis*.85);
          sk*=exp2(hEv);sk*=mix(vec3(1.),vec3(1.16,1.,.80),hTemp);
          vec3 fg=c;{float naerh=max(a,max(max(texture(M,uv+vec2(px.x,0.)*2.5).r,texture(M,uv-vec2(px.x,0.)*2.5).r),max(texture(M,uv+vec2(0.,px.y)*2.5).r,texture(M,uv-vec2(0.,px.y)*2.5).r)));float k=smoothstep(.05,.6,naerh)*(1.-smoothstep(.985,1.,a));k=max(k,gg*smoothstep(.01,.08,a));vec3 ren=clamp((c-a*gl0)/max(1.-a,.12),0.,1.);float lig=exp(-dot(c-gl0,c-gl0)*9.);ren*=1.-.55*lig*(1.-gg*.6);fg=mix(c,ren,k*.9);}vec3 forh=clamp(hAvg/max(sAvg,vec3(.04)),vec3(.12),vec3(2.2));float gl=lum(forh);vec3 ton=forh/max(.05,gl);
          float ev=log2(clamp(gl,.16,1.7));vec3 r=pow(max(fg,0.),vec3(2.2));r*=mix(vec3(1.),pow(ton,vec3(1.5)),hLys*.85)*exp2(ev*1.45*hLys);r=pow(r,vec3(1./2.2));
          float dyb=m.b;r=mix(r,hHor,hDis*.55*smoothstep(.22,.0,dyb)*(1.-a)*(1.-.9*gg*m.r));
          c=mix(r,sk,a);}
        o=vec4(clamp(c,0.,1.),1.);}`,
    // --- lys og farver
    tone: `uniform sampler2D T,M,G,K,HE;uniform vec3 sAvg;uniform float hSpor,mst;uniform sampler3D L;uniform vec2 px;
      uniform vec2 niv;uniform float lysv,koldv,himD;uniform float eksp,kontrast,hoj,skyg,hvid,sort,temp,tint,maet,levende,struk,klar,fin,skarp,naer,fjern,graense,varmN,varmF,mLys,bLys,lov,gylden,dis,taage,sh,stemS,hk,har3d,mixon;
      uniform vec3 shw;uniform vec3 mx[8];uniform vec3 lufts;out vec4 o;
      vec3 r2h(vec3 c){float M=max(c.r,max(c.g,c.b)),m=min(c.r,min(c.g,c.b)),d=M-m,h=0.;if(d>1e-5){if(M==c.r)h=mod((c.g-c.b)/d,6.);else if(M==c.g)h=(c.b-c.r)/d+2.;else h=(c.r-c.g)/d+4.;}return vec3(h*60.,M<=1e-5?0.:d/M,M);}
      vec3 h2r(vec3 h){float c=h.z*h.y,x=h.x/60.;vec3 k=clamp(abs(mod(x+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return h.z-c+c*k;}
      vec3 skalL(vec3 c,float l0,float l1){l1=max(l1,0.);vec3 r=c*(l1/max(l0,.012));vec3 a=c+(l1-l0);return mix(a,r,.62);}
      void main(){vec3 c=texture(T,uv).rgb;vec4 m=texture(M,uv),g=texture(G,uv);float L0=lum(c);float b1=g.r*L0+g.g,b2=g.b*L0+g.a;vec3 c0=c;float rv=smoothstep(.10,.30,(c.r-c.b)/max(c.r,.05));
        // hvid- og sortpunkt først: retter fladt, gråt lys
        float nk=1./max(.2,niv.y-niv.x);c=max((c-niv.x)*nk,0.);L0=max((L0-niv.x)*nk,0.);b1=max((b1-niv.x)*nk,0.);b2=max((b2-niv.x)*nk,0.);
        float d=m.b,himmel=m.r;
        // små detaljer
        vec3 bl=vec3(0.);float s1=0.,s2=0.;
        if(skarp>0.||fin!=0.){for(int i=0;i<8;i++){float a=float(i)*.7854+.3;vec2 e=vec2(cos(a),sin(a))*px;s1+=lum(texture(T,uv+e*.9).rgb);s2+=lum(texture(T,uv+e*3.2).rgb);}s1/=8.;s2/=8.;s1=max((s1-niv.x)*nk,0.);s2=max((s2-niv.x)*nk,0.);}
        // lys: kantbevarende, så himmel og motiv ikke får glorier
        float n=smoothstep(graense-.30,graense+.30,d);
        float ev=eksp*2.4+skyg*1.7*pow(1.-clamp(b2,0.,1.),2.2)*(1.-himmel*.5)+hoj*(hoj>0.?1.5:.95*(1.-.45*smoothstep(.82,1.,L0)))*smoothstep(.40,.95,b2)+naer*1.7*n+fjern*1.7*(1.-n)*(1.-himmel*.35)+mLys*1.5*m.g+bLys*1.7*(1.-m.g);
        float t=temp+varmN*n+varmF*(1.-n);
        vec3 x=pow(c,vec3(2.2));vec3 wb=vec3(exp(t*.34),exp(-tint*.20+t*.03),exp(-t*.52));wb/=dot(wb,vec3(.2126,.7152,.0722));
        x*=wb*exp2(ev);vec3 y=x;y=mix(y,.55+.45*(1.-exp(-(y-.55)/.45)),step(.55,y));x=mix(x,y,clamp(max(ev,0.)*1.6+abs(t)*.5,0.,1.));
        c=pow(max(x,0.),vec3(1./2.2));
        // lamper og varme lys: gyldne, lyse punkter, der lyser op mod omgivelserne
        float vt=smoothstep(.03,.20,c.r-c.b);{float pr=smoothstep(.06,.24,L0-b2);vt*=max(smoothstep(.015,.085,c.r-c.g),pr*smoothstep(-.02,.03,c.r-c.g)*smoothstep(.45,.75,L0));}float lp=vt*clamp(smoothstep(.02,.16,L0-b2)+.55*smoothstep(.62,.92,L0),0.,1.)*(1.-.85*m.g);
        if(lysv>0.){float w=lysv*lp;vec3 v1=c*vec3(1.46,1.04,.50);float hot=smoothstep(.70,1.,lum(c));v1=mix(v1,vec3(1.12,.95,.68)*max(lum(c),.9),hot*.55);c=mix(c,v1,w);float o2=lysv*vt*(1.-.8*m.g)*.6;c*=mix(vec3(1.),vec3(1.10,.96,.74),o2);}
        // kølige skygger og neutrale flader, men ikke hud og lamper
        if(koldv>0.){float w=koldv*(1.-max(vt,rv))*(1.-.82*m.g)*(1.-.45*smoothstep(.75,1.,L0));float l1=lum(c);c*=mix(vec3(1.),vec3(.80,.95,1.24),w);c*=l1/max(lum(c),.01);}
        // himlen bliver dybere; varme flader (hud, træ, solnedgang) røres ikke, og hullerne i trækroner følger med, når de har himlens farve
        if(himD>0.){float hm=0.;for(int i=0;i<16;i++){float a=float(i)*2.39996;hm+=texture(M,uv+vec2(cos(a),sin(a))*px*mst*(5.+float(i)*3.4)).r;}vec3 E=hSpor>.5?texture(HE,uv).rgb:sAvg;float lig=1.-smoothstep(.12,.34,length(c0-E));
          hm=max(himmel,clamp(hm*.22,0.,1.)*lig*(1.-m.g));float w=himD*hm*(1.-lp)*(1.-rv);float l1=lum(c);vec3 bl=l1*vec3(.42,.86,1.72);c=mix(c,vec3(l1),min(1.,w*1.5)*step(c.b,max(c.r,c.g)));c=mix(c,mix(c,bl,.62)*mix(1.,.50,smoothstep(.10,.75,l1)),w);}
        // dis væk
        if(dis!=0.){float h=min(c.r,min(c.g,c.b));float hz=mix(b2,h,.6)*(.55+.45*(1.-d));if(dis>0.){float tr=1.-dis*.72*hz;c=(c-lufts*(1.-tr))/max(tr,.2);c=mix(vec3(lum(c)),c,1.+dis*.18);}else c=mix(c,lufts,-dis*.5*(.35+.65*(1.-d)));c=max(c,0.);}
        c+=hvid*.24*c*c*c;c+=sort*.20*pow(1.-clamp(c,0.,1.),vec3(4.));c=max(c,0.);
        if(kontrast>0.){vec3 q=clamp(c,0.,1.);c=mix(c,q*q*(3.-2.*q),kontrast*.85);}else c=mix(c,.5+(c-.5)*.45,-kontrast*.85);
        // struktur
        float l=lum(c);float mid=1.-pow(abs(2.*clamp(l,0.,1.)-1.),3.);float vern=(1.-.82*himmel)*(1.-.75*m.a);
        float add=struk*(struk>0.?1.9:.95)*(L0-b1)*vern+klar*(klar>0.?1.15:.8)*(L0-b2)*vern;
        if(skarp>0.||fin!=0.){float e1=clamp(L0-s1,-.12,.12),e2=clamp(L0-s2,-.14,.14);add+=(skarp*2.4*e1+fin*1.7*e2)*(1.-.7*himmel)*(1.-.6*m.a);}
        add*=.35+.65*mid;c=skalL(c,l,l+add);c=max(c,0.);
        if(gylden>0.){float w=gylden*(.45+.55*smoothstep(.12,.75,lum(c)));c*=mix(vec3(1.),vec3(1.14,1.0,.78),w);c=mix(c,c+vec3(.05,.018,-.005)*(1.-himmel*.4),gylden*smoothstep(.2,.9,b2));}
        // farvemix, løv, levende farver
        vec3 h=r2h(clamp(c,0.,1.));
        if(lov!=0.){float w=smoothstep(48.,72.,h.x)*(1.-smoothstep(150.,178.,h.x))*smoothstep(.08,.25,h.y)*(1.-himmel);if(lov>0.){h.x=mix(h.x,mix(h.x,112.,.42),w*lov);h.y=min(1.,h.y*(1.+.42*w*lov));h.z*=1.+.10*w*lov;}else{h.x=mix(h.x,30.+(h.x-60.)*.16,w*-lov);h.y=min(1.,h.y*(1.+.35*w*-lov));h.z=min(1.,h.z*(1.+.12*w*-lov));}}
        if(mixon>.5){float ce[9];ce[0]=0.;ce[1]=30.;ce[2]=60.;ce[3]=120.;ce[4]=180.;ce[5]=220.;ce[6]=275.;ce[7]=320.;ce[8]=360.;vec3 a=vec3(0.);
          for(int i=0;i<8;i++){if(h.x>=ce[i]&&h.x<=ce[i+1]){float f=(h.x-ce[i])/(ce[i+1]-ce[i]);f=f*f*(3.-2.*f);a=mix(mx[i],mx[(i+1)%8],f);}}
          float w=smoothstep(.02,.22,h.y);h.x=mod(h.x+a.x*32.*w+360.,360.);h.y=clamp(h.y*(1.+a.y*(a.y>0.?1.1:1.)),0.,1.);h.z=clamp(h.z*(1.+a.z*.55*w),0.,1.);}
        vec3 c2=h2r(h)+max(c-1.,0.);c=c2;l=lum(c);
        float sat=h.y;float hudton=smoothstep(8.,18.,h.x)*(1.-smoothstep(38.,52.,h.x))*.55;
        c=l+(c-l)*(1.+maet*(maet>0.?1.:1.)+levende*(levende>0.?.95*(1.-sat)*(1.-hudton):.85));c=max(c,0.);
        if(taage>0.){float w=taage*(.10+.90*smoothstep(.62,.02,d))*(1.-.35*himmel);c=mix(c,mix(lufts,vec3(.86,.88,.90),.35),clamp(w*.92,0.,1.));}
        if(hk>.5){vec3 q=clamp(c,0.,1.)*(255./256.)+.5/256.;c=vec3(texture(K,vec2(q.r,.5)).r,texture(K,vec2(q.g,.5)).g,texture(K,vec2(q.b,.5)).b);}
        if(sh>.5){c=vec3(dot(clamp(c,0.,1.),shw));}
        if(har3d>.5){vec3 q=clamp(c,0.,1.);c=mix(q,texture(L,q*(32./33.)+.5/33.).rgb,stemS);}
        c+=(hash(gl_FragCoord.xy)-.5)/255.;o=vec4(clamp(c,0.,1.),1.);}`,
    // --- sløring
    coc: `uniform sampler2D T,M;uniform float kilde,fo,om,sd;out vec4 o;void main(){vec4 m=texture(M,uv);float a;
      if(kilde>.5){float d=abs(m.b-fo);a=smoothstep(om*.5,om*.5+.34,d);}else{float dz=smoothstep(.02,.45,abs(m.b-sd));a=(1.-smoothstep(.25,.8,m.g))*(.45+.55*dz);}
      o=vec4(texture(T,uv).rgb,max(a,m.r*(1.-m.g)*(kilde>.5?0.:1.)));}`,
    bokeh: `uniform sampler2D T;uniform vec2 px;uniform float R,form,lysp;out vec4 o;void main(){vec4 c0=texture(T,uv);float r0=c0.a*R;vec3 s=vec3(0.);float n=0.;float rot=hash(gl_FragCoord.xy)*.25;
      for(int i=0;i<96;i++){float f=sqrt((float(i)+.5)/96.);float a=float(i)*2.39996323+rot;float k=1.;if(form>.5){float N=form<1.5?6.:form<2.5?5.:4.;float w=6.2831853/N;k=cos(w*.5)/cos(mod(a,w)-w*.5);if(form>2.5)k=pow(k,1.0);}
        vec2 e=vec2(cos(a),sin(a))*f*k*max(r0,.0);vec4 q=texture(T,uv+e*px);float w=.02+smoothstep(.0,.35,q.a);vec3 l=pow(q.rgb,vec3(2.2));float b=lum(l);w*=1.+lysp*10.*b*b*b;s+=l*w;n+=w;}
      o=vec4(pow(s/n,vec3(1./2.2)),c0.a);}`,
    bsam: `uniform sampler2D T,U,C;uniform float R;out vec4 o;void main(){vec3 c=texture(T,uv).rgb;vec4 b=texture(U,uv);float a=smoothstep(.6,2.2,texture(C,uv).a*R);o=vec4(mix(c,b.rgb,a),1.);}`,
    // --- glød: de lyseste steder spreder sig blødt
    gud: `uniform sampler2D T,M;uniform vec2 px;out vec4 o;void main(){vec3 s=vec3(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec3 c=texture(T,uv+(vec2(x,y)-1.5)*px).rgb;float l=lum(c);float v=smoothstep(.02,.35,c.r-c.b)*(1.-texture(M,uv).g);s+=c*c*smoothstep(mix(.74,.52,v),mix(1.,.90,v),max(l,max(c.r,c.g)*.92))*(.55+.75*v);}o=vec4(s/16.,1.);}`,
    blur: `uniform sampler2D T;uniform vec2 d;out vec4 o;void main(){vec3 s=vec3(0.);float n=0.;for(int i=-12;i<=12;i++){float f=float(i)/12.;float w=exp(-f*f*3.2);s+=texture(T,uv+d*f).rgb*w;n+=w;}o=vec4(s/n,1.);}`,
    gsam: `uniform sampler2D T,U,V;uniform float a;out vec4 o;void main(){vec3 c=texture(T,uv).rgb;vec3 g=(texture(U,uv).rgb*1.5+texture(V,uv).rgb*2.6)*a;g=1.-exp(-g*1.5);c=1.-(1.-c)*(1.-g);c+=(hash(gl_FragCoord.xy)-.5)/255.;o=vec4(clamp(c,0.,1.),1.);}`,
    // --- geometri: beskæring, drejning, perspektiv, formning, kant og korn
    slut: `uniform sampler2D T,D,O,M;uniform vec4 rect;uniform vec2 F;uniform float vinkel,pv,ph,r90,fh,fv,vig,vigS,korn,kornS,vis,flip,har,oKanal;uniform vec2 ud;uniform vec3 accent;out vec4 o;
      void main(){vec2 u=uv;if(flip>.5)u.y=1.-u.y;vec2 q=(rect.xy+u*rect.zw-.5)*F;float c=cos(-vinkel),s=sin(-vinkel);vec2 p=vec2(q.x*c-q.y*s,q.x*s+q.y*c);
        vec2 n=p/(max(F.x,F.y)*.5);p/=1.+ph*n.x+pv*n.y;vec2 f=p/F+.5;if(fh>.5)f.x=1.-f.x;if(fv>.5)f.y=1.-f.y;
        if(r90>2.5)f=vec2(1.-f.y,f.x);else if(r90>1.5)f=1.-f;else if(r90>.5)f=vec2(f.y,1.-f.x);
        if(har>.5)f+=texture(D,f).rg;
        vec2 kant=max(abs(f-.5)-.5,0.);if(kant.x+kant.y>.0004){o=vec4(0.);return;}
        vec3 k=texture(T,f).rgb;
        if(vig!=0.){vec2 e=(u-.5)*2.;float asp=ud.x/ud.y;e=mix(e,e*vec2(asp,1.)/max(1.,asp),.35);float d=length(e)/1.4142;float a=smoothstep(mix(.15,.75,vigS),mix(.85,1.35,vigS),d);vec3 l=pow(k,vec3(2.2));l*=exp2(vig*2.8*a);k=pow(l,vec3(1./2.2));if(vig>0.)k=mix(k,vec3(1.),vig*a*.35);}
        if(korn>0.){float st=mix(1100.,340.,kornS);vec2 g=u*vec2(ud.x/ud.y,1.)*st*(ud.y>ud.x?ud.y/ud.x:1.);vec2 i=floor(g),r=fract(g);r=r*r*(3.-2.*r);float a=mix(mix(hash(i),hash(i+vec2(1,0)),r.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),r.x),r.y);float b=hash(g*1.7);float l=lum(k);k+=(mix(a,b,.35)-.5)*korn*.34*(1.-abs(2.*l-1.)*.72);}
        if(vis>.5){vec4 q4=texture(O,f);float a=oKanal>.5?texture(M,f).r:q4.r;if(oKanal>1.5)a=texture(M,f).g;k=mix(k,accent,a*.58);}
        o=vec4(clamp(k,0.,1.),1.);}`,
  };

  let gl, pr = {}, vao, hf, R = null, kilde = null, kv = 0, lutTex = null, lutId = null, kurveTex = null, kurveId = null, hTex = null, hId = null, hInfo = null, dispTex, dispId = '', tom, tom3;
  const M = { w: 0, h: 0, himmel: null, motiv: null, dybde: null, tex: null, ver: 0, fw: 0, fh: 0, F: null, G: null, ansigter: [], hudf: [], sAvg: [.7, .75, .8], hb: .5, sd: .8, har: {} };
  let overTex = null;

  function init(cv) {
    gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Denne browser mangler WebGL2');
    hf = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    gl.getExtension('OES_texture_float_linear');
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.disable(gl.DITHER);
    tom = tekst(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); dispTex = tekst(1, 1, gl.RG16F, gl.RG, gl.FLOAT, new Float32Array([0, 0]));
    tom3 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, tom3); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); par(gl.TEXTURE_3D, gl.LINEAR);
  }
  function prog(n) {
    if (pr[n]) return pr[n];
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(n + ': ' + gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, H + FS[n])); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n + ': ' + gl.getProgramInfoLog(p));
    const u = {}, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); let e = 0;
    for (let i = 0; i < k; i++) { const a = gl.getActiveUniform(p, i), nv = a.name.replace('[0]', ''); u[nv] = { l: gl.getUniformLocation(p, a.name), t: a.type, n: a.size }; if (a.type === gl.SAMPLER_2D || a.type === gl.SAMPLER_3D) u[nv].e = e++; }
    return pr[n] = { p, u };
  }
  function par(t, f, wrap) { gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(t, k, wrap || gl.CLAMP_TO_EDGE); }
  function tekst(w, h, i, f, t, d) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, d || null); par(gl.TEXTURE_2D, gl.LINEAR); return x; }
  function mål(w, h, n = 1, flyd) {
    const t = []; for (let i = 0; i < n; i++) t.push(flyd && hf ? tekst(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT) : tekst(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE));
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return { w, h, t, f };
  }
  const slet = m => { if (!m) return; m.t.forEach(x => gl.deleteTexture(x)); gl.deleteFramebuffer(m.f); };
  function kør(n, ud, v) {
    const { p, u } = prog(n); gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, ud.f || null); gl.viewport(0, 0, ud.w, ud.h);
    for (const k in u) {
      const x = u[k], a = v[k];
      if (x.e !== undefined) { gl.activeTexture(gl.TEXTURE0 + x.e); const d3 = x.t === gl.SAMPLER_3D; gl.bindTexture(d3 ? gl.TEXTURE_3D : gl.TEXTURE_2D, a || (d3 ? tom3 : tom)); gl.uniform1i(x.l, x.e); continue; }
      if (a === undefined) { console.warn('mangler', n, k); continue; }
      if (x.t === gl.FLOAT) gl.uniform1f(x.l, a); else if (x.t === gl.INT) gl.uniform1i(x.l, a); else if (x.t === gl.FLOAT_VEC2) gl.uniform2fv(x.l, a); else if (x.t === gl.FLOAT_VEC3) gl.uniform3fv(x.l, a); else if (x.t === gl.FLOAT_VEC4) gl.uniform4fv(x.l, a);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---- billede ind ---- */
  function lavR(kild, W, Hh) {
    const r = { W, H: Hh, src: tekst(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), k1: '', kg: '' };
    gl.bindTexture(gl.TEXTURE_2D, r.src); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, kild); r.kv = kv; return r;
  }
  function sletR(r) { if (!r) return; gl.deleteTexture(r.src); for (const k of ['a', 'g1', 'g2', 't', 'c', 'b', 's', 's1', 's2', 'l1', 'l2', 'l3', 'lu']) slet(r[k]); }
  let visStr = 2048;
  function sæt(cv) { kilde = cv; kv++; sletR(R); R = null; if (lR) { sletR(lR); lR = null; } ryd(); }
  function ændret() { kv++; if (R) { sletR(R); R = null; } }
  function ryd() { M.himmel = M.motiv = M.dybde = null; M.har = {}; M.andel = .3; M.himAndel = M.himSum = 0; M.sAvg = [.6, .7, .8]; M.ansigter = []; M.hudf = []; M.w = M.h = 0; M.ver++; if (M.tex) gl.deleteTexture(M.tex); M.tex = null; for (const k of ['F', 'G', 'E', 'Fo']) { if (M[k]) gl.deleteTexture(M[k]); M[k] = null; } M.farve = null; dispId = ''; }
  function skaleret(cv, maks) { const k = Math.min(1, maks / Math.max(cv.width, cv.height)); if (k === 1) return cv; const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(cv.width * k)); c.height = Math.max(1, Math.round(cv.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, c.width, c.height); return c; }
  function klar() { if (!R || R.kv !== kv) { sletR(R); const s = skaleret(kilde, visStr); R = lavR(s, s.width, s.height); } return R; }

  /* ---- masker ---- */
  function maske(n, a, w, h) { M[n] = a; M.w = w; M.h = h; M.har[n] = true; pak(); }
  // gammel himmelfarve og grenenes mørke, så himlen kan skilles fra grenene i fuld opløsning
  function spor(s, w, h) { for (const k of ['E', 'Fo']) if (M[k]) { gl.deleteTexture(M[k]); M[k] = null; } M.farve = null; if (s) { M.E = tekst(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, s.E); M.Fo = tekst(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, s.F); M.farve = s.farve; } }
  function pak() {
    const n = M.w * M.h, d = new Uint8Array(n * 4), a = M.himmel, b = M.motiv, c = M.dybde;
    for (let i = 0; i < n; i++) { if (a) d[i * 4] = a[i]; if (b) d[i * 4 + 1] = b[i]; d[i * 4 + 2] = c ? c[i] : 128; }
    if (M.tex) gl.deleteTexture(M.tex); M.tex = tekst(M.w, M.h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d); M.ver++;
    if (a) { // horisont + middelfarve af den gamle himmel
      const px = lilleData(); let r = 0, g = 0, bb = 0, s = 0; const ræk = new Float32Array(M.h);
      for (let y = 0; y < M.h; y++) { let t = 0; for (let x = 0; x < M.w; x++) { const v = a[y * M.w + x]; t += v; if (v > 128) { const X = Math.min(px.width - 1, x * px.width / M.w | 0), Y = Math.min(px.height - 1, y * px.height / M.h | 0), k = (Y * px.width + X) * 4; r += px.data[k]; g += px.data[k + 1]; bb += px.data[k + 2]; s++; } } ræk[y] = t / 255 / M.w; }
      if (M.farve) M.sAvg = M.farve; else if (s) M.sAvg = [r / s / 255, g / s / 255, bb / s / 255]; M.himSum = 0; for (const t of ræk) M.himSum += t / M.h; let hb = .5; for (let y = M.h - 1; y >= 0; y--) if (ræk[y] > .10) { hb = (y + 1) / M.h; break; } M.hb = hb;
    }
    if (b && c) { let s = 0, k = 0; for (let i = 0; i < n; i += 3) if (b[i] > 200) { s += c[i]; k++; } M.sd = k ? s / k / 255 : .8; }
  }
  let ld = null; function lilleData() { if (!ld || ld.kv !== kv) { const c = skaleret(kilde, 256), t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0); ld = x.getImageData(0, 0, c.width, c.height); ld.kv = kv; } return ld; }

  const I = { oval: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109], vo: [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466], ho: [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], ly: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185], li: [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191], hb: [70, 63, 105, 66, 107, 55, 65, 52, 53, 46], vb: [300, 293, 334, 296, 336, 285, 295, 282, 283, 276], hp: [133, 155, 154, 153, 145, 144, 163, 7, 33, 226, 31, 228, 229, 230, 231, 232, 233, 244], vp: [362, 382, 381, 380, 374, 373, 390, 249, 263, 446, 261, 448, 449, 450, 451, 452, 453, 464] };
  function ansigter(liste) {
    M.ansigter = liste; M.har.ansigter = true; M.hudf = []; dispId = '';
    const k = Math.min(1, 1280 / Math.max(kilde.width, kilde.height)), W = Math.round(kilde.width * k), Hh = Math.round(kilde.height * k), n = W * Hh;
    const lag = (tegn, r) => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; liste.forEach(f => tegn(x, f)); const d = x.getImageData(0, 0, W, Hh).data, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3]; return a; };
    const poly = (x, f, ix) => { x.beginPath(); ix.forEach((j, i) => x[i ? 'lineTo' : 'moveTo'](f[j * 2] * W, f[j * 2 + 1] * Hh)); x.closePath(); x.fill(); };
    const br = liste.length ? Math.max(...liste.map(f => Math.hypot((f[454 * 2] - f[234 * 2]) * W, (f[454 * 2 + 1] - f[234 * 2 + 1]) * Hh))) : 100;
    const bl = (a, r) => sløret(a, W, Hh, Math.max(1, Math.round(r)));
    const ojne = lag((x, f) => { poly(x, f, I.vo); poly(x, f, I.ho); }), ind = lag((x, f) => poly(x, f, I.li)), læb = lag((x, f) => { poly(x, f, I.ly); x.globalCompositeOperation = 'destination-out'; poly(x, f, I.li); x.globalCompositeOperation = 'source-over'; });
    const vern = lag((x, f) => { const b = Math.hypot((f[454 * 2] - f[234 * 2]) * W, (f[454 * 2 + 1] - f[234 * 2 + 1]) * Hh); x.strokeStyle = '#fff'; x.lineJoin = 'round'; for (const [q, t] of [[I.vo, .05], [I.ho, .05], [I.ly, .015], [I.hb, .03], [I.vb, .03]]) { poly(x, f, q); x.lineWidth = b * t; x.stroke(); } x.beginPath(); for (const j of [98, 327]) { x.moveTo(f[j * 2] * W, f[j * 2 + 1] * Hh); x.arc(f[j * 2] * W, f[j * 2 + 1] * Hh, b * .035, 0, 7); } x.fill(); });
    const oval = lag((x, f) => poly(x, f, I.oval)), pos = lag((x, f) => { poly(x, f, I.hp); poly(x, f, I.vp); });
    const A = bl(ojne, br * .008), B = bl(ind, br * .008), C = bl(læb, br * .012), D = bl(vern, br * .014), E = bl(oval, br * .07), G = bl(pos, br * .022), F1 = new Uint8Array(n * 4), F2 = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { F1[i * 4] = A[i]; F1[i * 4 + 1] = B[i]; F1[i * 4 + 2] = C[i]; F1[i * 4 + 3] = D[i]; F2[i * 4] = E[i]; F2[i * 4 + 1] = G[i]; }
    for (const q of ['F', 'G']) if (M[q]) gl.deleteTexture(M[q]); M.F = tekst(W, Hh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, F1); M.G = tekst(W, Hh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, F2);
    const px = skaleret(kilde, 1280), t = document.createElement('canvas'); t.width = px.width; t.height = px.height; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(px, 0, 0);
    M.br = br / Math.max(W, Hh);
    for (const f of liste.slice(0, 3)) { const p = []; for (const j of [50, 280, 205, 425, 101, 330, 151, 199]) { const X = Math.min(t.width - 3, Math.max(1, f[j * 2] * t.width | 0)), Y = Math.min(t.height - 3, Math.max(1, f[j * 2 + 1] * t.height | 0)), d = x.getImageData(X - 1, Y - 1, 3, 3).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 36; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } p.push([r / 2295, g / 2295, b / 2295]); } p.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2])); const q = p.slice(2, 6); M.hudf.push([0, 1, 2].map(i => q.reduce((s, v) => s + v[i], 0) / q.length)); }
    M.ver++;
  }
  function sløret(a, w, h, r) { for (let g = 0; g < 2; g++) { const t = new Uint8Array(w * h); for (let y = 0; y < h; y++) { let s = 0; const R0 = y * w; for (let x = -r; x < w; x++) { if (x + r < w) s += a[R0 + x + r]; if (x - r - 1 >= 0) s -= a[R0 + x - r - 1]; if (x >= 0) t[R0 + x] = s / (2 * r + 1); } } const o = new Uint8Array(w * h), s = new Int32Array(w); for (let y = -r; y < h; y++) { for (let x = 0; x < w; x++) { if (y + r < h) s[x] += t[(y + r) * w + x]; if (y - r - 1 >= 0) s[x] -= t[(y - r - 1) * w + x]; if (y >= 0) o[y * w + x] = s[x] / (2 * r + 1); } } a = o; } return a; }

  /* ---- formning (ansigt + frie punkter) ---- */
  function forskydning(P) {
    const id = [P.slank, P.ojenstr, P.smil, JSON.stringify(P.form), M.ansigter.length, kv].join();
    const on = !!((P.slank || P.ojenstr || P.smil) && M.ansigter.length) || P.form.some(f => f.k || f.kl);
    if (!on) return 0; if (id === dispId) return 1; dispId = id;
    const asp = kilde.width / kilde.height, W = asp >= 1 ? 256 : Math.round(256 * asp), Hh = asp >= 1 ? Math.round(256 / asp) : 256, d = new Float32Array(W * Hh * 2);
    const op = [];
    for (const f of M.ansigter) {
      const p = j => [f[j * 2] * asp, f[j * 2 + 1]], a = p(234), b = p(454), t = p(10), u = p(152), cx = (a[0] + b[0]) / 2, cy = (t[1] + u[1]) / 2, hw = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, hh = Math.hypot(u[0] - t[0], u[1] - t[1]) / 2, v = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (P.slank) op.push((x, y) => { const X = x - cx, Y = y - cy, c = Math.cos(v), s = Math.sin(v), U = (X * c + Y * s) / hw, V = (-X * s + Y * c) / hh; if (Math.abs(U) > 2.2 || Math.abs(V) > 1.9) return 0; const w = Math.exp(-Math.pow(Math.abs(U) / 1.25, 4)) * Math.min(1, Math.max(0, (V + .55) / .7)) * Math.exp(-Math.pow(Math.max(0, V - .55) / .75, 2)); const du = U * w * P.slank / 100 * .13 * hw; return [du * c, du * s]; });
      if (P.ojenstr) for (const [i, j] of [[33, 133], [362, 263]]) { const q = p(i), r = p(j), ex = (q[0] + r[0]) / 2, ey = (q[1] + r[1]) / 2, er = Math.hypot(q[0] - r[0], q[1] - r[1]) * 1.05; op.push((x, y) => { const X = x - ex, Y = y - ey, R2 = (X * X + Y * Y) / (er * er); if (R2 >= 1) return 0; const w = -P.ojenstr / 100 * .24 * (1 - R2) * (1 - R2); return [X * w, Y * w]; }); }
      if (P.smil) for (const [j, s] of [[61, -1], [291, 1]]) { const q = p(j), er = hw * .55; op.push((x, y) => { const X = x - q[0], Y = y - q[1], R2 = (X * X + Y * Y) / (er * er); if (R2 >= 1) return 0; const w = P.smil / 100 * hw * .13 * (1 - R2) * (1 - R2); return [-s * w * .45, w]; }); }
    }
    for (const f of P.form) if (f.k) { const cx = f.x * asp, cy = f.y, r = f.r; op.push((x, y) => { const X = (x - cx) / r, Y = (y - cy) / (r * 1.35), R2 = X * X + Y * Y; if (R2 >= 1) return 0; const w = f.k / 100 * .62 * (1 - R2) * (1 - R2); return [X * r * w, 0]; }); }
    for (const o of op) for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const r = o((x + .5) / W * asp, (y + .5) / Hh); if (r) { const i = (y * W + x) * 2; d[i] += r[0] / asp; d[i + 1] += r[1]; } }
    gl.bindTexture(gl.TEXTURE_2D, dispTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, W, Hh, 0, gl.RG, gl.FLOAT, d); return 1;
  }

  /* ---- himmel, kurver, stemninger ---- */
  function sætHimmel(id, bil) {
    if (!hTex) hTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, hTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bil); gl.generateMipmap(gl.TEXTURE_2D); par(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR);
    const c = document.createElement('canvas'); c.width = 32; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bil, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data, a = [0, 0, 0], h = [0, 0, 0];
    for (let y = 0; y < 32; y++) for (let i = 0; i < 32; i++) for (let k = 0; k < 3; k++) { a[k] += d[(y * 32 + i) * 4 + k]; if (y > 28) h[k] += d[(y * 32 + i) * 4 + k]; }
    hId = id; hInfo = { asp: (bil.naturalWidth || bil.width) / (bil.naturalHeight || bil.height), avg: a.map(v => v / 1024 / 255), hor: h.map(v => v / 96 / 255) }; M.ver++;
  }
  function kurve(k) {
    const id = JSON.stringify(k); if (id === kurveId) return; kurveId = id; const m = lin(k && k.m), ud = new Uint8Array(1024);
    const r = lin(k && k.r), g = lin(k && k.g), b = lin(k && k.b); for (let i = 0; i < 256; i++) { const q = Math.min(255, Math.max(0, Math.round(m[i] * 255))); ud[i * 4] = Math.round(r[q] * 255); ud[i * 4 + 1] = Math.round(g[q] * 255); ud[i * 4 + 2] = Math.round(b[q] * 255); ud[i * 4 + 3] = 255; }
    if (kurveTex) gl.deleteTexture(kurveTex); kurveTex = tekst(256, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, ud);
  }
  // monoton kubisk kurve gennem punkterne
  function lin(p) {
    const o = new Float32Array(256); if (!p || p.length < 2) { for (let i = 0; i < 256; i++) o[i] = i / 255; return o; }
    const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / Math.max(1e-4, p[i + 1][0] - p[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
    for (let i = 0; i < 256; i++) { const x = i / 255; let k = 0; if (x <= p[0][0]) { o[i] = p[0][1]; continue; } if (x >= p[n - 1][0]) { o[i] = p[n - 1][1]; continue; } while (x > p[k + 1][0]) k++; const h = p[k + 1][0] - p[k][0], t = (x - p[k][0]) / h, t2 = t * t, t3 = t2 * t; o[i] = Math.min(1, Math.max(0, (2 * t3 - 3 * t2 + 1) * p[k][1] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * p[k + 1][1] + (t3 - t2) * h * m[k + 1])); }
    return o;
  }
  function lut(id, fn) {
    if (id === lutId) return; lutId = id; const N = 33, d = new Uint8Array(N * N * N * 4); let i = 0;
    for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const c = fn(r / 32, g / 32, b / 32); d[i++] = Math.min(255, Math.max(0, c[0] * 255 + .5)); d[i++] = Math.min(255, Math.max(0, c[1] * 255 + .5)); d[i++] = Math.min(255, Math.max(0, c[2] * 255 + .5)); d[i++] = 255; }
    if (lutTex) gl.deleteTexture(lutTex); lutTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, lutTex); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); par(gl.TEXTURE_3D, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
  }

  /* ---- "Løft": ser på billedet og finder selv passende indstillinger ---- */
  let au = null; function auto() {
    if (au && au.kv === kv) return au; const { data: d, width: w, height: h } = lilleData(), n = w * h, L = new Float32Array(n); let sat = 0, r = 0, g = 0, b = 0, k = 0;
    for (let i = 0; i < n; i++) { const R0 = d[i * 4] / 255, G0 = d[i * 4 + 1] / 255, B0 = d[i * 4 + 2] / 255; L[i] = .299 * R0 + .587 * G0 + .114 * B0; const mx = Math.max(R0, G0, B0), mn = Math.min(R0, G0, B0); sat += mx > .02 ? (mx - mn) / mx : 0; if (mx - mn < .22 && L[i] > .15 && L[i] < .95) { r += R0; g += G0; b += B0; k++; } }
    const s = L.slice().sort(), q0 = p => s[Math.min(n - 1, p * n | 0)], C = (x, a, c) => Math.min(c, Math.max(a, x));
    const bp = C(q0(.006) * .9 - .012, 0, .26), wp = C(q0(.994) + .02, Math.max(.55, bp + .4), 1), q = p => C((q0(p) - bp) / (wp - bp), 0, 1), md = q(.5), lo = q(.01), hi = q(.99), p10 = q(.10), p90 = q(.90); sat /= n;
    au = { niv: [bp, wp], eksp: C((.47 - md) * .75, -.05, .30), skyg: C((.24 - p10) * 2.0, 0, .55), hoj: -C((p90 - .76) * 1.5, 0, .38), hvid: C((.97 - hi) * 1.7, -.1, .5), sort: -C((lo - .01) * 2.4 + .06, 0, .5), kontrast: C((.66 - (p90 - p10)) * .55 + .06, .06, .30), levende: C((.42 - sat) * 1.1 + .10, .05, .42), struk: .22, klar: .16, dis: C((lo - .06) * 1.2, 0, .3), temp: 0, tint: 0 };
    if (k > n * .08) { r /= k; g /= k; b /= k; au.temp = C(-(r - b) * .7, -.12, .08); au.tint = C((g - (r + b) / 2) * 1.6, -.10, .10); } au.kv = kv; return au;
  }

  /* ---- geometri ---- */
  const ramme = P => (P.rot & 1) ? [kilde.height, kilde.width] : [kilde.width, kilde.height];
  function tilKilde(P, x, y) { // rammekoordinat 0..1 → kildekoordinat 0..1
    const [FW, FH] = ramme(P), a = -P.vinkel * Math.PI / 180; let qx = (x - .5) * FW, qy = (y - .5) * FH; const c = Math.cos(a), s = Math.sin(a); let px = qx * c - qy * s, py = qx * s + qy * c; const m = Math.max(FW, FH) / 2, dn = 1 + P.ph / 100 * .4 * px / m + P.pv / 100 * .4 * py / m; px /= dn; py /= dn;
    let u = px / FW + .5, v = py / FH + .5; if (P.fh) u = 1 - u; if (P.fv) v = 1 - v; return P.rot === 1 ? [v, 1 - u] : P.rot === 2 ? [1 - u, 1 - v] : P.rot === 3 ? [1 - v, u] : [u, v];
  }
  function indenfor(P, r) { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, 0], [.5, 1], [0, .5], [1, .5]]) { const [u, v] = tilKilde(P, r.x + r.w * i, r.y + r.h * j); if (u < -.0005 || v < -.0005 || u > 1.0005 || v > 1.0005) return false; } return true; }
  function felt(P) {
    let r = P.rect ? { ...P.rect } : { x: 0, y: 0, w: 1, h: 1 }; if (!P.vinkel && !P.pv && !P.ph) return r; if (indenfor(P, r)) return r;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2; let bedst = null;                      // skrump og træk evt. mod midten
    for (const t of [0, .25, .5, 1]) { const X = cx + (.5 - cx) * t, Y = cy + (.5 - cy) * t; let a = 0, b = 1; for (let i = 0; i < 18; i++) { const k = (a + b) / 2, q = { x: X - r.w * k / 2, y: Y - r.h * k / 2, w: r.w * k, h: r.h * k }; if (indenfor(P, q)) a = k; else b = k; } if (!bedst || a > bedst.k + .06) bedst = { k: a, x: X - r.w * a / 2, y: Y - r.h * a / 2, w: r.w * a, h: r.h * a }; }
    return { x: bedst.x, y: bedst.y, w: bedst.w, h: bedst.h };
  }
  function størrelse(P, fuldt) { const [w, h] = ramme(P), r = fuldt || felt(P); return [r.w * w, r.h * h]; }

  /* ---- tegn ---- */
  function kæde(P, r, før) {
    const W = r.W, Hh = r.H, lang = Math.max(W, Hh), px = [lang / 2048 / W * 1, lang / 2048 / Hh * 1], f = k => P[k] / 100;
    if (før) return r.src;
    const nh = M.hudf.length, menn = nh && (P.hud || P.glans || P.ansLys || P.ojne || P.poser || P.taender || P.laeber), him = P.himmel && M.himmel && M.himSum > .002 && hTex && hId === P.himmel;
    const k1 = [r.kv, M.ver, P.stoj, menn ? [P.hud, P.glans, P.ansLys, P.ojne, P.poser, P.taender, P.laeber].join() : 0, him ? [P.mv.himmel, P.himmel, P.hH, P.hS, P.hX, P.hSpejl, P.hLys, P.hDis, P.hSlor, P.hTemp, P.hEv, P.hStop].join() : 0].join('|');
    let t1 = r.src;
    if (menn || him || P.stoj) {
      if (!r.a) r.a = mål(W, Hh);
      if (r.k1 !== k1) {
        if (menn) { const w = W >> 1, h = Hh >> 1; if (!r.s1) { r.s1 = mål(w, h, 2, true); r.s2 = mål(w, h, 2, true); } const rad = Math.min(.03, Math.max(.004, (M.br || .2) * .055)) * Math.max(w, h);
          kør('sm1', r.s1, { T: r.src }); kør('sblur', r.s2, { T: r.s1.t[0], U: r.s1.t[1], d: [rad / w, 0] }); kør('sblur', r.s1, { T: r.s2.t[0], U: r.s2.t[1], d: [0, rad / h] }); kør('sab', r.s2, { T: r.s1.t[0], U: r.s1.t[1] }); kør('sblur', r.s1, { T: r.s2.t[0], U: r.s2.t[1], d: [rad / w, 0] }); kør('sblur', r.s2, { T: r.s1.t[0], U: r.s1.t[1], d: [0, rad / h] }); }
        const hv = []; for (let i = 0; i < 3; i++) hv.push(...(M.hudf[i] || [0, 0, 0]));
        let hk = [1, 1, 0, 0], ia = [.5, .5, .5], ho = [.5, .5, .5];
        if (him) { const zoom = Math.pow(2, -P.hS / 60), aspB = W / Hh, hb = M.hb * (1 - P.hStop / 100), dækH = Math.max(.12, hb); // himlen fylder bredden, men altid nok højde
          let sx = zoom, sy = sx / aspB * hInfo.asp; if (sy * dækH > 1) { const q = 1 / (sy * dækH); sx *= q; sy *= q; } hk = [sx * (P.hSpejl ? -1 : 1), sy, P.hX / 100 * .5, P.hH / 100 * .45]; ia = hInfo.avg; ho = hInfo.hor; }
        kør('trin1', r.a, { T: r.src, M: M.tex, F: M.F, G: M.G, A: r.s2 && r.s2.t[0], B: r.s2 && r.s2.t[1], S: hTex, HE: M.E, HF: M.Fo, hSpor: M.E ? 1 : 0, hMalt: P.mv.himmel ? 1 : 0, px, stoj: f('stoj'), nh: menn ? nh : 0, hudf: hv, hud: f('hud'), glans: f('glans'), ansLys: f('ansLys'), ojne: f('ojne'), poser: f('poser'), taender: f('taender'), laeber: f('laeber'), hstop: P.hStop ? M.hb * (1 - P.hStop / 100) : 2, himmel: him ? 1 : 0, hLys: f('hLys'), hDis: f('hDis'), hSlor: f('hSlor'), hEv: f('hEv') * 1.6, hTemp: f('hTemp'), hb: M.hb * (1 - P.hStop / 100), hk, hAvg: ia, sAvg: M.sAvg, hHor: ho });
        r.k1 = k1; r.kg = '';
      }
      t1 = r.a.t[0];
    }
    const kg = (t1 === r.src ? 'src' : k1) + r.kv;
    if (r.kg !== kg) { const k = 512 / lang, w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(Hh * k)); if (!r.g1) { r.g1 = mål(w, h, 1, true); r.g2 = mål(w, h, 1, true); }
      kør('gm', r.g1, { T: t1 }); const b = (d1, d2) => { kør('blur2', r.g2, { T: r.g1.t[0], d: [1 / w, 0], r1: d1, r2: d2 }); kør('blur2', r.g1, { T: r.g2.t[0], d: [0, 1 / h], r1: d1, r2: d2 }); }; b(5, 26); kør('gab', r.g2, { T: r.g1.t[0] }); kør('blur2', r.g1, { T: r.g2.t[0], d: [1 / w, 0], r1: 4, r2: 16 }); kør('blur2', r.g2, { T: r.g1.t[0], d: [0, 1 / h], r1: 4, r2: 16 }); r.kg = kg; }
    const A = P.loft ? auto() : null, q = P.loft / 100, nv = A ? [A.niv[0] * q, 1 - (1 - A.niv[1]) * q] : [0, 1], v = k => f(k) + (A && A[k] ? A[k] * q : 0);
    if (P.kurve) kurve(P.kurve); const mix = []; let mo = 0; for (let i = 0; i < 8; i++) { const m = P.mix && P.mix[i] || [0, 0, 0]; if (m[0] || m[1] || m[2]) mo = 1; mix.push(m[0] / 100, m[1] / 100, m[2] / 100); }
    let sw = [.299 + f('shR') * .6, .587 + f('shG') * .6, .114 + f('shB') * .6]; const ss = sw[0] + sw[1] + sw[2]; sw = Math.abs(ss) > .15 ? sw.map(x => x / ss) : [.299, .587, .114];
    const lf = M.sAvg, st = P.stem && lutId === P.stem;
    if (!r.t) r.t = mål(W, Hh);
    kør('tone', r.t, { T: t1, M: M.tex, G: r.g2.t[0], niv: nv, HE: M.E, hSpor: M.E ? 1 : 0, sAvg: M.sAvg || [.6, .7, .8], mst: lang / 1600, lysv: f('lysv'), koldv: f('koldv'), himD: f('himD'), K: P.kurve ? kurveTex : null, L: st ? lutTex : null, px, eksp: v('eksp'), kontrast: v('kontrast'), hoj: v('hoj'), skyg: v('skyg'), hvid: v('hvid'), sort: v('sort'), temp: v('temp'), tint: v('tint'), maet: v('maet'), levende: v('levende'), struk: v('struk'), klar: v('klar'), fin: v('fin'), skarp: v('skarp'), naer: f('naer'), fjern: f('fjern'), graense: 1 - (.05 + .9 * f('graense')), varmN: f('varmN'), varmF: f('varmF'), mLys: f('mLys'), bLys: f('bLys'), lov: f('lov'), gylden: f('gylden'), dis: v('dis'), taage: f('taage'), sh: P.sh ? 1 : 0, shw: sw, stemS: f('stemS'), hk: P.kurve ? 1 : 0, har3d: st ? 1 : 0, mixon: mo, mx: mix, lufts: [.80 * .5 + lf[0] * .5, .83 * .5 + lf[1] * .5, .87 * .5 + lf[2] * .5] });
    let ud = r.t.t[0];
    if (P.slor && M.tex && (P.slorKilde === 'dybde' ? M.dybde : M.motiv)) {
      const w = W >> 1, h = Hh >> 1, Rr = f('slor') * lang * .5 * .034; if (!r.c) { r.c = mål(w, h); r.b = mål(w, h); r.s = mål(W, Hh); }
      kør('coc', r.c, { T: ud, M: M.tex, kilde: P.slorKilde === 'dybde' ? 1 : 0, fo: f('slorF'), om: f('slorD'), sd: M.sd });
      kør('bokeh', r.b, { T: r.c.t[0], px: [1 / w, 1 / h], R: Rr, form: P.slorForm, lysp: f('slorLys') }); kør('bsam', r.s, { T: ud, U: r.b.t[0], C: r.c.t[0], R: Rr }); ud = r.s.t[0];
    }
    if (P.glod) {
      const w = Math.max(8, W >> 2), h = Math.max(8, Hh >> 2), a = lang / 4 * (.006 + .012 * f('glodS')), b = lang / 4 * (.030 + .075 * f('glodS')); if (!r.l1) { r.l1 = mål(w, h, 1, true); r.l2 = mål(w, h, 1, true); r.l3 = mål(w, h, 1, true); r.lu = mål(W, Hh); }
      kør('gud', r.l1, { T: ud, M: M.tex, px: [1 / W, 1 / Hh] }); kør('blur', r.l2, { T: r.l1.t[0], d: [a / w, 0] }); kør('blur', r.l3, { T: r.l2.t[0], d: [0, a / h] });
      kør('blur', r.l2, { T: r.l3.t[0], d: [b / w, 0] }); kør('blur', r.l1, { T: r.l2.t[0], d: [0, b / h] }); kør('gsam', r.lu, { T: ud, U: r.l3.t[0], V: r.l1.t[0], a: f('glod') }); ud = r.lu.t[0];
    }
    return ud;
  }
  function slut(P, tex, w, h, rect, o) {
    const [FW, FH] = ramme(P); gl.canvas.width !== w && (gl.canvas.width = w); gl.canvas.height !== h && (gl.canvas.height = h);
    const har = o.før ? 0 : forskydning(P); gl.clearColor(0, 0, 0, 0);
    kør('slut', { f: null, w, h }, { T: tex, D: dispTex, O: overTex, M: M.tex, rect: [rect.x, rect.y, rect.w, rect.h], F: [FW, FH], vinkel: P.vinkel * Math.PI / 180, pv: P.pv / 100 * .4, ph: P.ph / 100 * .4, r90: P.rot, fh: P.fh, fv: P.fv, vig: o.før || o.ram ? 0 : P.vig / 100, vigS: P.vigS / 100, korn: o.før ? 0 : P.korn / 100, kornS: P.kornS / 100, vis: o.vis ? 1 : 0, oKanal: o.vis === 'himmel' ? 1 : o.vis === 'motiv' ? 2 : 0, flip: 1, har, ud: [w, h], accent: o.accent || [.9, .2, .1] });
  }
  // "Ét tryk": effektens opskrift lægges oven i ens egne indstillinger, så begge dele kan ændres bagefter
  let opskrift = {}; function flet(P) {
    const e = P.eff && opskrift[P.eff]; if (!e) return P; const s = P.effS / 100, u = { ...P };
    const a = M.sAvg, kold = !M.har.himmel ? 1 : !a || M.himAndel < .004 ? 0 : Math.min(1, Math.max(0, ((a[2] - a[0]) / Math.max(.05, ...a) + .05) / .11)), himF = kold && .3 + .7 * kold, kF = M.har.himmel ? .45 + .55 * kold : 1;
    for (const k in e) { if (k === 'himD' && !P.himmel) { u.himD = Math.min(100, P.himD + e.himD * s * himF); continue; } if (k === 'koldv') { u.koldv = Math.min(100, P.koldv + e.koldv * s * kF); continue; } if (k === 'stem') { if (!P.stem) { u.stem = e.stem; u.stemS = (e.stemS || 60) * s; } continue; } if (k === 'stemS') continue; if (k === 'glodS') { if (!P.glod) u.glodS = e[k]; continue; } if (k === 'himD' && P.himmel) continue; if (k === 'slor' && (P.slor || (M.har.motiv && M.andel < .03) || M.andel > .8)) continue; if (k === 'loft') { u.loft = Math.max(P.loft, e.loft * Math.min(1, s * 1.25)); continue; } u[k] = Math.min(100, Math.max(-100, P[k] + e[k] * s)); }
    return u;
  }
  // lille prøvebillede til effektknapperne, med sin egen lille kæde
  let lR = null; function mini(P, n) { if (!lR || lR.kv !== kv) { sletR(lR); const s = skaleret(kilde, 360); lR = lavR(s, s.width, s.height); } P = { ...flet(P), rect: null, rot: P.rot, vinkel: 0, pv: 0, ph: 0, form: [], slank: 0, ojenstr: 0, smil: 0, korn: 0 }; const t = kæde(P, lR), [a, b] = ramme(P), r = a / b; slut(P, t, n, n, r > 1 ? { x: .5 - .5 / r, y: 0, w: 1 / r, h: 1 } : { x: 0, y: .5 - .5 * r, w: 1, h: r }, {}); return gl.canvas; }
  function tegn(P, o) { P = flet(P); const r = klar(), t = kæde(P, r, o.før); slut(P, t, o.w, o.h, o.ram || felt(P), o); }
  // Fuld størrelse: samme kæde på originalens opløsning
  function eksporter(P, maks) {
    P = flet(P);
    const s = kilde, r = lavR(s, s.width, s.height), t = kæde(P, r), [a, b] = størrelse(P), k = Math.min(1, maks / Math.max(a, b), Math.sqrt(16.5e6 / (a * b))), w = Math.max(1, Math.round(a * k)), h = Math.max(1, Math.round(b * k));
    slut(P, t, w, h, felt(P), {}); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(gl.canvas, 0, 0); sletR(r); return c;
  }
  function overlæg(a, w, h) { if (overTex) gl.deleteTexture(overTex); overTex = a ? tekst(w, h, gl.R8, gl.RED, gl.UNSIGNED_BYTE, a) : null; }
  return { NUL, flet, mini, set opskrift(o) { opskrift = o; }, init, sæt, ændret, maske, spor, pak, ansigter, sætHimmel, lut, lin, tegn, eksporter, overlæg, felt, størrelse, tilKilde, ramme, indenfor, M, skaleret, auto, set visStr(v) { visStr = v; }, get kilde() { return kilde; }, get tabt() { return gl.isContextLost(); }, get himmelId() { return hId; }, nulstilTex() { R = null; } };
})();
