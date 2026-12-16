// Grafik parçaları. Hepsi HTML/SVG düğümü döndürür; renkler sayfanın değişkenlerinden gelir.
// data-ip taşıyan her işaretin üstüne gelince ya da dokununca açıklaması çıkar.
export const el=(t,a={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(k==='class')e.className=v??'';else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v);}for(const x of c.flat(Infinity))if(x!=null&&x!==false)e.append(x);return e;};
const sv=(t,a={},...c)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const[k,v]of Object.entries(a))if(v!=null)e.setAttribute(k,v);e.append(...c.flat().filter(Boolean));return e;};
const f1=x=>x==null||isNaN(x)?'–':x.toFixed(1).replace('.',','),yz=x=>'%'+Math.round(x*100);

export function ipucuKur(){
  const d=el('div',{id:'ip',role:'status',hidden:''});document.body.append(d);let a=null;
  const ac=e=>{const h=e.target.closest?.('[data-ip]');if(!h){d.hidden=true;a=null;return;}if(h===a)return;a=h;d.textContent=h.dataset.ip;d.hidden=false;
    const r=h.getBoundingClientRect(),w=d.offsetWidth,y=r.top-d.offsetHeight-8;d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';d.style.top=(y<8?r.bottom+8:y)+'px';};
  for(const o of ['pointerover','focusin','click'])document.addEventListener(o,ac);addEventListener('scroll',()=>{d.hidden=true;a=null;},{passive:true});
}
// Kazanma ihtimali: ev / beraberlik / deplasman tek çubukta
export function ucluCubuk(p,adlar,ince){const c=['ev','ber','dep'];
  return el('span',{class:'uclu'+(ince?' ince':''),role:'img','aria-label':adlar.map((a,i)=>`${a} ${yz(p[i])}`).join(', ')},p.map((v,i)=>el('span',{class:c[i],style:`flex:${Math.max(v,.02)}`,'data-ip':`${adlar[i]}: ${yz(v)}`},ince||v<.1?null:yz(v))));}
// Sütun grafiği. l: [{v, ip, alt: altındaki düğüm, c: sınıf}], cizgi: [{v, ad}] yatay ölçü çizgileri
export function sutun(l,{cizgi=[],yuk=120,yaz=f1,sinif=''}={}){
  const en=Math.max(1,...l.map(x=>x.v||0),...cizgi.map(x=>x.v))*1.12;
  return el('div',{class:'sutun '+sinif},el('div',{class:'alan',style:`height:${yuk}px`},
      cizgi.map(c=>el('span',{class:'olcu '+(c.c||''),style:`bottom:${c.v/en*100}%`})),
      l.map(x=>el('span',{class:'s',tabindex:x.ip?0:null,'data-ip':x.ip},x.v==null?el('em',{},'–'):[el('em',{},yaz(x.v)),el('i',{class:x.c||'',style:`height:${x.v/en*100}%`})]))),
    l.some(x=>x.alt!=null)?el('div',{class:'altlar'},l.map(x=>el('span',{},x.alt))):null,
    cizgi.length?el('div',{class:'lejant2'},cizgi.map(c=>el('span',{class:'cz '+(c.c||'')},`${c.ad}: ${f1(c.v)}`))):null);
}
// Skor haritası: p(ev golü, deplasman golü) → ihtimal; son satır ve sütun "5 ve üstü"
export function skorHarita(p,ev,dep,n=6){
  const h=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>p(i,j))),en=Math.max(...h.flat()),et=i=>i===n-1?i+'+':i;
  return el('div',{class:'harita'},el('div',{class:'eks'},el('span',{class:'tk d'},dep+' golü')),el('div',{class:'eksY'},el('span',{class:'tk'},ev+' golü')),
    el('div',{class:'kare',style:`--n:${n}`},el('b',{}),h[0].map((_,j)=>el('b',{},et(j))),h.flatMap((r,i)=>[el('b',{},et(i)),...r.map((v,j)=>el('span',{class:(v/en>.55?'koyu':'')+(v===en?' en':''),style:`--k:${Math.round(v/en*100)}%`,'data-ip':`${ev} ${et(i)} – ${et(j)} ${dep}: ${(v*100).toFixed(1).replace('.',',')} / 100`},v>=.005?yz(v):''))])));
}
// Aralık grafiği: nokta ortalama, çizgi on maçın sekizinin düştüğü yer. sat: [{ad, l:[{o,a,b,c,ad}]}]; her satırın ölçeği kendisine göre
export function aralik(sat){
  return el('div',{class:'aralik'},sat.flatMap(s=>{const en=Math.max(1,...s.l.map(x=>x.b))*1.05;return [el('b',{},s.ad),el('div',{class:'ray3'},s.l.map(x=>el('div',{class:'r '+x.c,tabindex:0,'data-ip':`${x.ad}: ortalama ${f1(x.o)}, on maçın sekizinde ${x.a}–${x.b}`},
    el('span',{class:'yol'},el('i',{style:`left:${x.a/en*100}%;width:${Math.max(1,(x.b-x.a)/en*100)}%`}),el('u',{style:`left:${x.o/en*100}%`})),el('em',{},f1(x.o),el('small',{},`${x.a}–${x.b}`)))))];}));
}
// Nokta karşılaştırması: aynı seçenek için farklı kaynakların ihtimali. sat: [{ad, p:{biz,idd,sit}}]
export const KAYNAK={biz:'Bu site',idd:'İddaa'};
export function noktalar(sat){const var_=Object.keys(KAYNAK).filter(k=>sat.some(s=>s.p[k]!=null));
  return el('div',{class:'noktalar'},el('div',{class:'lejant3'},var_.map(k=>el('span',{class:'im '+k},KAYNAK[k]))),
    sat.map(s=>{const l=var_.filter(k=>s.p[k]!=null).map(k=>[k,s.p[k]]),v=l.map(x=>x[1]),a=Math.min(...v),b=Math.max(...v);
      return el('div',{class:'sr'},el('span',{class:'ad2'},s.ad),el('span',{class:'yol',tabindex:0,'data-ip':`${s.ip||s.ad}. `+l.map(([k,x])=>`${KAYNAK[k]} ${yz(x)}`).join(' · ')},el('i',{style:`left:${a*100}%;width:${(b-a)*100}%`}),l.reverse().map(([k,x])=>el('u',{class:'im '+k,style:`left:${x*100}%`}))),el('span',{class:'de'},s.p.biz==null?'–':yz(s.p.biz)));}),
    el('div',{class:'sr olcek'},el('span',{}),el('span',{class:'yol0'},[0,25,50,75,100].map(x=>el('small',{style:`left:${x}%`},'%'+x))),el('span',{})));
}
// Dağılım alanı: armalar x/y'ye göre yerleşir. l: [{x,y,n: düğüm, ip, git}]
export function sacilim(l,{xAd,yAd,ox,oy}){const g=k=>{const v=l.map(p=>p[k]),a=Math.min(...v),b=Math.max(...v),d=(b-a)*.09||1;return z=>(z-a+d)/(b-a+2*d)*100;},X=g('x'),Y=g('y');
  return el('div',{class:'sacilim'},el('div',{class:'tuval'},el('span',{class:'dik',style:`left:${X(ox)}%`}),el('span',{class:'yat',style:`bottom:${Y(oy)}%`}),
    l.map(p=>el('span',{class:'nk',tabindex:0,style:`left:${X(p.x)}%;bottom:${Y(p.y)}%`,'data-ip':p.ip},p.n)),el('small',{class:'yo'},'↑ '+yAd),el('small',{class:'xo'},xAd+' →')));
}
// Çizgi grafiği. seri: [{c, ad, l:[[x, y]]}]; yaz: değer biçimi; sifir: sıfır çizgisi gösterilsin
export function cizgi(seri,{yuk=150,yaz=f1,ipX=x=>x,sifir=false,adim=false}={}){
  const hep=seri.flatMap(s=>s.l),xs=hep.map(p=>p[0]),ys=hep.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs);let y0=Math.min(...ys,...(sifir?[0]:[])),y1=Math.max(...ys,...(sifir?[0]:[]));const d=(y1-y0)*.12||Math.abs(y1)*.1||1;y0-=d;y1+=d;
  const X=x=>x1===x0?50:(x-x0)/(x1-x0)*100,Y=y=>100-(y-y0)/(y1-y0)*100;
  const yol=l=>l.map((p,i)=>i?(adim?`H${X(p[0])}V${Y(p[1])}`:`L${X(p[0])} ${Y(p[1])}`):`M${X(p[0])} ${Y(p[1])}`).join('')+(adim?'H100':'');
  const uz=seri.reduce((a,s)=>s.l.length>a.length?s.l:a,[]),k=Math.max(1,Math.ceil(uz.length/60)),dur=uz.filter((_,i)=>i%k===0||i===uz.length-1);
  return el('div',{class:'cizgiG'},el('div',{class:'alan',style:`height:${yuk}px`},sv('svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':'true'},sifir?sv('path',{d:`M0 ${Y(0)}H100`,class:'sfr'}):null,seri.map(s=>sv('path',{d:yol(s.l),class:'yl '+s.c}))),
      seri.map(s=>el('u',{class:s.c,style:`left:${X(s.l.at(-1)[0])}%;top:${Y(s.l.at(-1)[1])}%`})),
      dur.map((p,i)=>{const a=i?(X(dur[i-1][0])+X(p[0]))/2:0,b=i<dur.length-1?(X(dur[i+1][0])+X(p[0]))/2:100;return el('span',{class:'dk',style:`left:${a}%;width:${Math.max(.5,b-a)}%`,'data-ip':`${ipX(p[0])}: `+seri.map(s=>{const q=s.l.filter(z=>z[0]<=p[0]).at(-1)||s.l[0];return (seri.length>1?s.ad+' ':'')+yaz(q[1]);}).join(' · ')});})),
    el('div',{class:'lejant3'},seri.map(s=>el('span',{class:'cs '+s.c},`${s.ad} `,el('b',{},yaz(s.l.at(-1)[1]))))));
}
// Güvenilirlik: site ne dedi (yatay), ne oldu (dikey). Nokta köşegenin üstündeyse dediği tutmuş. l: [{x,y,n}], %50–%100
export function guvenilir(l){const p=v=>(v-.5)/.5*100,en=Math.max(...l.map(x=>x.n));
  return el('div',{class:'sacilim kare2'},el('div',{class:'tuval'},sv('svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':'true'},sv('path',{d:'M0 100L100 0',class:'sfr'})),
    l.map(q=>el('span',{class:'nk yv',tabindex:0,style:`left:${p(q.x)}%;bottom:${p(q.y)}%;--b:${Math.round(12+18*Math.sqrt(q.n/en))}px`,'data-ip':`Site ${yz(q.x)} dedi, ${yz(q.y)} tuttu (${q.n.toLocaleString('tr-TR')} tahmin)`})),
    el('small',{class:'yo'},'↑ Gerçekte tutan'),el('small',{class:'xo'},'Sitenin dediği →'),[60,70,80,90].map(v=>[el('small',{class:'tx',style:`left:${p(v/100)}%`},'%'+v),el('small',{class:'ty',style:`bottom:${p(v/100)}%`},'%'+v)])));
}
// Tablo hücresinde çubuk
export const hucre=(v,en,yaz,c='')=>el('span',{class:'hb '+c},el('i',{style:`width:${Math.max(0,Math.min(1,v/en))*100}%`}),el('b',{},yaz));
// Son maçların küçük sütunları
export const minik=l=>{const en=Math.max(1,...l);return el('span',{class:'minik',role:'img','aria-label':l.join(', '),'data-ip':'Son maçlar: '+l.join(', ')},l.map(v=>el('i',{class:v?'':'s0',style:`height:${v?Math.max(18,v/en*100):6}%`})));};
// Kâr/zarar çubuğu: ortadan sağa kâr, sola zarar
export const artiEksi=(v,en,yaz)=>{const w=Math.min(50,Math.abs(v)/en*50);return el('span',{class:'pm'},el('i',{class:v<0?'e':'',style:v<0?`right:50%;width:${w}%`:`left:50%;width:${w}%`}),el('b',{},yaz));};
