// Hesap modeli. Sayfa (index.html), karne (karne.mjs) ve sınamalar (sina*.mjs) aynı dosyayı kullanır.
export const STAT=[{k:'of',ad:'Ofsayt',i:0},{k:'su',ad:'Şut',i:1},{k:'is',ad:'İsabetli şut',i:2},{k:'kart',ad:'Kart'},{k:'ko',ad:'Korner',i:5},{k:'fa',ad:'Faul',i:6},{k:'gol',ad:'Gol'},{k:'kur',ad:'Kaleci kurtarışı',i:9}];
export const SI=Object.fromEntries(STAT.map(s=>[s.k,s]));
// Takımı lig ortalamasına çeken ağırlık, maç sayısı cinsinden. Sayısına göre değişir: şut takımdan takıma çok, kart az fark eder (sina-takim.mjs)
export const KS={of:10,su:5,is:5,kart:20,ko:10,fa:5,gol:10,kur:10};
// Sınamaların değiştirip denediği ayarlar. xg: takımın hücum/savunma gücünde gol beklentisinin payı; gh: hakemin geçen sezonki maçlarının ağırlığı; kh: hakemi ortalamaya çeken ağırlık
// Değerler sina-yeni.mjs'ten: ikisi de iki sezonda sonraki maçları daha iyi tahmin ettirdi.
// gt: takımın geçen sezonki gücünün (aynı ligdeyse) başlangıç noktasına payı; yari: maçın ağırlığının yarıya indiği gün sayısı (0: bütün maçlar eşit)
export const AYAR={xg:0.6,gh:1,kh:20,gt:0.75,yari:0,capraz:1};
// Bir sayının tahminine öbür sayılardaki güç de karışır (korner gücü gole, faul karta…): [kendi 8 sayı, rakibin 8 sayısı], STAT sırasıyla.
// Geçen sezonun 4.356 maçından öğrenildi, bu sezon sınandı (sina-capraz.mjs). Ofsayt, isabetli şut ve faulde fark çıkmadı.
export const CAPRAZ={"su":[-0.02,-0.2,0.12,0.06,-0.01,-0.06,0.03,0.14,0.01,-0.06,-0.13,0.02,0.02,0,-0.05,-0.17],"kart":[0,-0.06,0.07,-0.32,0.06,0.25,-0.17,-0.03,0,0.04,0.03,0.02,0.06,-0.01,0.05,0.09],"ko":[0.01,0.07,0.11,0.09,-0.48,-0.06,0.2,0.05,0.01,-0.04,-0.09,-0.01,-0.02,0.09,-0.09,-0.1],"gol":[0.02,0.18,0.02,-0.04,0.12,-0.11,-0.29,0.07,0,-0.06,-0.09,0.07,0,0.08,-0.12,0.1],"kur":[0.02,-0.02,-0.04,0.01,-0.02,0.01,-0.08,-0.55,0,0.31,-0.14,0.03,0.01,0.01,0.23,0.11]};
// Geçen sezonu bilinen takımda başlangıç noktası daha güvenilirdir, sayı ona daha çok çekilir (sina-takim-gecen.mjs: sekiz istatistikte de iyileştirdi; son maçlara ağırlık vermek kötüleştirdi)
export const KSG={of:10,su:10,is:12,kart:40,ko:15,fa:8,gol:10,kur:18};
export const ILK=10; // takım satırında ilk yarı sayılarının başladığı yer (cek.mjs: 10 sayı maçın tamamı, 10 sayı ilk yarı)
// Bir takımın maçtaki sayısı; kaynak vermediyse null
export function deger(m,yan,k){if(k==='gol')return yan?m.ga:m.gh;const s=m.s?.[yan];if(!s)return null;return k==='kart'?s[3]+s[4]:s[SI[k].i]??null;}
export const xgDeger=(m,yan)=>m.s?.[yan]?.[7]??null;
export const toplam=(m,k)=>{const a=deger(m,0,k),b=deger(m,1,k);return a==null||b==null?null:a+b;};
// Aynı hakem kaynakta iki adla geçer (D. Makkelie, Danny Makkelie). Ülke içinde soyadı ve ilk adı tutanlar tek ada toplanır.
export const ULKE={40:39,79:78,136:135,141:140};
// Avrupa kupaları (Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi): lig gibi hesaplanır; eleme turları alınmaz (api.mjs)
export const KUPA_LIG=new Set([2,3,848]);
// Avrupa kupasındaki hakemin ülkesi → o ülkenin ligi: aynı hakem ülkesindeki maçlarıyla tek kişi sayılsın
const HAKEM_ULKE={England:39,Germany:78,Italy:135,France:61,Spain:140,Turkey:203,'Türkiye':203,Netherlands:88,Portugal:94,Belgium:144,Denmark:119,Scotland:179};
// Takımın ligi: ülke ligi önce gelir; yalnız Avrupa kupasında oynayan takımın ligi o kupadır
const TL=new WeakMap();
export function takimLig(V){let o=TL.get(V.m);if(o)return o;o={};
  for(const m of V.m)for(const t of [m.h,m.a])if(!(t in o)||KUPA_LIG.has(o[t])&&!KUPA_LIG.has(m.l))o[t]=m.l;
  TL.set(V.m,o);return o;}
