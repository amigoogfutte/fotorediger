// Syr et hul sammen af ægte stykker af billedet: find lignende steder (PatchMatch), saml de hyppigste forskydninger, og skær stykkerne
// sammen dér, hvor sømmen ses mindst (graph cut, Boykov-Kolmogorov på et gitter). Ingen biblioteker, så den kan blive til WebAssembly.
typedef unsigned char u8; typedef float f32; typedef int i32; typedef unsigned u32;
#ifdef __wasm__
extern u8 __heap_base; static u32 top=0;
__attribute__((export_name("nulstil"))) void nulstil(void){top=((u32)&__heap_base+15)&~15u;}
__attribute__((export_name("tag"))) void*tag(u32 n){if(!top)nulstil();u32 p=top;top=(top+n+15)&~15u;u32 pg=(top+65535)>>16,nu=__builtin_wasm_memory_size(0);if(pg>nu&&__builtin_wasm_memory_grow(0,pg-nu)==(u32)-1)return 0;return(void*)p;}
#define EX(n) __attribute__((export_name(#n)))
void*memset(void*p,int v,__SIZE_TYPE__ n){__asm__("local.get 0\n local.get 1\n local.get 2\n memory.fill 0"); return p;}
#else
#include <stdlib.h>
static void*tag(size_t n){return malloc(n+16);} 
#define EX(n)
#endif
static u32 sd=12345; static inline u32 rn(u32 n){sd^=sd<<13;sd^=sd>>17;sd^=sd<<5;return n?sd%n:0;}
static inline f32 fab(f32 x){return x<0?-x:x;} static inline i32 cl(i32 x,i32 a,i32 b){return x<a?a:x>b?b:x;}
static void nul(void*p,u32 n){u8*q=p;while(n--)*q++=0;}
static f32 eks(f32 x){ // e^-x, groft
  if(x>20)return 0;f32 y=1+x/64;y*=y;y*=y;y*=y;y*=y;y*=y;y*=y;return 1/y;}
#define PR 3
static i32 W,H; static f32*Q,*B;
static f32 dst(const f32*A,i32 i,i32 j,f32 b){i32 X=i%W,Y=i/W;f32 dx=j%W-X,dy=j/W-Y,t=(dx*dx+2*dy*dy)*.012f;
  for(i32 e=-PR;e<=PR;e++){i32 yy=Y+e;if(yy<0||yy>=H)continue;for(i32 f=-PR;f<=PR;f++){i32 xx=X+f;if(xx<0||xx>=W)continue;const f32*p=A+(yy*W+xx)*3,*q=Q+(j+e*W+f)*3;f32 a=p[0]-q[0],c=p[1]-q[1],d=p[2]-q[2];t+=a*a+c*c+d*d;}if(t>b)return t;}return t;}
static void pm(const f32*A,const i32*mal,i32 nm,const u8*er,const u8*gy,const i32*kil,i32 nk,i32*nn,f32*co,i32 mind,i32 it){
  i32 m2=mind*mind;
  #define LOV(i,c) ((c)>=0&&(c)<W*H&&gy[c]&&(!m2||({i32 u=(c)%W-(i)%W,v=(c)/W-(i)/W;u*u+v*v>=m2;})))
  for(i32 t=0;t<nm;t++){i32 i=mal[t];co[i]=1e18f;nn[i]=-1;for(i32 k=0;k<12;k++){i32 c=kil[rn(nk)];if(LOV(i,c)){f32 z=dst(A,i,c,co[i]);if(z<co[i]){co[i]=z;nn[i]=c;}}}}
  for(i32 g=0;g<it;g++){i32 fr=!(g&1),d=fr?-1:1;for(i32 t=0;t<nm;t++){i32 i=mal[fr?t:nm-1-t],X=i%W,Y=i/W;f32 b=co[i];i32 q=nn[i];
    #define PROV(c) {i32 c_=(c);if(c_!=q&&LOV(i,c_)){f32 z=dst(A,i,c_,b);if(z<b){b=z;q=c_;}}}
    if(X+d>=0&&X+d<W&&er[i+d]&&nn[i+d]>=0)PROV(nn[i+d]-d) if(Y+d>=0&&Y+d<H&&er[i+d*W]&&nn[i+d*W]>=0)PROV(nn[i+d*W]-d*W)
    if(q>=0)for(i32 R=(W>H?W:H)/2;R>=1;R>>=1){i32 y=cl(q/W+(i32)rn(2*R+1)-R,PR,H-PR-1),x=cl(q%W+(i32)rn(2*R+1)-R,PR,W-PR-1);PROV(y*W+x)}
    co[i]=b;nn[i]=q;}}}