export function hakemBirlestir(veri){
  const ligi=takimLig(veri),kok={};
  const duz=r=>r.replace(/[ıİ]/g,'i').replace(/ø/gi,'o').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[\s.]+/).filter(Boolean);
  const TAKMA={'Bobby Madley':'Robert Madley','J. Munuera':'Juan Martinez Munuera'}; // aynı kişi, farklı ilk ad
  const hepsi=[...veri.m,...(veri.hg||[]),...Object.values(veri.d||{}).flat(),...Object.values(veri.h2h||{}).flat()].filter(m=>m.r);
  // Avrupa kupası maçında hakemin ülkesi bilinmiyorsa: ilk harfi ve soyadı tek bir ülkenin hakemiyle tutuyorsa o ülkeden sayılır
  const ulkede={};
  const yer=m=>{let l=m.l??ligi[m.h]??ligi[m.a];const p=duz(m.r),iz=`${p[0][0]}|${p.at(-1)}`;
    if(m.rc)l=HAKEM_ULKE[m.rc]||'U';else if(KUPA_LIG.has(l))l=ulkede[iz]?.size===1?[...ulkede[iz]][0]:'U';
    return {p,key:`${ULKE[l]||l}|${iz}`};};
  for(const m of hepsi)m.r=TAKMA[m.r]||m.r;
  for(const m of hepsi){const l=m.l??ligi[m.h]??ligi[m.a];if(KUPA_LIG.has(l)||m.rc)continue;const p=duz(m.r);(ulkede[`${p[0][0]}|${p.at(-1)}`]??=new Set()).add(ULKE[l]||l);}
  for(const m of hepsi){const {p,key}=yer(m),g=(kok[key]??={tam:{},kisa:new Set()});
    if(p[0].length>1)(g.tam[p[0].slice(0,3)]??=new Set()).add(m.r);else g.kisa.add(m.r);}
  const ad={};
  for(const [key,g] of Object.entries(kok)){const t=Object.values(g.tam),kume=t.length===1?[new Set([...t[0],...g.kisa])]:[...t,...(g.kisa.size?[g.kisa]:[])];
    for(const c of kume){const en=[...c].sort((x,y)=>y.length-x.length)[0];for(const x of c)ad[key+'|'+x]=en;}}
  for(const m of hepsi)m.r=ad[yer(m).key+'|'+m.r];
  return m=>{const r=TAKMA[m.r]||m.r;return r?ad[yer({...m,r}).key+'|'+r]||r:'';}; // sonradan yüklenen maçların hakem adını da aynı ada çevirir
}
// P(X>çizgi) ve P(X<çizgi); yayılım 1'e yakınsa Poisson, büyükse negatif binom. Tam sayılı çizgide iade olasılığı dışarıda tutulur.
export function olasilik(mu,phi,cizgi){
  mu=Math.max(mu,0.05);let p,oran;
  if(phi<=1.02){p=Math.exp(-mu);oran=k=>mu/(k+1);}
  else{const r=mu/(phi-1),q=mu/(r+mu);p=Math.pow(1-q,r);oran=k=>(k+r)/(k+1)*q;}
  let alt=0,esit=0;
  for(let k=0;k<=cizgi;k++){if(k<cizgi)alt+=p;else esit=p;p*=oran(k);}
  const ust=Math.max(0,1-alt-esit),kalan=1-esit||1;
  return {ust:ust/kalan,alt:alt/kalan,iade:esit};
}
// ---- Derbi ----
export const DERBI_K=6,DERBI_MIN=3,DERBI_STAT=['kart','fa']; // sınama sonucuna göre: sina.mjs
export const ciftAd=(x,y)=>`${Math.min(x,y)}-${Math.max(x,y)}`;
export const ort=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:null;
export const harman=(model,liste,n,k=DERBI_K)=>(n*ort(liste)+k*model)/(n+k);
// Aralarındaki eski maçlarda bir istatistiğin dökümü; ev/dep bugünkü maçın ev sahibi ve deplasman takımına göre
export function derbiOzet(rows,m,k){
  if(!rows)return null;const l=rows.filter(x=>toplam(x,k)!=null);if(!l.length)return null;
  const al=(x,tid)=>deger(x,x.h===tid?0:1,k);
  return {n:l.length,ev:l.map(x=>al(x,m.h)),dep:l.map(x=>al(x,m.a)),top:l.map(x=>deger(x,0,k)+deger(x,1,k))};
}
export const HAKEM_STAT=['kart','fa']; // hakemin hesaba girdiği istatistikler (sina-hakem.mjs: ofsaytta hakemi katmak tahmini iyileştirmiyor)
export function kur(veri){
  const oyn=veri.m.filter(m=>m.s),L={},takimMac={},hakem={},sonGun=AYAR.yari?Math.max(...oyn.map(m=>Date.parse(m.t))):0,agir=m=>AYAR.yari?.5**((sonGun-Date.parse(m.t))/864e5/AYAR.yari):1;
  for(const m of oyn){(L[m.l]??={mac:[]}).mac.push(m);(takimMac[m.h]??=[]).push(m);(takimMac[m.a]??=[]).push(m);}
  for(const [lno,lg] of Object.entries(L)){
    lg.st={};
    for(const {k} of STAT){
      let sh=0,sa=0;const T={},mac=lg.mac.filter(m=>toplam(m,k)!=null);
      // Golde takımın gücü, attığı golle gol beklentisinin karışımından ölçülür; gol beklentisi ligin gol ortalamasına oranlanır
      let xt=0,gt=0;if(k==='gol'&&AYAR.xg)for(const m of mac){const x=xgDeger(m,0),y=xgDeger(m,1);if(x!=null&&y!=null){xt+=x+y;gt+=m.gh+m.ga;}}
      const olc=(m,y)=>{const v=deger(m,y,k),x=xt?xgDeger(m,y):null;return x==null?v:AYAR.xg*x*gt/xt+(1-AYAR.xg)*v;};
      for(const m of mac){const h=olc(m,0),a=olc(m,1);sh+=deger(m,0,k);sa+=deger(m,1,k);
        const bos=()=>({n:0,f:0,g:0,w:0,fw:0,gw:0}),th=(T[m.h]??=bos()),ta=(T[m.a]??=bos()),w=agir(m);
        th.n++;th.f+=h;th.g+=a;ta.n++;ta.f+=a;ta.g+=h;th.w+=w;th.fw+=w*h;th.gw+=w*a;ta.w+=w;ta.fw+=w*a;ta.gw+=w*h;}
      const n=mac.length||1,Lh=sh/n,La=sa/n,Lm=(Lh+La)/2||1;
      // Az maçta takımın sayısı başlangıç noktasına çekilir: lig ortalaması, takım geçen sezon da bu ligdeyse ona doğru kaydırılmış hâli
      for(const [id,t] of Object.entries(T)){const g=AYAR.gt?veri.gt?.[lno]?.[id]?.[k]:null;t.K=(g?KSG:KS)[k];[t.bh,t.bs]=(g||[1,1]).map(x=>1+AYAR.gt*(x-1));
        t.hucum=((t.fw+t.K*Lm*t.bh)/(t.w+t.K))/Lm;t.savunma=((t.gw+t.K*Lm*t.bs)/(t.w+t.K))/Lm;}
      const st=lg.st[k]={Lh,La,Lm,T,phiT:1,phiM:1};
      // Yayılım (dalgalanma): her maç, kendisi hesaptan çıkarılmış takım ortalamalarıyla tahmin edilip ölçülür; yoksa olduğundan küçük çıkar
      let pt=0,pm=0;const haric=(t,alan,v,w)=>((t[alan]-v*w+t.K*Lm*(alan==='fw'?t.bh:t.bs))/(t.w-w+t.K))/Lm;
      for(const m of mac){const h=deger(m,0,k),a=deger(m,1,k),oh=olc(m,0),oa=olc(m,1),H=T[m.h],A=T[m.a],w=agir(m),eh=Lh*haric(H,'fw',oh,w)*haric(A,'gw',oh,w)||0.05,ea=La*haric(A,'fw',oa,w)*haric(H,'gw',oa,w)||0.05;
        pt+=(h-eh)**2/eh+(a-ea)**2/ea;pm+=(h+a-eh-ea)**2/(eh+ea);}
      st.phiT=Math.max(1,pt/(2*n));st.phiM=Math.max(1,pm/n);
    }
  }
  const takimdan=(m,k)=>{const st=L[m.l]?.st[k];if(!st||!st.T[m.h]||!st.T[m.a])return null;
    return {st,ev:st.Lh*st.T[m.h].hucum*st.T[m.a].savunma,dep:st.La*st.T[m.a].hucum*st.T[m.h].savunma};};
  const caprazKat=(m,k)=>{const w=AYAR.capraz&&CAPRAZ[k];if(!w)return [1,1];let e=0,d=0;
    STAT.forEach((s,i)=>{const t=takimdan(m,s.k);if(!t)return;const x=Math.log(t.ev/t.st.Lh),y=Math.log(t.dep/t.st.La);if(!isFinite(x)||!isFinite(y))return;
      e+=w[i]*x+w[i+8]*y;d+=w[i]*y+w[i+8]*x;});
    return [Math.exp(AYAR.capraz*e),Math.exp(AYAR.capraz*d)];};
  // Hakem: verdiği kart ve faul, o maçların takımlarından beklenenin kaç katı
  for(const m of oyn){if(!m.r)continue;const h=(hakem[m.r]??={ad:m.r,n:0,mac:[],lig:{},st:{}});
    h.n++;h.mac.push(m);h.lig[m.l]=(h.lig[m.l]||0)+1;
    for(const k of ['kart','fa','of']){const g=toplam(m,k),b=takimdan(m,k);if(g==null||!b)continue;const x=(h.st[k]??={n:0,t:0,b:0});x.n++;x.t+=g;x.b+=b.ev+b.dep;}}
  // Geçen sezon (veri.hg, hakem-gecen.mjs): st[k] = [maç, toplam, o takımlardan beklenen], ek = sarı, kırmızı, penaltı… Bu sezon maçı olmayan hakem de listeye girer.
  for(const g of veri.hg||[]){const h=(hakem[g.r]??={ad:g.r,n:0,mac:[],lig:{},st:{}});h.glig=h.glig||{};h.glig[g.l]=(h.glig[g.l]||0)+g.ek[0];
    h.gst??={};for(const [k,v] of Object.entries(g.st)){const y=(h.gst[k]??=[0,0,0]);v.forEach((z,i)=>y[i]+=z);}
    h.gek=h.gek?h.gek.map((x,i)=>x+g.ek[i]):[...g.ek];}
  for(const h of Object.values(hakem)){h.mac.sort((x,y)=>x.t<y.t?1:-1);
    for(const k of ['kart','fa','of']){const x=(h.st[k]??={n:0,t:0,b:0}),[gn,gt,gb]=h.gst?.[k]||[0,0,0],W=AYAR.gh;if(!x.n&&!gn){delete h.st[k];continue;}
      const o=x.n?x.b/x.n:gb/gn;x.ort=x.n?x.t/x.n:null;x.gn=gn;x.gOrt=gn?gt/gn:null;x.ham=(x.t+gt)/(x.b+gb);x.carpan=(x.t+W*gt+AYAR.kh*o)/(x.b+W*gb+AYAR.kh*o);}}
  const hakemKat=(r,k)=>hakem[r]?.st[k]?.carpan??1;
  for(const l of Object.values(takimMac))l.sort((x,y)=>x.t<y.t?1:-1);
  function beklenen(m,k){
    const t=takimdan(m,k);if(!t)return null;const st=t.st;
    const c=HAKEM_STAT.includes(k)?hakemKat(m.r,k):1;
    let {ev,dep}=t;const [ce,cd]=caprazKat(m,k);ev*=ce;dep*=cd;
    const sezon={ev:ev*c,dep:dep*c,top:(ev+dep)*c},d=derbiOzet(veri.d?.[ciftAd(m.h,m.a)],m,k);
    // Derbide beklenen: sezon hesabı ile bu iki takımın aralarındaki maçların ortalaması harmanlanır, sonra bugünkü hakemin katsayısı uygulanır
    if(d&&d.n>=DERBI_MIN&&DERBI_STAT.includes(k)){const cp=derbiCarpan[k]||1;ev=harman(ev*cp,d.ev,d.n);dep=harman(dep*cp,d.dep,d.n);}
    ev*=c;dep*=c;
    return {ev,dep,top:ev+dep,phiT:st.phiT,phiM:st.phiM,sezon,derbi:d,hakem:c};
  }
  // Derbi çarpanı: listedeki bütün derbilerin eski maçlarında sayı, lig ortalamasının kaç katı
  const derbiCarpan={},ligi=takimLig(veri);
  for(const {k} of STAT){const o=[];
    for(const [c,rows] of Object.entries(veri.d||{})){const st=L[ligi[+c.split('-')[0]]]?.st[k];if(!st)continue;
      for(const x of rows){const v=toplam(x,k);if(v!=null)o.push(v/(st.Lh+st.La));}}
    derbiCarpan[k]=o.length?ort(o):1;}
  // Bir seçeneğin (istatistik, kapsam, çizgi) model olasılığı ve son 10 maçta kaç kez üstte bittiği
  function secenek(m,k,kapsam,cizgi){
    const b=beklenen(m,k);if(!b)return null;
    const mu=b[kapsam],o=olasilik(mu,kapsam==='top'?b.phiM:b.phiT,cizgi);
    const say=(tid,fn)=>{const l=(takimMac[tid]||[]).map(x=>fn(x,x.h===tid?0:1)).filter(v=>v!=null).slice(0,10);return [l.filter(v=>v>cizgi).length,l.length];};
    let son;
    if(kapsam==='top')son={ev:say(m.h,x=>toplam(x,k)),dep:say(m.a,x=>toplam(x,k))};
    else{const kendi=kapsam==='ev'?m.h:m.a,rakip=kapsam==='ev'?m.a:m.h;
      son={kendi:say(kendi,(x,y)=>deger(x,y,k)),rakip:say(rakip,(x,y)=>deger(x,1-y,k))};}
    return {mu,...o,son};
  }
  return {L,takimMac,hakem,hakemKat,beklenen,secenek,derbiCarpan};
}
// Geçen sezonun maçlarından takım güçleri: {lig: {takım: {istatistik: [hücum, savunma]}}}
export function takimGecen(maclar){
  const M=kur({m:maclar,d:{},hg:[]}),o={};
  for(const [l,x] of Object.entries(M.L))for(const {k} of STAT)for(const [t,y] of Object.entries(x.st[k].T))((o[l]??={})[t]??={})[k]=[y.hucum,y.savunma].map(v=>Math.round(v*1000)/1000);
  return o;
}
// ---- Senaryo: skor durumuna göre sayılar ----
// Durum bir takımın gözünden: 0 geride, 1 berabere, 2 önde. Kat tablosu kat[k][devre][durum]: takımın o sırada, kendi normal
// hızının kaç katı hızla ofsayta düştüğü / şut çektiği. Takımın gücü beklenenin içinde olduğu için kat yalnız skorun etkisidir.
export const durumu=f=>f<0?0:f>0?2:1;
// Maçın gollerinden, ev sahibinin her devrede her durumda geçirdiği dakika [[g,b,ö],[g,b,ö]]
export function sureler(goller){
  const s=[[0,0,0],[0,0,0]];let f=0,once=0;
  const ekle=(a,b,d)=>{const y=Math.max(0,Math.min(b,45)-a);s[0][d]+=y;s[1][d]+=b-a-y;};
  for(const [dk,yan] of [...goller].sort((x,y)=>x[0]-y[0])){const t=Math.min(dk,90);if(t>once){ekle(once,t,durumu(f));once=t;}f+=yan?-1:1;}
  if(once<90)ekle(once,90,durumu(f));
  return s;
}
export const ters=s=>s.map(x=>[x[2],x[1],x[0]]);
// Takımın maç öncesi gücü: 0 zayıf taraf, 1 denk, 2 favori (beklenen gollerin oranı). Favori geride kalınca daha çok yüklenir.
export const GUC=1.35,guc=(ben,o)=>ben/o>=GUC?2:o/ben>=GUC?0:1;
export const SKORSUZ=['of','fa']; // skorun etkisi sınamada ölçülemeyen sayılar: yalnız devre farkı hesaba girer (sina-senaryo.mjs)
export const GOLLU=['su','is']; // golün kendisi de bir (isabetli) şuttur: gol sayısı ayrı, geri kalanı skora göre hesaplanır
export const KG=150; // güç grubunun katını bütün takımların katına çeken ağırlık (beklenen sayı cinsinden)
export const bos6=()=>[[0,0,0],[0,0,0]];
// Satırlardan (mu: beklenen, w: süreler, O: duruma yazılmış sayılar, o: yalnız devresi bilinen sayılar) kat tablosu
export function katBul(sat,on){
  const E=bos6(),D=bos6(),t=on?on.map(x=>[...x]):[[1,1,1],[1,1,1]],K=on?KG:0,ilk=on||t.map(x=>[...x]);
  for(const x of sat)for(const h of [0,1])for(const d of [0,1,2]){E[h][d]+=x.mu*x.w[h][d]/90;if(x.O)D[h][d]+=x.O[h][d];}
  const yarim=sat.some(x=>x.o);
  for(let tur=0;tur<(yarim?60:1);tur++){ // devrenin sayısı bellidir, hangi skorda geldiği değil: en olası paylaşım yinelemeyle bulunur
    const P=D.map(x=>[...x]);
    if(yarim)for(const x of sat)for(const h of [0,1]){const p=[0,1,2].map(d=>x.w[h][d]*t[h][d]),top=p[0]+p[1]+p[2];if(top)for(const d of [0,1,2])P[h][d]+=x.o[h]*p[d]/top;}
    for(const h of [0,1])for(const d of [0,1,2])if(E[h][d]+K)t[h][d]=(P[h][d]+K*ilk[h][d])/(E[h][d]+K);}
  return t;
}
export function senaryoKur(maclar,M){
  const kat={},grup={},mac={},sat={};for(const {k} of STAT)sat[k]=[];
  for(const m0 of maclar){if(!m0.s||!m0.e)continue;const m={...m0,r:''},sure=sureler(m.e.g),gb=M.beklenen(m,'gol');if(!gb)continue;
    for(const {k} of STAT){const b=M.beklenen(m,k);if(!b)continue;
      for(const yan of [0,1]){const y=yan?'dep':'ev',ben=gb[y],o=gb[yan?'ev':'dep'],w=yan?ters(sure):sure,x={g:guc(ben,o),w,mu:b.sezon[y]};
        if(k==='gol'||k==='kart'){ // dakikası belli: doğrudan o andaki duruma yazılır
          x.O=bos6();for(const [dk,yn] of k==='gol'?m.e.g:m.e.k){if(yn!==yan)continue;let f=0;for(const [d2,y2] of m.e.g)if(d2<dk)f+=y2===yan?1:-1;x.O[dk>45?1:0][durumu(f)]++;}
        }else{const tam=deger(m,yan,k),ilk=m.s[yan][ILK+SI[k].i];if(tam==null||ilk==null)continue;
          const gl=GOLLU.includes(k)?[0,1].map(h=>m.e.g.filter(z=>z[1]===yan&&(z[0]>45)===!!h).length):[0,0];
          if(GOLLU.includes(k))x.mu=Math.max(0.2,x.mu-gb.sezon[y]);
          x.o=[Math.max(0,ilk-gl[0]),Math.max(0,tam-ilk-gl[1])];}
        sat[k].push(x);
      }}}
  const ham={}; // ölçülen kat, düzleştirilmeden: ekranda dayanak olarak gösterilir
  for(const {k} of STAT){kat[k]=katBul(sat[k]);grup[k]=ham[k]=[0,1,2].map(g=>katBul(sat[k].filter(x=>x.g===g),kat[k]));mac[k]=sat[k].length/2;
    if(SKORSUZ.includes(k)){const d=[0,1].map(h=>{let e=0,o=0;for(const x of sat[k]){e+=x.mu/2;o+=x.o[h];}return Array(3).fill(e?o/e:1);});kat[k]=d;grup[k]=[d,d,d];}}
  return {kat,grup,ham,mac};
}
// Kırmızı karttan sonra hız, normalin kaç katı: [eksik kalan takım, rakibi]. İki sezonda 600'den çok maçtan (sina-yeni.mjs, 5. bölüm).
export const KIRMIZI={of:[.70,1.35],su:[.57,1.59],is:[.58,1.69],ko:[.60,1.42],fa:[.87,1.06],kart:[.91,1.02],gol:[.60,1.71],kur:[1.59,.62]};
// kz: [ev sahibinin, deplasmanın gördüğü kırmızı]
export const kirmiziKat=(k,y,kz)=>KIRMIZI[k][0]**(kz?.[y]||0)*KIRMIZI[k][1]**(kz?.[1-y]||0);
// Sabit tohumlu rastgele sayı: aynı maç her açılışta aynı sonucu verir
export function rasgele(t){return ()=>{t=t+0x6D2B79F5|0;let x=Math.imul(t^t>>>15,1|t);x=x+Math.imul(x^x>>>7,61|x)^x;return ((x^x>>>14)>>>0)/4294967296;};}
// Maçı dakika dakika N kez oynatır: gol ihtimali o anki skora göre değişir. Verilen dakika ve skordan başlar.
export function oynat(muEv,muDep,katGol,{dk=0,gh=0,ga=0,kz,N=8000,tohum=0}={}){
  const R=rasgele(dk*1000+gh*10+ga+1+tohum*7919),sim=[];muEv*=kirmiziKat('gol',0,kz);muDep*=kirmiziKat('gol',1,kz);
  for(let i=0;i<N;i++){
    let h=gh,a=ga,ilk=gh+ga?null:-1,devre=dk>=45?null:0,f60=null,ih=null,ia=null;const w=[[0,0,0],[0,0,0]];
    for(let t=dk;t<90;t++){
      const y=t<45?0:1;if(t===45){devre=h-a;ih=h;ia=a;}if(t===60)f60=h-a;
      const d=durumu(h-a);w[y][d]++;
      const pe=muEv/90*katGol[y][d],pd=muDep/90*katGol[y][2-d],x=R();
      if(x<pe){h++;if(ilk===-1)ilk=0;}else if(x<pe+pd){a++;if(ilk===-1)ilk=1;}
    }
    sim.push({w,devre,f60,ilk,ih,ia,gh:h-gh,ga:a-ga});
  }
  return sim;
}
// Oynatılan maçlarda bir sayının dağılımı: her koşunun beklenen sayısı skor durumlarına göre bulunur, üst ihtimallerinin ortalaması alınır.
// b: modelin beklediği sayı, gb: beklenen goller, sim: senaryoya uyan koşular, normal: bütün koşular, olan: şu ana kadarki sayı
export function senaryoHesap(S,b,gb,k,kapsam,sim,normal,olan=0,kz){
  const yan=kapsam==='top'?[0,1]:[kapsam==='ev'?0:1],gollu=GOLLU.includes(k),phi=kapsam==='top'?b.phiM:b.phiT;
  const kat=[S.grup[k][guc(gb.ev,gb.dep)],S.grup[k][guc(gb.dep,gb.ev)]];
  const yuk=(w,y)=>{let t=0;for(const h of [0,1])for(const d of [0,1,2])t+=w[h][d]/90*kat[y][h][y?2-d:d];return t;};
  const gol=(x,y)=>y?x.ga:x.gh; // koşuda o takımın attığı gol (başlangıç skoru hariç)
  const bir=yan.map(y=>{let t=0,g=0;for(const x of normal){t+=yuk(x.w,y);g+=gol(x,y);}const n=normal.length,mu=b[y?'dep':'ev'];
    return (gollu?Math.max(0.2,mu-g/n):mu)/(t/n);}); // maç öncesi ortalama, modelin beklediği sayıya eşitlenir
  const kova={};let top=0;
  for(const x of sim){let mu=0,g=0;yan.forEach((y,i)=>{mu+=bir[i]*yuk(x.w,y)*kirmiziKat(k,y,kz);if(gollu)g+=gol(x,y);});top+=mu+g;const q=Math.round(mu*20)+'|'+g;kova[q]=(kova[q]||0)+1;}
  return {mu:olan+(sim.length?top/sim.length:0),ust:c=>{if(!sim.length)return null;let t=0;
    for(const [q,n] of Object.entries(kova)){const [mu,g]=q.split('|').map(Number),kalan=c-olan-g;t+=n*(kalan<0?1:mu?olasilik(mu/20,phi,kalan).ust:0);}return t/sim.length;}};
}
// ---- Maç simülasyonu: bütün sayılar aynı maçta birlikte ----
// Önce maç dakika dakika oynatılır (goller ve skor durumları), sonra her takımın sayıları o maçın gidişine göre çekilir.
// Sayılar birbirine bağlıdır (çok şut çeken takım çok korner de kullanır): bağ, KOR tablosundan gelen ortak dalgalanmayla kurulur.
export const SIMK=['su','is','ko','of','fa','kart','kur'];
// Beklenenden sapmaların bağı (sina-simulasyon.mjs): ayni = takımın kendi sayıları arasında, karsi = takımın sayısı ile rakibinin sayısı arasında
export const KOR={"ayni":[[1,0.59,0.52,0,-0.07,-0.07,-0.17],[0.59,1,0.31,-0.02,-0.03,-0.03,-0.08],[0.52,0.31,1,0,-0.04,-0.06,-0.15],[0,-0.02,0,1,-0.05,-0.04,-0.02],[-0.07,-0.03,-0.04,-0.05,1,0.35,-0.01],[-0.07,-0.03,-0.06,-0.04,0.35,1,0.02],[-0.17,-0.08,-0.15,-0.02,-0.01,0.02,1]],"karsi":[[-0.26,-0.15,-0.24,-0.08,-0.05,0.06,0.59],[-0.15,-0.07,-0.12,-0.02,-0.02,0.02,0.97],[-0.24,-0.12,-0.22,-0.07,-0.06,0.02,0.34],[-0.08,-0.02,-0.07,-0.12,0.03,0,-0.02],[-0.05,-0.02,-0.06,0.03,0.01,0.06,-0.03],[0.06,0.02,0.02,0,0.06,0.16,-0.04],[0.59,0.97,0.34,-0.02,-0.03,-0.04,-0.09]]};
export function kokMatris(A){const n=A.length,L=A.map(()=>Array(n).fill(0)); // Cholesky; tablo yuvarlama yüzünden bozuksa köşegen dışı küçültülür
  for(let c=1;;c*=.98){let iyi=true;for(let i=0;i<n&&iyi;i++)for(let j=0;j<=i;j++){let t=(i===j?1:c*A[i][j]);for(let q=0;q<j;q++)t-=L[i][q]*L[j][q];if(i===j){if(t<=1e-6){iyi=false;break;}L[i][i]=Math.sqrt(t);}else L[i][j]=t/L[j][j];}if(iyi)return L;}}
export const korTam=K=>{const n=SIMK.length;return Array.from({length:2*n},(_,i)=>Array.from({length:2*n},(_,j)=>(i<n)===(j<n)?K.ayni[i%n][j%n]:K.karsi[i%n][j%n]));};
export function normalF(z){const t=1/(1+.2316419*Math.abs(z)),p=.3989423*Math.exp(-z*z/2)*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p;}
// Olasılığı u olan sayı (Poisson ya da yayılımı büyükse negatif binom)
export function tersSay(u,mu,phi){if(mu<=0)return 0;let p,o;if(phi<=1.02){p=Math.exp(-mu);o=k=>mu/(k+1);}else{const r=mu/(phi-1),q=mu/(r+mu);p=Math.pow(1-q,r);o=k=>(k+r)/(k+1)*q;}
  let k=0,t=p;while(t<u&&k<90){p*=o(k);k++;t+=p;}return k;}
export const yukHesap=(S,g,k,w,y)=>{const t=S.grup[k][g];let o=0;for(const h of [0,1])for(const d of [0,1,2])o+=w[h][d]/90*t[h][y?2-d:d];return o;};
// Her sayının, normal bir maçta beklenene eşitlenmiş taban hızı: {k:[ev, dep]}
export function simTaban(S,B,sim){const gb=B.gol,gr=[guc(gb.ev,gb.dep),guc(gb.dep,gb.ev)],o={gr};
  for(const k of SIMK)if(B[k])o[k]=[0,1].map(y=>{let t=0,g=0;for(const x of sim){t+=yukHesap(S,gr[y],k,x.w,y);g+=y?x.ga:x.gh;}const n=sim.length,mu=B[k][y?'dep':'ev'];return (GOLLU.includes(k)?Math.max(.2,mu-g/n):mu)/(t/n);});
  return o;}