static void blur(f32*a,i32 w,i32 h,i32 ch,i32 r,f32*t){ // kasse, vandret og lodret
  for(i32 y=0;y<h;y++)for(i32 c=0;c<ch;c++){f32 s=0;i32 n=0;f32*p=a+(y*w)*ch+c;for(i32 x=0;x<r&&x<w;x++){s+=p[x*ch];n++;}for(i32 x=0;x<w;x++){if(x+r<w){s+=p[(x+r)*ch];n++;}if(x-r-1>=0){s-=p[(x-r-1)*ch];n--;}t[(y*w+x)*ch+c]=s/n;}}
  for(i32 x=0;x<w;x++)for(i32 c=0;c<ch;c++){f32 s=0;i32 n=0;f32*p=t+x*ch+c;for(i32 y=0;y<r&&y<h;y++){s+=p[y*w*ch];n++;}for(i32 y=0;y<h;y++){if(y+r<h){s+=p[(y+r)*w*ch];n++;}if(y-r-1>=0){s-=p[(y-r-1)*w*ch];n--;}a[(y*w+x)*ch+c]=s/n;}}}
static i32 toppe(f32*hi,f32*tm,i32 K,i32 nms,i32*uy,i32*ux){i32 w=2*W+1,h=2*H+1,n=0;blur(hi,w,h,1,1,tm);blur(hi,w,h,1,1,tm);
  for(;n<K;n++){f32 b=1e-7f;i32 j=-1;for(i32 i=0;i<w*h;i++)if(hi[i]>b){b=hi[i];j=i;}if(j<0)break;i32 y=j/w,x=j%w;uy[n]=y-H;ux[n]=x-W;for(i32 e=cl(y-nms,0,h-1);e<=cl(y+nms,0,h-1);e++)for(i32 f=cl(x-nms,0,w-1);f<=cl(x+nms,0,w-1);f++)hi[e*w+f]=0;}return n;}
/* ---- graph cut på gitter ---- */
static i32 gw,gh,gn,*cap,*tr,*nx,*ts,*di,*orp; static signed char*tree,*par; static i32 D4[4],qf,qb,TID,no,oh;
#define TERM 4
#define ORP 5
static inline void akt(i32 i){if(nx[i]==-2){nx[i]=-1;if(qb>=0)nx[qb]=i;else qf=i;qb=i;}}
static inline i32 naeste(void){while(qf>=0){i32 i=qf;qf=nx[i];if(qf<0)qb=-1;nx[i]=-2;if(tree[i])return i;}return -1;}
static inline i32 kant(i32 i,i32 d){i32 x=i%gw;return d==0?x>0:d==1?x<gw-1:d==2?i>=gw:i<gn-gw;}
static void forael(i32 i){par[i]=ORP;orp[no++]=i;}
static void adopter(i32 i){i32 s=tree[i],bd=-1,bk=0x7fffffff;
  for(i32 d=0;d<4;d++){if(!kant(i,d))continue;i32 j=i+D4[d];if((s==1?cap[j*4+(d^1)]:cap[i*4+d])<=0||tree[j]!=s||par[j]<0)continue;
    i32 k=0,j2=j;for(;;){if(ts[j2]==TID){k+=di[j2];break;}i32 p=par[j2];k++;if(p==TERM){ts[j2]=TID;di[j2]=1;break;}if(p==ORP||p<0){k=0x7fffffff;break;}j2+=D4[p];}
    if(k<0x7fffffff){if(k<bk){bk=k;bd=d;}for(j2=j;ts[j2]!=TID;j2+=D4[(i32)par[j2]]){ts[j2]=TID;di[j2]=k--;}}}
  if(bd>=0){par[i]=bd;ts[i]=TID;di[i]=bk+1;}
  else{ts[i]=0;for(i32 d=0;d<4;d++){if(!kant(i,d))continue;i32 j=i+D4[d];if(tree[j]!=s||par[j]<0)continue;if((s==1?cap[j*4+(d^1)]:cap[i*4+d])>0)akt(j);if(par[j]<4&&par[j]==(d^1))forael(j);}tree[i]=0;par[i]=-1;}}