// B: {istatistik: beklenen()} ; sonuç her sayı için [ev dizisi, deplasman dizisi], uzunluk N
export function macSim(S,B,{N=10000,tohum=0,kor=KOR}={}){
  const sim=oynat(B.gol.ev,B.gol.dep,S.kat.gol,{N,tohum}),T=simTaban(S,B,sim),L=kokMatris(korTam(kor)),R=rasgele(tohum*104729+17),n=SIMK.length,son={N,sim,gol:[new Uint8Array(N),new Uint8Array(N)],iy:[new Uint8Array(N),new Uint8Array(N)]};
  for(const k of SIMK)if(B[k])son[k]=[new Uint8Array(N),new Uint8Array(N)];
  const z=new Float64Array(2*n);
  for(let i=0;i<N;i++){const x=sim[i];son.gol[0][i]=x.gh;son.gol[1][i]=x.ga;son.iy[0][i]=x.ih;son.iy[1][i]=x.ia;
    for(let j=0;j<2*n;j+=2){const a=Math.sqrt(-2*Math.log(1-R())),b=2*Math.PI*R();z[j]=a*Math.cos(b);z[j+1]=a*Math.sin(b);}
    for(const y of [0,1])for(let q=0;q<n;q++){const k=SIMK[q];if(!T[k])continue;const s=y*n+q;let t=0;for(let j=0;j<=s;j++)t+=L[s][j]*z[j];
      son[k][y][i]=tersSay(normalF(t),T[k][y]*yukHesap(S,T.gr[y],k,x.w,y),B[k].phiT);}
    // Kalecinin kurtarışı, rakibin gol olmayan isabetli şutudur; şut isabetli şuttan az olamaz; gol de bir isabetli şuttur
    for(const y of [0,1]){if(son.is&&son.kur)son.kur[1-y][i]=son.is[y][i];
      if(son.su&&son.is&&son.is[y][i]>son.su[y][i])son.su[y][i]=son.is[y][i];
      const g=y?x.ga:x.gh;if(son.is)son.is[y][i]+=g;if(son.su)son.su[y][i]+=g;}
  }
  return son;
}
// Bir sitenin üst/alt oranından marj ve marjdan arındırılmış olasılık
export function marj(u,a){if(!(u>1)||!(a>1))return null;const t=1/u+1/a;return {marj:t-1,ust:1/u/t,alt:1/a/t};}
// ---- Sistemim: maçın bahis sistemine uyup uymadığı ----
// Her koşul "lig ortalamasının kaç katı" ölçüsüyle bakar. Yönlü sistemlerde T koşulu taşıyan takım, R rakibidir.
export const SISTEM=[
 {id:'ofs',ad:'Ofsayt tuzağı',ne:'Ofsayt taktiği yapan takımın rakibi için ofsayt üst',yon:true,stat:'of',hedef:'rakip',cizgi:[1.5,2.5,3.5],
  kosul:[{ad:'Tuzak kuran takımın rakiplerine yaptırdığı ofsayt',al:(T,R)=>T.g.of,esik:1.25},{ad:'Rakibin kendi düştüğü ofsayt',al:(T,R)=>R.f.of,esik:1}]},
 {id:'sut',ad:'Şutör takım',ne:'Çok şut çeken takım için takım şut üst',yon:true,stat:'su',hedef:'takim',cizgi:[11.5,13.5,15.5],
  kosul:[{ad:'Takımın çektiği şut',al:(T,R)=>T.f.su,esik:1.15},{ad:'Rakibin yediği şut',al:(T,R)=>R.g.su,esik:1.05}]},
 {id:'kart',ad:'Kartlı maç',ne:'Kartçı iki takım ve kartçı hakem için toplam kart üst',yon:false,stat:'kart',hedef:'top',cizgi:[3.5,4.5,5.5],
  kosul:[{ad:'İki takımın gördüğü kart (ortalama)',al:(E,D)=>(E.f.kart+D.f.kart)/2,esik:1.1},{ad:'Hakemin kart ortalaması',al:(E,D,h)=>h,esik:1.05}]},
 {id:'gol',ad:'Gollü maç',ne:'Atan ve yiyen iki takım için toplam gol üst',yon:false,stat:'gol',hedef:'top',cizgi:[2.5,3.5],
  kosul:[{ad:'İki takımın attığı ve yediği gol (birlikte)',al:(E,D)=>(E.f.gol*D.g.gol+D.f.gol*E.g.gol)/2,esik:1.15}]},
];
export const MINMAC=4; // bir takım en az bu kadar maç oynamadan sistem ona bakmaz
// Her oynanmış maç için, o maçtan ÖNCEKİ sayılarla takımların durumu (geleceği görmeden sınamak için)
export function gecmis(veri){
  const oyn=veri.m.filter(m=>m.s).sort((x,y)=>x.t<y.t?-1:1),T={},Lg={},H={},satir=[];
  const sifir=()=>Object.fromEntries(STAT.map(s=>[s.k,0])),bos=()=>({n:0,nk:sifir(),f:sifir(),g:sifir()});
  const oz=m=>{const lg=Lg[m.l],a=T[m.h],b=T[m.a];if(!lg||!a||!b||a.n<MINMAC||b.n<MINMAC)return null;
    const yan=t=>{const f={},g={};for(const {k} of STAT){const ort=lg.f[k]/lg.nk[k]||1;f[k]=t.nk[k]?t.f[k]/t.nk[k]/ort:null;g[k]=t.nk[k]?t.g[k]/t.nk[k]/ort:null;}return {f,g};};
    const h=H[m.r];return {ev:yan(a),dep:yan(b),hakem:h&&h.n>=3?h.kr/h.n:null};};
  for(const m of oyn){
    const o=oz(m);if(o)satir.push({m,...o});
    const lg=(Lg[m.l]??=bos()),a=(T[m.h]??=bos()),b=(T[m.a]??=bos());
    if(m.r&&lg.n){const h=(H[m.r]??={n:0,kr:0});h.n++;h.kr+=(deger(m,0,'kart')+deger(m,1,'kart'))/(2*lg.f.kart/lg.n||1);}
    for(const {k} of STAT){const x=deger(m,0,k),y=deger(m,1,k);if(x==null||y==null)continue;a.nk[k]++;b.nk[k]++;lg.nk[k]+=2;a.f[k]+=x;a.g[k]+=y;b.f[k]+=y;b.g[k]+=x;lg.f[k]+=x+y;}
    a.n++;b.n++;lg.n+=2;
  }
  return {satir,simdi:oz};
}
// Bir maç durumunun (o) sisteme uyumu; yon 0: T ev sahibi, 1: T deplasman
export function uyum(st,o,yon,esik){
  const T=yon?o.dep:o.ev,R=yon?o.ev:o.dep;
  const kos=st.kosul.map((c,i)=>{const d=c.al(T,R,o.hakem),e=esik?.[i]??c.esik;return {ad:c.ad,deger:d,esik:e,ok:d!=null&&d>=e};});
  return {kos,tamam:kos.every(k=>k.ok),kac:kos.filter(k=>k.ok).length};
}
export const sonucDeger=(st,m,yon)=>st.hedef==='top'?toplam(m,st.stat):deger(m,st.hedef==='takim'?yon:1-yon,st.stat);
// Sezon boyunca sisteme uyan maçlarda ve bütün maçlarda sonuçlar
export function havuz(st,G,esik){
  const uyan=[],hepsi=[];
  for(const r of G.satir)for(const yon of st.yon?[0,1]:[0]){const v=sonucDeger(st,r.m,yon);if(v==null)continue;hepsi.push(v);if(uyum(st,r,yon,esik).tamam)uyan.push(v);}
  const ust=(l,c)=>l.length?l.filter(v=>v>c).length/l.length:null;
  return {uyan,hepsi,ust};
}
// ---- Oranlar ----
export const ORAN_ESLE={'Goals Over/Under':['gol','top'],'Total - Home':['gol','ev'],'Total - Away':['gol','dep'],'Cards Over/Under':['kart','top'],'Home Team Total Cards':['kart','ev'],'Away Team Total Cards':['kart','dep'],'Corners Over Under':['ko','top'],'Home Corners Over/Under':['ko','ev'],'Away Corners Over/Under':['ko','dep'],'Total Shots':['su','top'],'Shots. Home Total':['su','ev'],'Shots. Away Total':['su','dep'],'Total ShotOnGoal':['is','top'],'Home Total ShotOnGoal':['is','ev'],'Away Total ShotOnGoal':['is','dep'],'Offsides Total':['of','top'],'Offsides Home Total':['of','ev'],'Offsides Away Total':['of','dep'],'Fouls. Total':['fa','top'],'Fouls. Home Total':['fa','ev'],'Fouls. Away Total':['fa','dep']};
export const orta=l=>{const s=[...l].sort((x,y)=>x-y),n=s.length;return +((s[(n-1)>>1]+s[n>>1])/2).toFixed(2);}; // ortanca
// Üç (ya da iki) sonuçlu oranın içindeki pay ayıklanmış ihtimalleri
export const paysiz=l=>{const t=l.reduce((a,o)=>a+1/o,0);return {pay:t-1,p:l.map(o=>1/o/t)};};
// Maçın kazananı: oynatılan maçlardan [ev, beraberlik, deplasman]
export const kazanan=sim=>{const s=[0,0,0];for(const x of sim)s[x.gh>x.ga?0:x.gh===x.ga?1:2]++;return s.map(n=>n/sim.length);};
// Servisten gelen oranlar: her seçenek için sitelerin en çok açtığı çizgi ve o çizgideki ortanca oranlar
export function oranOzet(satirlar){
  const grup={};
  for(const [bet,bm,vals] of satirlar||[]){const e=ORAN_ESLE[bet];if(!e)continue;const c={};
    for(const [v,o] of vals){const x=/^(Over|Under) (\d+(?:\.\d+)?)$/.exec(v);if(x)(c[x[2]]??={})[x[1]]=o;}
    let en=null;for(const [cz,p] of Object.entries(c))if(p.Over&&p.Under){const f=Math.abs(1/p.Over-1/p.Under);if(!en||f<en.f)en={f,cz:+cz,u:p.Over,a:p.Under};}
    if(en)(grup[e.join('|')]??=[]).push({k:e[0],kapsam:e[1],bm,...en});}
  return Object.values(grup).map(l=>{const say={};for(const x of l)say[x.cz]=(say[x.cz]||0)+1;
    const cz=+Object.entries(say).sort((x,y)=>y[1]-x[1])[0][0],ayni=l.filter(x=>x.cz===cz);
    return {k:l[0].k,kapsam:l[0].kapsam,cz,u:orta(ayni.map(x=>x.u)),a:orta(ayni.map(x=>x.a)),oran:ayni.map(x=>({ad:x.bm,u:x.u,a:x.a}))};});
}
// ---- Oyuncu ----
// ---- Sezon sonu: kalan maçlar N kez oynatılır ----
// SEZON_S: takım gücünün bilinmeyen payı; her oynatmada takımın gücü bu kadar oynar (sina-sezon.mjs)
export const SEZON_S=0.1;
// Dönüş: takım başına {t, p: bugünkü puan, o: maç, av: averaj, son: ortalama son puan, yer: her sıranın ihtimali}, son puana göre sıralı
export function sezonSim(maclar,M,{N=4000,s=SEZON_S,tohum=1}={}){
  const no={},T=[];for(const m of maclar)for(const t of [m.h,m.a])if(!(t in no)){no[t]=T.length;T.push({t,p:0,o:0,av:0,ag:0,son:0,yer:[]});}
  const kalan=[],n=T.length;
  for(const m of maclar){const h=T[no[m.h]],a=T[no[m.a]];
    if(m.gh==null){const b=M.beklenen({...m,r:''},'gol');if(!b)return null;kalan.push([no[m.h],no[m.a],b.ev,b.dep]);continue;}
    h.o++;a.o++;h.av+=m.gh-m.ga;a.av+=m.ga-m.gh;h.ag+=m.gh;a.ag+=m.ga;if(m.gh>m.ga)h.p+=3;else if(m.gh<m.ga)a.p+=3;else{h.p++;a.p++;}}
  const R=rasgele(tohum),norm=()=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(2*Math.PI*R()),poi=mu=>{let k=0,p=Math.exp(-mu),u=R();while(u>p&&k<15){u-=p;k++;p*=mu/k;}return k;};
  for(const x of T)x.yer=Array(n).fill(0);
  for(let i=0;i<N;i++){const P=T.map(x=>x.p),F=T.map(x=>x.av),A=T.map(x=>x.ag),g=T.map(()=>Math.exp(s*norm()));
    for(const [h,a,e,d] of kalan){const x=poi(e*g[h]/g[a]),y=poi(d*g[a]/g[h]);F[h]+=x-y;F[a]+=y-x;A[h]+=x;A[a]+=y;if(x>y)P[h]+=3;else if(x<y)P[a]+=3;else{P[h]++;P[a]++;}}
    T.map((_,j)=>j).sort((x,y)=>P[y]-P[x]||F[y]-F[x]||A[y]-A[x]||R()-.5).forEach((j,y)=>{T[j].yer[y]+=1/N;});
    P.forEach((v,j)=>{T[j].son+=v/N;});}
  return {kalan:kalan.length,T:T.sort((x,y)=>y.son-x.son)};
}
// Oyuncunun sezon satırı (oyuncu.json): [ad, takım, mevki, maç, ilk 11, dakika, şut, isabetli, ofsayt, faul, aldığı faul, sarı, kırmızı, gol, kurtarış, son maçlar]
export const OYUNCU_STAT={su:o=>o[6],is:o=>o[7],of:o=>o[8],fa:o=>o[9],kart:o=>o[11]+o[12]};
const OYUNCU_K=10; // oyuncuyu mevkisinin ortalamasına çeken ağırlık, 90 dakika cinsinden (sina-oyuncu.mjs)
export function oyuncuKur(O){
  const mv={};for(const o of Object.values(O)){const v=(mv[o[2]]??={dk:0});v.dk+=o[5];for(const [k,f] of Object.entries(OYUNCU_STAT))v[k]=(v[k]||0)+f(o);}
  const hiz=(o,k)=>(OYUNCU_STAT[k](o)+OYUNCU_K*mv[o[2]][k]/mv[o[2]].dk*90)/(o[5]/90+OYUNCU_K);
  // İlk 11'de başlarsa bu maçta beklenen sayı: kendi hızı × rakibin yaptırdığı × iç saha farkı × ortalama süresi; kart ve faulde hakem
  const beklenen=(o,k,m,yan,M)=>{const st=M.L[m.l]?.st[k],R=st?.T[yan?m.h:m.a];if(!R)return null;const dk=o[4]>2?Math.min(90,o[5]/o[3]+10):78;
    return hiz(o,k)*dk/90*R.savunma*(yan?st.La:st.Lh)/st.Lm*(HAKEM_STAT.includes(k)?M.hakemKat(m.r,k):1);};
  return {hiz,beklenen};
}
// ---- Fikstür haftaları ----
const TUR_AD={'Knockout Round Play-offs':'Play-off turu','Round of 16':'Son 16 turu','Quarter-finals':'Çeyrek final','Semi-finals':'Yarı final','Final':'Final'};
export const haftaAd=w=>{if(TUR_AD[w])return TUR_AD[w];const x=/^(.*?)\s*-?\s*(\d+)$/.exec(w||''),ad={'Regular Season':'','League Stage':'Lig aşaması, ','Championship Round':'Şampiyonluk grubu, ','Relegation Round':'Düşme grubu, ','Championship Group':'Şampiyonluk grubu, ','Relegation Group':'Düşme grubu, ','Conference League Play-offs - Round':'Konferans Ligi grubu, '};
  return x?(ad[x[1]]??x[1]+', ')+x[2]+'. hafta':w;};
// Ligin haftaları sırayla: [{w, m, orta}]; simdi: oynanmamış maçı olan ve ortanca günü geçmemiş ilk hafta
export function haftalar(maclar,simdi){
  const g={};for(const m of maclar)(g[m.w]??=[]).push(m);
  const l=Object.entries(g).map(([w,m])=>{m.sort((x,y)=>x.t<y.t?-1:1);return {w,m,orta:Date.parse(m[m.length>>1].t)};}).sort((x,y)=>x.orta-y.orta);
  let i=l.findIndex(h=>h.orta>simdi-864e5&&h.m.some(m=>m.gh==null&&!m.x));if(i<0)i=l.length-1;
  return {l,i};
}
// ---- Kupon Arşivi dosyası ----
// Maç, takım adlarından ve tarihten bulunur. Yalnız tek seçimli, üst/alt ve bütün maç bahisleri alınır.
const sade=s=>(s||'').toLowerCase().replace(/ı/g,'i').replace(/ø/g,'o').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,' ').split(' ').filter(x=>x.length>2);
const TR_AD={marsilya:'marseille',atina:'athens',lizbon:'lisbon',munih:'munchen',kopenhag:'copenhagen'};
const SADE=new Map(),sadeH=s=>{let v=SADE.get(s);if(!v){v=sade(s);SADE.set(s,v);}return v;}; // aynı adlar binlerce kez karşılaştırılıyor
function benzer(a,b){const x=sadeH(a).map(t=>TR_AD[t]||t),y=sadeH(b);if(!x.length||!y.length)return 0;
  let n=0;for(const t of x)if(y.some(z=>z===t||(t.length>4&&z.length>4&&t.slice(0,5)===z.slice(0,5))))n++;return n/Math.min(x.length,y.length);}