static void flow(void){qf=qb=-1;TID=1;for(i32 i=0;i<gn;i++){nx[i]=-2;ts[i]=0;par[i]=-1;tree[i]=0;}
  for(i32 i=0;i<gn;i++)if(tr[i]){tree[i]=tr[i]>0?1:2;par[i]=TERM;di[i]=1;akt(i);}
  i32 cur=-1;for(;;){i32 i=cur;if(i>=0&&!tree[i])i=-1;if(i<0)i=naeste();if(i<0)break;i32 a=-1,ad=0;
    for(i32 d=0;d<4;d++){if(!kant(i,d))continue;i32 j=i+D4[d];
      if(tree[i]==1){if(cap[i*4+d]<=0)continue;if(!tree[j]){tree[j]=1;par[j]=d^1;ts[j]=ts[i];di[j]=di[i]+1;akt(j);}else if(tree[j]==2){a=i;ad=d;break;}else if(ts[j]<=ts[i]&&di[j]>di[i]){par[j]=d^1;ts[j]=ts[i];di[j]=di[i]+1;}}
      else{if(cap[j*4+(d^1)]<=0)continue;if(!tree[j]){tree[j]=2;par[j]=d^1;ts[j]=ts[i];di[j]=di[i]+1;akt(j);}else if(tree[j]==1){a=j;ad=d^1;break;}else if(ts[j]<=ts[i]&&di[j]>di[i]){par[j]=d^1;ts[j]=ts[i];di[j]=di[i]+1;}}}
    TID++;
    if(a>=0){cur=i;i32 b=a+D4[ad],f=cap[a*4+ad],k;
      for(k=a;par[k]!=TERM;k+=D4[(i32)par[k]]){i32 p=k+D4[(i32)par[k]],c=cap[p*4+(par[k]^1)];if(c<f)f=c;}if(tr[k]<f)f=tr[k];
      for(k=b;par[k]!=TERM;k+=D4[(i32)par[k]]){i32 c=cap[k*4+par[k]];if(c<f)f=c;}if(-tr[k]<f)f=-tr[k];
      no=oh=0;cap[a*4+ad]-=f;cap[b*4+(ad^1)]+=f;
      for(k=a;par[k]!=TERM;){i32 pd=par[k],p=k+D4[pd];cap[k*4+pd]+=f;cap[p*4+(pd^1)]-=f;if(!cap[p*4+(pd^1)])forael(k);k=p;}tr[k]-=f;if(!tr[k])forael(k);
      for(k=b;par[k]!=TERM;){i32 pd=par[k],p=k+D4[pd];cap[p*4+(pd^1)]+=f;cap[k*4+pd]-=f;if(!cap[k*4+pd])forael(k);k=p;}tr[k]+=f;if(!tr[k])forael(k);
      while(oh<no)adopter(orp[oh++]);
    }else cur=-1;}}