const SIRA=new WeakMap(),sirali=V=>{let l=SIRA.get(V.m);if(!l){l=V.m.map(m=>({m,z:Date.parse(m.t)})).sort((a,b)=>a.z-b.z);SIRA.set(V.m,l);}return l;};
// Maç, takım adlarından ve tarihten bulunur (bahsin türüne bakılmaz)
function macBul(event,tarih,V){
  const tk=(event||'').split(/\s+[-–]\s+/);if(tk.length!==2)return null;
  const z=Date.parse(tarih+'T12:00Z'),S=sirali(V);let en=null,i=0,j=S.length;while(i<j){const o=(i+j)>>1;S[o].z<z-1.5*864e5?i=o+1:j=o;}
  for(;i<S.length&&S[i].z<=z+6*864e5;i++){const m=S[i].m,f=Math.abs(S[i].z-z);const p=Math.min(benzer(tk[0],V.tk[m.h]),benzer(tk[1],V.tk[m.a]));if(p>=.5&&(!en||p>en.p||p===en.p&&f<en.f))en={m,p,f};}
  return en?{m:en.m,tk}:null;
}
// Tek seçimi siteye çevirir: hangi maç, hangi sayı, kimin, hangi çizgi. Anlaşılmayan seçim (yarı, oyuncu, puan, üst mü alt mı yazmayan) null döner.
const TUR=t=>/ofsayt|offside/.test(t)?'of':/isabet|on target|on goal/.test(t)?'is':/şut|shot/.test(t)?'su':/korner|corner/.test(t)?'ko':/kart|card/.test(t)?'kart':/faul|foul/.test(t)?'fa':/kurtar|save/.test(t)?'kur':/gol|goal/.test(t)?'gol':null;
const kc=y=>(y||'').toLocaleLowerCase('tr');
function secimOku(s,tarih,V,bul=macBul(s.event,tarih,V)){
  const x=/^(.*?):?\s*(Üstü|Altı|Üst|Alt|Over|Under)\s*(?:Toplam\s*)?([\d.,]+)/i.exec(s.selection||'');if(!x||!bul)return null;
  const sc=kc(x[1]),mk=kc(s.market),t=`${sc} ${mk}`;if(/yarı|half|\biy\b|oyuncu|player|puan|iki takım|\+|•/.test(t))return null;
  const k=TUR(sc)??(/basket/.test(mk)?null:TUR(mk));if(!k)return null; // önce seçimin kendi yazısı: türü yanlış etiketlenmiş kuponlar var
  const a=benzer(x[1],bul.tk[0]),b=benzer(x[1],bul.tk[1]),kapsam=/ev sahibi/.test(t)?'ev':/deplasman/.test(t)?'dep':a===b?'top':a>b?'ev':'dep';
  return {mac:bul.m.i,k,kapsam,cz:+x[3].replace(',','.'),yon:/^[üo]/i.test(x[2])?'ust':'alt'};
}
// Bahsin türü, kupondaki yazıdan: sitenin hesapladığı sayılar ve hesaplamadıkları ayrı adlarla
const SAYI_AD={of:'Ofsayt',su:'Şut',is:'İsabetli şut',ko:'Korner',kart:'Kart',fa:'Faul',kur:'Kaleci kurtarışı',gol:'Gol'};
export function turAd(s){const t=kc(`${s.selection} ${s.market}`);
  return /basket|ribaund/.test(t)?'Basketbol':/oyuncu|player|•/.test(t)?'Oyuncu bahsi':/kart puan/.test(t)?'Kart puanı':/kale vuruş/.test(t)?'Kale vuruşu':/taç/.test(t)?'Taç atışı':/top çalma/.test(t)?'Top çalma'
    :/maç sonucu|handikap|çifte şans|1x2/.test(t)?'Maç sonucu':/yarı|half|\biy\b/.test(t)?'İlk / ikinci yarı':SAYI_AD[TUR(kc(s.selection))??TUR(kc(s.market))]||'Diğer';}
// Sitenin o çizgi için maçtan önceki ihtimali (karne kaydından: maçtan önce yazılan ya da yalnız önceki haftalarla hesaplanan)
export function siteIhtimal(K,b){const p=K?.[b.mac]?.p?.[b.k];if(!p)return null;const top=b.kapsam==='top',o=olasilik(top?p[0]+p[1]:p[b.kapsam==='ev'?0:1],p[top?3:2],b.cz);return b.yon==='ust'?o.ust:o.alt;}
// Bütün kuponlar, eşleşsin eşleşmesin. Her kuponun her seçimi için: türü, maçı (bulunduysa), sitenin ihtimali (hesapladığı türse)
export function kuponAnaliz(d,V,K){
  return d.map(c=>{const s=c.selections||[],ayak=s.map(x=>{const bul=macBul(x.event,c.date,V),b=bul&&secimOku(x,c.date,V,bul);return {ad:`${x.event||''} · ${x.selection||''}`,tur:turAd(x),lig:bul?.m.l,b,p:b?siteIhtimal(K,b):null};});
    const lig=[...new Set(ayak.map(a=>a.lig).filter(x=>x!=null))];
    return {id:'a'+c.id,t:c.date,n:s.length,ayak,sonuc:{Kazanan:1,Kaybeden:0,'İade':-1}[c.result]??null,oran:c.odds||0,tutar:(c.cashCents||0)/100,net:(c.netCents||0)/100,
      tur:s.length>1?'Kombine':ayak[0]?.tur||'Diğer',lig:lig.length>1?'k':ayak.some(a=>a.lig==null)&&lig.length?'k':lig[0]??null,
      p:ayak.length&&ayak.every(a=>a.p!=null)?ayak.reduce((x,a)=>x*a.p,1):null};});
}
// l: eşleşen tekli bahisler; kombi: birden çok seçimli kuponlar, ayak: [eşleşen seçimler], n: kupondaki seçim sayısı
export function arsivOku(d,V){
  const l=[],kombi=[];let tekli=0;
  for(const c of d){const n=c.selections?.length;if(!n||!['Kazanan','Kaybeden'].includes(c.result))continue;
    const para={oran:c.odds||0,tutar:(c.cashCents||0)/100,net:(c.netCents||0)/100,t:c.date},a=c.selections.map(s=>secimOku(s,c.date,V)).filter(Boolean);
    if(n>1){kombi.push({id:'a'+c.id,...para,n,ayak:a});continue;}
    tekli++;if(a[0])l.push({id:'a'+c.id,...a[0],...para});}
  return {l,tekli,kombi};
}
// Kupon Arşivi sayfasından panoyla gelen paket: gzip + base64url, [[no, tarih, sonuç, yatırılan, net, oran, [[maç, seçim, tür]…]]…]
export async function paketAc(y){
  const b=Uint8Array.from(atob(y.trim().replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),d=JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  if(!Array.isArray(d)||!d.every(c=>Array.isArray(c)&&Array.isArray(c[6])))throw new Error('paket');
  return d.map(([id,date,result,cashCents,netCents,odds,s])=>({id,date,result,cashCents,netCents,odds,selections:s.map(([event,selection,market])=>({event,selection,market}))}));
}