/* ---- mærker ---- */
static i32 *LY,*LX,x0,y0_,SK; static const u8*OK;
static inline i32 som1(i32 p,i32 a,i32 b){i32 u=p+LY[a]*W+LX[a],v=p+LY[b]*W+LX[b];const f32*c=Q+u*3,*d=Q+v*3;return (i32)((fab(c[0]-d[0])+fab(c[1]-d[1])+fab(c[2]-d[2]))*4);}
static u8*GY; // gyldig: maerke n paa plads p
static inline i32 som(i32 p,i32 q,i32 pi,i32 qi,i32 a,i32 b){if(a==b)return 0;i32 s=SK;s+=(GY[a*gn+pi]&&GY[b*gn+pi])?som1(p,a,b):0;s+=(GY[a*gn+qi]&&GY[b*gn+qi])?som1(q,a,b):0;return s;}
// in: Q kendt billede (w*h*3), B modellens billede, L hul. ud: oy,ox forskydning pr. punkt, fejl pr. punkt. Returnerer antal maerker
EX(sy) i32 sy(i32 w,i32 h,f32*Q_,f32*B_,const u8*L,i32*oy,i32*ox,i32 K1,i32 K2,f32 lam,f32 mu,i32 skift,i32 runder){
  W=w;H=h;Q=Q_;B=B_;SK=skift*4;sd=12345;i32 n=w*h;u8*ok=tag(n),*ok2=tag(n),*ri=tag(n);f32*tmp=tag((2*w+1)*(2*h+1)*4+n*12),*S=tag((w+1)*(h+1)*4);
  for(i32 y=0;y<h;y++)for(i32 x=0;x<w;x++){u8 g=1;for(i32 e=-1;e<2;e++)for(i32 f=-1;f<2;f++){i32 Y=y+e,X=x+f;if(Y>=0&&X>=0&&Y<h&&X<w&&L[Y*w+X])g=0;}ok[y*w+x]=g;}
  i32*I=(i32*)S;nul(I,(w+1)*(h+1)*4);for(i32 y=0;y<h;y++){i32 s=0;for(i32 x=0;x<w;x++){s+=!ok[y*w+x];I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+s;}}
  i32*kil=tag(n*4),nk=0,*mal=tag(n*4),nm=0,*mr=tag(n*4),nr=0;i32 RI=(w>h?w:h)*22/100;
  #define SUM(a,b,c,d) (I[(d)*(w+1)+(c)]-I[(b)*(w+1)+(c)]-I[(d)*(w+1)+(a)]+I[(b)*(w+1)+(a)])
  for(i32 y=0;y<h;y++)for(i32 x=0;x<w;x++){i32 i=y*w+x;ok2[i]=x>=PR&&y>=PR&&x<w-PR&&y<h-PR&&!SUM(x-PR,y-PR,x+PR+1,y+PR+1);if(ok2[i])kil[nk++]=i;if(L[i])mal[nm++]=i;ri[i]=ok2[i]&&SUM(cl(x-RI,0,w),cl(y-RI,0,h),cl(x+RI+1,0,w),cl(y+RI+1,0,h))>0;if(ri[i])mr[nr++]=i;}
  if(nk<200||!nm)return 0;
  i32*nn=tag(n*4);f32*co=tag(n*4),*hi=tag((2*w+1)*(2*h+1)*4);LY=tag((K1+K2+1)*4);LX=tag((K1+K2+1)*4);LY[0]=LX[0]=0;i32 nl=1,*ty=tag(400),*tx=tag(400);
  pm(B,mal,nm,L,ok2,kil,nk,nn,co,0,6);nul(hi,(2*w+1)*(2*h+1)*4);for(i32 t=0;t<nm;t++){i32 i=mal[t],j=nn[i];if(j>=0)hi[(j/w-i/w+h)*(2*w+1)+j%w-i%w+w]+=eks(co[i]/147/400);}
  i32 k=toppe(hi,tmp,K1,3,ty,tx);for(i32 a=0;a<k;a++){LY[nl]=ty[a];LX[nl++]=tx[a];}
  i32 md=(w>h?w:h)/20;if(md<8)md=8;pm(Q,mr,nr,ri,ok2,kil,nk,nn,co,md,4);nul(hi,(2*w+1)*(2*h+1)*4);
  for(i32 t=0;t<nr;t++){i32 i=mr[t],j=nn[i];if(j<0)continue;const f32*q=Q+i*3;f32 g=0;for(i32 c=0;c<3;c++)g+=fab(4*q[c]-q[c-3]-q[c+3]-q[c-3*w]-q[c+3*w]);g/=3;if(g>20)g=20;hi[(j/w-i/w+h)*(2*w+1)+j%w-i%w+w]+=eks(co[i]/147/200)*g;}
  k=toppe(hi,tmp,K2,3,ty,tx);for(i32 a=0;a<k;a++){i32 d=0;for(i32 b=1;b<nl;b++)if(LY[b]-ty[a]<3&&ty[a]-LY[b]<3&&LX[b]-tx[a]<3&&tx[a]-LX[b]<3)d=1;if(!d){LY[nl]=ty[a];LX[nl++]=tx[a];}}
  i32 a0=w,b0=h,a1=-1,b1=-1;for(i32 t=0;t<nm;t++){i32 x=mal[t]%w,y=mal[t]/w;if(x<a0)a0=x;if(x>a1)a1=x;if(y<b0)b0=y;if(y>b1)b1=y;}
  a0=cl(a0-1,0,w-1);b0=cl(b0-1,0,h-1);a1=cl(a1+1,0,w-1);b1=cl(b1+1,0,h-1);gw=a1-a0+1;gh=b1-b0+1;gn=gw*gh;D4[0]=-1;D4[1]=1;D4[2]=-gw;D4[3]=gw;
  // blødt billede til sammenligning med modellen
  f32*Bb=tag(n*12),*Qb=tag(n*12),*vb=tag(n*4);for(i32 i=0;i<n;i++){vb[i]=ok[i];for(i32 c=0;c<3;c++){Bb[i*3+c]=B[i*3+c];Qb[i*3+c]=ok[i]?Q[i*3+c]:0;}}
  for(i32 g=0;g<2;g++){blur(Bb,w,h,3,1,tmp);blur(Qb,w,h,3,1,tmp);blur(vb,w,h,1,1,tmp);}for(i32 i=0;i<n;i++)for(i32 c=0;c<3;c++)Qb[i*3+c]/=vb[i]>1e-3f?vb[i]:1e-3f;
  i32*DC=tag(nl*gn*4);GY=tag(nl*gn);u8*l=tag(gn);cap=tag(gn*16);tr=tag(gn*4);nx=tag(gn*4);ts=tag(gn*4);di=tag(gn*4);orp=tag(gn*8);tree=tag(gn);par=tag(gn);if(!par)return -1;
  const i32 INF=4000000;for(i32 a=0;a<nl;a++)for(i32 y=0;y<gh;y++)for(i32 x=0;x<gw;x++){i32 pi=y*gw+x,p=(y+b0)*w+x+a0,yy=y+b0+LY[a],xx=x+a0+LX[a],g=yy>=0&&yy<h&&xx>=0&&xx<w&&ok[yy*w+xx];if(!a)g=!L[p];GY[a*gn+pi]=g;
    if(!L[p])DC[a*gn+pi]=a?INF:0;else if(!a||!g)DC[a*gn+pi]=INF;else{const f32*u=Qb+(yy*w+xx)*3,*v=Bb+p*3;f32 d=fab(u[0]-v[0])+fab(u[1]-v[1])+fab(u[2]-v[2]);if(d>160)d=160;const f32*u2=Q+(yy*w+xx)*3,*v2=B+p*3;f32 d2=fab(u2[0]-v2[0])+fab(u2[1]-v2[1])+fab(u2[2]-v2[2]);if(d2>150)d2=150;d+=mu*d2;f32 af=LY[a]*LY[a]+LX[a]*LX[a];DC[a*gn+pi]=(i32)(4*(lam*d+.00012f*af));}}
  for(i32 i=0;i<gn;i++){i32 b=0,v=DC[i];for(i32 a=1;a<nl;a++)if(DC[a*gn+i]<v){v=DC[a*gn+i];b=a;}l[i]=b;}
  u8*l2=tag(gn);
  #define PX(i) (((i)/gw+b0)*w+(i)%gw+a0)
  for(i32 g=0;g<runder;g++){i32 aend=0;for(i32 a=1;a<nl;a++){
    nul(cap,gn*16);i32 bar=0;for(i32 i=0;i<gn;i++){i32 d1=DC[a*gn+i],d0=DC[l[i]*gn+i];if(l[i]==a)d0=d1=0;tr[i]=d1-d0;if(d1<INF)bar++;}if(!bar)continue;
    double e=0;
    for(i32 i=0;i<gn;i++)for(i32 d=1;d<4;d+=2){if(!kant(i,d))continue;i32 j=i+D4[d];if(l[i]==0&&l[j]==0)continue;i32 p=PX(i),q=PX(j),A=som(p,q,i,j,l[i],l[j]),C=som(p,q,i,j,a,l[j]),Bc=som(p,q,i,j,l[i],a);tr[i]+=C-A;tr[j]-=C;i32 c=Bc+C-A;if(c>0)cap[i*4+d]+=c;}
    flow();i32 nyt=0;for(i32 i=0;i<gn;i++){l2[i]=(tree[i]==2&&GY[a*gn+i]&&L[PX(i)])?a:l[i];nyt+=l2[i]!=l[i];}if(!nyt)continue;
    // kun hvis det faktisk blev bedre
    double E0=0,E1=0;for(i32 i=0;i<gn;i++){E0+=DC[l[i]*gn+i];E1+=DC[l2[i]*gn+i];for(i32 d=1;d<4;d+=2)if(kant(i,d)){i32 j=i+D4[d];if(l[i]!=l[j])E0+=som(PX(i),PX(j),i,j,l[i],l[j]);if(l2[i]!=l2[j])E1+=som(PX(i),PX(j),i,j,l2[i],l2[j]);}}
    if(E1<E0){for(i32 i=0;i<gn;i++)l[i]=l2[i];aend+=nyt;}(void)e;}
    if(!aend)break;}
  for(i32 i=0;i<n;i++)oy[i]=ox[i]=0;for(i32 i=0;i<gn;i++){i32 p=PX(i);oy[p]=LY[l[i]];ox[p]=LX[l[i]];}
  return nl;}

/* ---- vaev et moenster ----
   D: detaljerne alene (uden lys og skygge), K: hvor ren kilden er (0-1), CQ/CB: farven i store traek hos kilde og maal,
   EQ/TF: uro hos kilden og den uro, maalet burde have. Finder forskydninger, der daekker hullet med rene kilder, og skaerer dem sammen. */
EX(vaev) i32 vaev(i32 w,i32 h,f32*D,const f32*K,const f32*CQ,const f32*CB,const f32*EQ,const f32*TF,const u8*L,i32*oy,i32*ox,i32 K1,i32 K2,i32 skift,i32 runder){
  W=w;H=h;Q=D;SK=skift*4;sd=777;i32 n=w*h;u8*ok=tag(n),*ok2=tag(n),*ri=tag(n);f32*tmp=tag((2*w+1)*(2*h+1)*4+n*12);
  for(i32 y=0;y<h;y++)for(i32 x=0;x<w;x++){u8 g=1;for(i32 e=-1;e<2;e++)for(i32 f=-1;f<2;f++){i32 Y=y+e,X=x+f;if(Y>=0&&X>=0&&Y<h&&X<w&&L[Y*w+X])g=0;}ok[y*w+x]=g;}
  i32*mal=tag(n*4),nm=0,*kil=tag(n*4),nk=0,*mr=tag(n*4),nr=0;i32 a0=w,b0=h,a1=-1,b1=-1;
  for(i32 y=0;y<h;y++)for(i32 x=0;x<w;x++){i32 i=y*w+x;if(L[i]){mal[nm++]=i;if(x<a0)a0=x;if(x>a1)a1=x;if(y<b0)b0=y;if(y>b1)b1=y;}ok2[i]=x>=PR&&y>=PR&&x<w-PR&&y<h-PR&&ok[i]&&K[i]>.9f;if(ok2[i]){kil[nk++]=i;}ri[i]=ok2[i];if(ri[i])mr[nr++]=i;}
  if(!nm||nk<150)return 0;
  #define PRIS(p,s) ({const f32*u=CQ+(s)*3,*v=CB+(p)*3;f32 lu=u[0]*.114f+u[1]*.587f+u[2]*.299f+8,lv=v[0]*.114f+v[1]*.587f+v[2]*.299f+8,g=lv/lu,c_=fab(u[0]*g-v[0])+fab(u[1]*g-v[1])+fab(u[2]*g-v[2]);f32 l_=fab(lv-lu);if(g>2.1f||g<.48f)l_+=400;f32 e=EQ[s]-TF[p];e=e<0?-1.5f*e:e*(1+e*.25f);f32 r_=(1-K[s])*220+c_*2.2f+l_*.35f+e*5;r_>400?400:r_;})
  LY=tag((K1+K2+1)*4);LX=tag((K1+K2+1)*4);LY[0]=LX[0]=0;i32 nl=1,*ty=tag(400),*tx=tag(400);
  // moenstrets egne spring
  i32*nn=tag(n*4);f32*co=tag(n*4),*hi=tag((2*w+1)*(2*h+1)*4);i32 md=(w>h?w:h)/22;if(md<8)md=8;pm(D,mr,nr,ri,ok2,kil,nk,nn,co,md,4);nul(hi,(2*w+1)*(2*h+1)*4);
  for(i32 t=0;t<nr;t++){i32 i=mr[t],j=nn[i];if(j>=0)hi[(j/w-i/w+h)*(2*w+1)+j%w-i%w+w]+=eks(co[i]/147/40);}
  i32 k=toppe(hi,tmp,K1,3,ty,tx);
  // hvor god er en forskydning for hele hullet? tag dem, der tilsammen daekker bedst
  i32 ns=nm<900?nm:900,*pr=tag(ns*4);f32*bed=tag(ns*4);for(i32 a=0;a<ns;a++){pr[a]=mal[(i32)((f32)a*nm/ns)];bed[a]=400;}
  for(i32 a=0;a<k&&nl<=K1;a++){f32 g=0;for(i32 t=0;t<ns;t++){i32 p=pr[t],y=p/w+ty[a],x=p%w+tx[a];if(y<0||x<0||y>=h||x>=w||!ok[y*w+x])continue;f32 c=PRIS(p,y*w+x);if(c<400)g+=400-c;}if(g<ns*6)continue;LY[nl]=ty[a];LX[nl++]=tx[a];for(i32 t=0;t<ns;t++){i32 p=pr[t],y=p/w+ty[a],x=p%w+tx[a];if(y<0||x<0||y>=h||x>=w||!ok[y*w+x])continue;f32 c=PRIS(p,y*w+x)+20;if(c<bed[t])bed[t]=c;}}
  i32 st=(w>h?w:h)/40;if(st<4)st=4;for(i32 g=0;g<K2;g++){f32 bg=ns*1.5f;i32 by=0,bx=0;for(i32 f=0;f<420;f++){i32 p=pr[rn(ns)],s=kil[rn(nk)],dy=s/w-p/w,dx=s%w-p%w;f32 v=0;for(i32 t=f&1;t<ns;t+=2){i32 q=pr[t],y=q/w+dy,x=q%w+dx;if(y<0||x<0||y>=h||x>=w||!ok[y*w+x])continue;f32 c=PRIS(q,y*w+x)+fab(dy)*.12f;if(c<bed[t])v+=bed[t]-c;}v*=2;if(v>bg){bg=v;by=dy;bx=dx;}}
    if(!by&&!bx)break;LY[nl]=by;LX[nl++]=bx;for(i32 t=0;t<ns;t++){i32 q=pr[t],y=q/w+by,x=q%w+bx;if(y<0||x<0||y>=h||x>=w||!ok[y*w+x])continue;f32 c=PRIS(q,y*w+x)+fab(by)*.12f;if(c<bed[t])bed[t]=c;}}
  a0=cl(a0-1,0,w-1);b0=cl(b0-1,0,h-1);a1=cl(a1+1,0,w-1);b1=cl(b1+1,0,h-1);gw=a1-a0+1;gh=b1-b0+1;gn=gw*gh;D4[0]=-1;D4[1]=1;D4[2]=-gw;D4[3]=gw;
  i32*DC=tag(nl*gn*4);GY=tag(nl*gn);u8*l=tag(gn);cap=tag(gn*16);tr=tag(gn*4);nx=tag(gn*4);ts=tag(gn*4);di=tag(gn*4);orp=tag(gn*8);tree=tag(gn);par=tag(gn);if(!par)return -1;const i32 INF=4000000;
  for(i32 a=0;a<nl;a++)for(i32 y=0;y<gh;y++)for(i32 x=0;x<gw;x++){i32 pi=y*gw+x,p=(y+b0)*w+x+a0,yy=y+b0+LY[a],xx=x+a0+LX[a],g=yy>=0&&yy<h&&xx>=0&&xx<w&&ok[yy*w+xx];if(!a)g=!L[p];GY[a*gn+pi]=g;if(!L[p])DC[a*gn+pi]=a?INF:0;else if(!a||!g)DC[a*gn+pi]=INF;else DC[a*gn+pi]=(i32)(.5f*(PRIS(p,yy*w+xx)+fab(LY[a])*.12f));}
  for(i32 i=0;i<gn;i++){i32 b=0,v=DC[i];for(i32 a=1;a<nl;a++)if(DC[a*gn+i]<v){v=DC[a*gn+i];b=a;}l[i]=b;}
  u8*l2=tag(gn);
  for(i32 g=0;g<runder;g++){i32 aend=0;for(i32 a=1;a<nl;a++){nul(cap,gn*16);i32 bar=0;for(i32 i=0;i<gn;i++){i32 d1=DC[a*gn+i],d0=DC[l[i]*gn+i];if(l[i]==a)d0=d1=0;tr[i]=d1-d0;if(d1<INF)bar++;}if(!bar)continue;
    for(i32 i=0;i<gn;i++)for(i32 d=1;d<4;d+=2){if(!kant(i,d))continue;i32 j=i+D4[d];if(l[i]==0&&l[j]==0)continue;i32 p=PX(i),q=PX(j),A=som(p,q,i,j,l[i],l[j]),C=som(p,q,i,j,a,l[j]),Bc=som(p,q,i,j,l[i],a);tr[i]+=C-A;tr[j]-=C;i32 c=Bc+C-A;if(c>0)cap[i*4+d]+=c;}
    flow();i32 nyt=0;for(i32 i=0;i<gn;i++){l2[i]=(tree[i]==2&&GY[a*gn+i]&&L[PX(i)])?a:l[i];nyt+=l2[i]!=l[i];}if(!nyt)continue;
    double E0=0,E1=0;for(i32 i=0;i<gn;i++){E0+=DC[l[i]*gn+i];E1+=DC[l2[i]*gn+i];for(i32 d=1;d<4;d+=2)if(kant(i,d)){i32 j=i+D4[d];if(l[i]!=l[j])E0+=som(PX(i),PX(j),i,j,l[i],l[j]);if(l2[i]!=l2[j])E1+=som(PX(i),PX(j),i,j,l2[i],l2[j]);}}
    if(E1<E0){for(i32 i=0;i<gn;i++)l[i]=l2[i];aend+=nyt;}}if(!aend)break;}
  for(i32 i=0;i<n;i++)oy[i]=ox[i]=0;for(i32 i=0;i<gn;i++){i32 p=PX(i);oy[p]=LY[l[i]];ox[p]=LX[l[i]];}return nl;}
