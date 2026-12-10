(function(){
"use strict";
const _raw=document.getElementById('data').textContent.trim();
const _load = _raw.startsWith('{') ? Promise.resolve(JSON.parse(_raw)) : fetch(document.getElementById('data').dataset.src||'data.json').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); });
const _yraw=document.getElementById('ydata').textContent.trim();
const _yload = _yraw.startsWith('{') ? Promise.resolve(JSON.parse(_yraw)) : fetch(document.getElementById('ydata').dataset.src||'yerel.json').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); });
Promise.all([_load,_yload]).then(([a,b])=>start(a,b)).catch(e=>{document.querySelector('main').innerHTML='<div class="note warn">Veri yüklenemedi: '+String(e).replace(/</g,'&lt;')+'</div>';});
function start(D,Y){
const _ld=document.getElementById('loading'); if(_ld) _ld.remove();
let DL=null; try{ if(window.claude&&window.claude.use) window.claude.use('downloads').then(x=>{DL=x;}).catch(()=>{}); }catch(e){}
const P = D.parties, NP = P.length, DISTS = D.dists;
const PNAME = {DP:"Demokrat Parti",TAM:"Toplumsal Adalet ve Mücadele Partisi",CTP:"Cumhuriyetçi Türk Partisi",UBP:"Ulusal Birlik Partisi",BY:"Bağımsızlık Yolu",HP:"Halkın Partisi",YDP:"Yeniden Doğuş Partisi",TDP:"Toplumcu Demokrasi Partisi","BAĞ":"Bağımsız"};
const PLAB = {TAM:"TAM Parti"};
const plab = p => PLAB[p]||p;
const COL = {DP:"#D7262D",TAM:"#00B3C6",CTP:"#1E8E3E",UBP:"#F07D00",BY:"#1A1A1A",HP:"#8E1B2B",YDP:"#3FA9E0",TDP:"#24418F","BAĞ":"#5f6672"};
const DLAB = d => d.charAt(0)+d.slice(1).toLocaleLowerCase('tr-TR');
const titleCase = s => s ? s.toLocaleLowerCase('tr-TR').replace(/(^|[\s\-\(\/])(\S)/g,(m,a,b)=>a+b.toLocaleUpperCase('tr-TR')) : s;
const nf = new Intl.NumberFormat('tr-TR'), nf1 = new Intl.NumberFormat('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1}), nf2 = new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt = n => nf.format(n), pct = (x,d=1) => (d===2?nf2:nf1).format(x)+'%';
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const lum = h => { const n=parseInt(h.slice(1),16), c=[n>>16&255,n>>8&255,n&255].map(v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; };
const pill = p => `<span class="pill" style="background:${COL[p]};color:${lum(COL[p])>0.3?'#14181f':'#fff'}">${esc(plab(p))}</span>`;
const leadH = r => r.tie ? `${pill(r.lead)} <span class="muted small">=</span> ${pill(r.second)}` : pill(r.lead);

// ---------- Derived data ----------
const C = D.cands.map((c,i)=>({i,p:c[0],o:c[1],n:c[2],d:c[3],el:!!c[4]}));
const NC = C.length;
const B = D.boxes.map((b,k)=>{
  const mu=b.slice(8,8+NP), sm=mu.reduce((a,x)=>a+x,0);
  const sh=mu.map(x=> sm? x/sm*100 : 0);
  const ord=[...P.keys()].sort((a,b2)=>mu[b2]-mu[a]);
  return {k,di:b[0],no:b[1],bel:b[2],mah:b[3],loc:b[2]? titleCase(b[3]) : "Konum belirtilmemiş",belL:b[2]?titleCase(b[2]):"—",
    reg:b[4],voted:b[5],valid:b[6],inv:b[7],mu,sm,sh,lead:P[ord[0]],second:P[ord[1]],tie:mu[ord[0]]===mu[ord[1]],margin:sh[ord[0]]-sh[ord[1]],
    turn: b[4]? b[5]/b[4]*100 : 0, invr: b[5]? b[7]/b[5]*100 : 0};
});
const T = D.T;
// candidate tercih totals: national and by voter district
const ct = new Array(NC).fill(0), ctd = C.map(()=>new Array(DISTS.length).fill(0));
for(const b of B){const row=T[b.k]; for(let i=0;i<NC;i++){const v=row[i]; if(v){ct[i]+=v; ctd[i][b.di]+=v;}}}
const natMu = P.map((_,j)=>B.reduce((a,b)=>a+b.mu[j],0));
const natMuSum = natMu.reduce((a,x)=>a+x,0);
const natSh = natMu.map(x=>x/natMuSum*100);
// seats from elected list
const seatsBy = {}; P.forEach(p=>seatsBy[p]=0); D.elected.forEach(e=>seatsBy[e.p]++);
const electedDist = {}; D.elected.forEach(e=>electedDist[e.p+'|'+e.n]=e.dist);
// in-party rank per district list
const groups = {};
C.forEach(c=>{ if(c.p==='BAĞ') return; (groups[c.p+'|'+c.d] ||= []).push(c); });
Object.values(groups).forEach(g=>{ g.slice().sort((a,b)=>ct[b.i]-ct[a.i]||a.o-b.o).forEach((c,r)=>{c.rank=r+1; c.move=c.o-(r+1);}); });
C.forEach(c=>{ c.t=ct[c.i]; c.mu = c.p==='BAĞ'?0:natMu[P.indexOf(c.p)]; c.tot=c.t+c.mu; c.home = c.t? ctd[c.i][c.d]/c.t*100 : 0; });

function agg(list){
  const a={n:list.length,reg:0,voted:0,valid:0,inv:0,mu:new Array(NP).fill(0)};
  for(const b of list){a.reg+=b.reg;a.voted+=b.voted;a.valid+=b.valid;a.inv+=b.inv;for(let j=0;j<NP;j++)a.mu[j]+=b.mu[j];}
  a.sm=a.mu.reduce((x,y)=>x+y,0); a.sh=a.mu.map(x=>a.sm?x/a.sm*100:0);
  const ord=[...P.keys()].sort((x,y)=>a.mu[y]-a.mu[x]); a.lead=P[ord[0]]; a.second=P[ord[1]]; a.tie=a.mu[ord[0]]===a.mu[ord[1]]; a.margin=a.sh[ord[0]]-a.sh[ord[1]];
  a.turn=a.reg?a.voted/a.reg*100:0; a.invr=a.voted?a.inv/a.voted*100:0; return a;
}
const NAT = agg(B);
const byDist = DISTS.map((_,di)=>agg(B.filter(b=>b.di===di)));
// share of valid ballots that carried a preference for the candidate: nationally, and in the candidate's own district
C.forEach(c=>{ c.gen = c.t/NAT.valid*100; c.ilce = ctd[c.i][c.d]/byDist[c.d].valid*100; });

// ---------- tooltip ----------
const tip=document.getElementById('tip');
document.addEventListener('mousemove',e=>{
  const t=e.target.closest('[data-tip]');
  if(!t){tip.style.opacity=0;return;}
  tip.innerHTML=t.getAttribute('data-tip'); tip.style.opacity=1;
  const w=tip.offsetWidth,h=tip.offsetHeight; let x=e.clientX+14,y=e.clientY+14;
  if(x+w>innerWidth-8)x=e.clientX-w-14; if(y+h>innerHeight-8)y=e.clientY-h-14;
  tip.style.left=x+'px'; tip.style.top=y+'px';
});

// ---------- helpers ----------
function hbars(el,rows,opt={}){ // rows: {lab,val,color,tip,txt,mark}
  const max=opt.max ?? Math.max(...rows.map(r=>r.val),0.0001);
  el.innerHTML=`<div class="hb">${rows.map(r=>`
    <div class="lab" title="${esc(r.labPlain||'')}">${r.lab}</div>
    <div class="track" data-tip="${esc(r.tip||'')}">
      <div class="bar" style="width:${Math.max(0,r.val/max*100)}%;background:${r.color||'var(--accent2)'}"></div>
      ${r.mark!=null?`<div class="thr" style="left:${r.mark/max*100}%;border-left:2px solid #333;opacity:.55"></div>`:''}
      ${opt.thr!=null?`<div class="thr" style="left:${opt.thr/max*100}%"></div>`:''}
    </div>
    <div class="val">${r.txt}</div>`).join('')}</div>`;
}
function heatColor(dev,scale=15){ // diverging: blue (below) – gray – orange (above)
  const t=Math.max(-1,Math.min(1,dev/scale));
  if(Math.abs(t)<0.04) return 'transparent';
  const [r,g,b]= t>0? [140,90,60] : [90,110,140];
  return `rgba(${r},${g},${b},${(Math.abs(t)*0.55).toFixed(3)})`;
}
// generic sortable paged table
function table(cfg){
  // cfg: el, pager, cols:[{k,lab,num,fmt,get,html,w}], rows(), pageSize, onRow, sort:{k,dir}
  const st={k:cfg.sort?.k,dir:cfg.sort?.dir||-1,page:0};
  function render(){
    let rows=cfg.rows();
    const col=cfg.cols.find(c=>c.k===st.k);
    const g=col?(col.get||((r)=>r[col.k])):null;
    const cmp=(a,b)=>{const x=g(a),y=g(b); return (typeof x==='string'? x.localeCompare(y,'tr'):x-y)*st.dir;};
    if(col){ rows=rows.slice().sort(cmp); }
    st.rank=null;
    if(cfg.rankRows&&col){ // sequential position in the current order, computed before the search filter
      const tb=cfg.tieBreak||(()=>0), full=(a,b)=>cmp(a,b)||tb(a,b);
      rows=rows.slice().sort(full);
      st.rank=new Map(cfg.rankRows().slice().sort(full).map((r,i)=>[r,i+1]));
    }
    const ps=cfg.pageSize||rows.length||1, pages=Math.max(1,Math.ceil(rows.length/ps)); if(st.page>=pages)st.page=0;
    const view=rows.slice(st.page*ps,st.page*ps+ps);
    const rth = st.rank? `<th class="n" title="Tablonun şu anki sıralamasına göre sıra; arama bu sırayı değiştirmez">Sıra</th>` : '';
    const th=rth+cfg.cols.map(c=>`<th class="s ${c.num?'n':''} ${st.k===c.k?(st.dir>0?'asc':'desc'):''}" data-k="${c.k}">${c.lab}</th>`).join('');
    const tb=view.map((r,ri)=>`<tr class="${cfg.onRow?'click':''}" data-i="${st.page*ps+ri}">${st.rank?`<td class="n muted">${st.rank.has(r)?fmt(st.rank.get(r)):'—'}</td>`:''}${cfg.cols.map(c=>{const v=(c.get||(x=>x[c.k]))(r); const h=c.html?c.html(r,v):(c.fmt?c.fmt(v,r):esc(v)); const s=c.style?c.style(r,v):''; return `<td class="${c.num?'n':''}${c.wrap?' wr':''}" style="${s}">${h}</td>`;}).join('')}</tr>`).join('');
    cfg.el.innerHTML=`<thead><tr>${th}</tr></thead><tbody>${tb||`<tr><td colspan="${cfg.cols.length+(st.rank?1:0)}" class="muted">Kayıt yok</td></tr>`}</tbody>`;
    cfg.el.querySelectorAll('th.s').forEach(h=>h.onclick=()=>{const k=h.dataset.k; if(st.k===k)st.dir*=-1; else {st.k=k; const c=cfg.cols.find(c=>c.k===k); st.dir=c.asc?1:(c.num?-1:1);} st.page=0; render();});
    if(cfg.onRow) cfg.el.querySelectorAll('tbody tr.click').forEach(tr=>tr.onclick=()=>cfg.onRow(rows[+tr.dataset.i]));
    if(cfg.pager){ cfg.pager.innerHTML = pages>1? `<span>${fmt(rows.length)} kayıt · sayfa ${st.page+1}/${pages}</span><button ${st.page?'':'disabled'} data-a="-1">‹ Önceki</button><button ${st.page<pages-1?'':'disabled'} data-a="1">Sonraki ›</button>` : `<span>${fmt(rows.length)} kayıt</span>`;
      cfg.pager.querySelectorAll('button').forEach(b=>b.onclick=()=>{st.page+=+b.dataset.a; render();}); }
    st.lastRows=rows;
    const wr=cfg.el.parentElement; if(wr&&wr.classList.contains('tall')) wr.scrollTop=0;
  }
  render(); return {render,reset(){st.page=0;render();},rows:()=>st.lastRows,rankOf:r=>st.rank&&st.rank.get(r)};
}
function csv(name,cols,rows){
  const q=v=>{v=String(v??''); return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};
  const txt='﻿'+[cols.map(c=>q(c[0])).join(';'),...rows.map(r=>cols.map(c=>q(c[1](r))).join(';'))].join('\n');
  const btn0=document.activeElement;
  if(DL){ DL.save({filename:name,data:txt}).then(()=>{}).catch(()=>{ if(btn0&&btn0.tagName==='BUTTON'){const o=btn0.textContent; btn0.textContent='İndirme iptal edildi'; setTimeout(()=>btn0.textContent=o,2000);} }); return; }
  let framed=true; try{framed=window.top!==window;}catch(e){}
  if(framed){ const btn=document.activeElement; navigator.clipboard.writeText(txt.slice(1)).then(()=>{ if(btn&&btn.tagName==='BUTTON'){const o=btn.textContent; btn.textContent='Panoya kopyalandı ('+rows.length+' satır)'; setTimeout(()=>btn.textContent=o,2200);} }).catch(()=>{ if(btn) btn.textContent='Kopyalanamadı'; }); return; }
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'})); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
const shareCols = ['CTP','UBP','TDP','YDP','DP','HP','TAM','BY'].map(p=>({k:'s_'+p,lab:esc(plab(p))+' %',num:true,get:r=>r.sh[P.indexOf(p)],fmt:v=>nf1.format(v),style:(r,v)=>`background:linear-gradient(90deg, ${COL[p]}26 ${Math.min(100,v)}%, transparent ${Math.min(100,v)}%)`}));
const opt = (arr,all) => (all?`<option value="">${all}</option>`:'')+arr.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');

// ---------- drawer ----------
const drawer=document.getElementById('drawer'), drBody=document.getElementById('drBody');
function openDrawer(html,after){drBody.innerHTML=html; drawer.classList.add('on'); drawer.querySelector('.panel').scrollTop=0; after&&after();}
document.getElementById('drClose').onclick=()=>drawer.classList.remove('on');
drawer.onclick=e=>{if(e.target===drawer)drawer.classList.remove('on');};
document.addEventListener('keydown',e=>{if(e.key==='Escape')drawer.classList.remove('on');});

function boxDetail(b){
  const row=T[b.k];
  const top=C.map(c=>({c,v:row[c.i]})).filter(x=>x.v>0).sort((a,b2)=>b2.v-a.v).slice(0,15);
  const tsum=C.reduce((a,c)=>a+(c.p!=='BAĞ'?row[c.i]:0),0);
  openDrawer(`<div class="eyebrow muted small">${esc(DLAB(DISTS[b.di]))} İlçesi · Sandık ${b.no}</div>
    <h2>${esc(b.loc)}</h2><p class="muted">${esc(b.belL)} Belediyesi</p>
    <div class="kpis">
      <div class="kpi"><div class="l">Kayıtlı</div><div class="v">${fmt(b.reg)}</div></div>
      <div class="kpi"><div class="l">Oy kullanan</div><div class="v">${fmt(b.voted)}</div><div class="s">katılım ${pct(b.turn)}</div></div>
      <div class="kpi"><div class="l">Geçerli pusula</div><div class="v">${fmt(b.valid)}</div></div>
      <div class="kpi"><div class="l">Geçersiz</div><div class="v">${fmt(b.inv)}</div><div class="s">${pct(b.invr)}</div></div>
    </div>
    <div class="card"><h3>Parti sonuçları</h3><div class="hint">Gri işaret: ülke geneli oran.</div><div id="dbBars"></div></div>
    <div class="card"><h3>En çok tercih alan adaylar</h3><div class="hint">Bu sandıkta toplam ${fmt(tsum)} parti adayı tercih oyu.</div>
      <div class="tw"><table><thead><tr><th>Aday</th><th>Parti</th><th>Aday olduğu ilçe</th><th class="n">Tercih</th></tr></thead><tbody>
      ${top.map(x=>`<tr><td>${esc(titleCase(x.c.n))} ${x.c.el?'<span class="tag-el">Seçildi</span>':''}</td><td>${pill(x.c.p)}</td><td>${esc(DLAB(DISTS[x.c.d]))}</td><td class="n">${fmt(x.v)}</td></tr>`).join('')}
      </tbody></table></div></div>`,
    ()=>hbars(document.getElementById('dbBars'), P.map((p,j)=>({lab:pill(p),val:b.sh[j],mark:natSh[j],color:COL[p],txt:`${pct(b.sh[j])} <span class="muted">(${fmt(b.mu[j])})</span>`,tip:`<b>${esc(PNAME[p])}</b><br>${fmt(b.mu[j])} mühür · ${pct(b.sh[j])}<br>Ülke geneli: ${pct(natSh[j])}`})).sort((a,c)=>c.val-a.val),{max:Math.max(60,...b.sh)}));
}
function placeDetail(title,sub,list){
  const a=agg(list);
  openDrawer(`<div class="eyebrow muted small">${esc(sub)}</div><h2>${esc(title)}</h2>
    <div class="kpis">
      <div class="kpi"><div class="l">Sandık</div><div class="v">${fmt(a.n)}</div></div>
      <div class="kpi"><div class="l">Kayıtlı</div><div class="v">${fmt(a.reg)}</div></div>
      <div class="kpi"><div class="l">Katılım</div><div class="v">${pct(a.turn)}</div></div>
      <div class="kpi"><div class="l">Geçersiz</div><div class="v">${pct(a.invr)}</div></div>
    </div>
    <div class="card"><h3>Parti sonuçları</h3><div class="hint">Gri işaret: ülke geneli oran.</div><div id="plBars"></div></div>
    <div class="card"><h3>Sandıklar</h3><div class="tw"><table id="plBoxes"></table></div></div>`,()=>{
      hbars(document.getElementById('plBars'),P.map((p,j)=>({lab:pill(p),val:a.sh[j],mark:natSh[j],color:COL[p],txt:pct(a.sh[j]),tip:`<b>${esc(PNAME[p])}</b><br>${fmt(a.mu[j])} mühür · ${pct(a.sh[j])}<br>Ülke: ${pct(natSh[j])}`})).sort((x,y)=>y.val-x.val),{max:Math.max(60,...a.sh)});
      table({el:document.getElementById('plBoxes'),rows:()=>list,sort:{k:'no',dir:1},onRow:boxDetail,cols:[
        {k:'no',lab:'No',num:true},{k:'loc',lab:'Mahalle/Köy'},{k:'reg',lab:'Kayıtlı',num:true,fmt:fmt},{k:'turn',lab:'Katılım',num:true,fmt:v=>pct(v)},
        {k:'lead',lab:'Birinci',html:(r)=>pill(r.lead)},...shareCols.slice(0,4)]});
    });
}
function candDetail(c){
  const pj=P.indexOf(c.p);
  const rate = DISTS.map((_,di)=> pj>=0 && byDist[di].mu[pj] ? ctd[c.i][di]/byDist[di].mu[pj]*100 : 0);
  const boxes = B.map(b=>({b,v:T[b.k][c.i], r: pj>=0&&b.mu[pj]? T[b.k][c.i]/b.mu[pj]*100:0})).filter(x=>x.v>0);
  const topBoxes = boxes.slice().sort((x,y)=>y.v-x.v).slice(0,15);
  const places={}; boxes.forEach(x=>{const k=x.b.bel+'|'+x.b.mah; (places[k] ||= {loc:x.b.loc,bel:x.b.belL,v:0,mu:0}); places[k].v+=x.v; places[k].mu+= pj>=0?x.b.mu[pj]:0;});
  const topPl=Object.values(places).sort((x,y)=>y.v-x.v).slice(0,12);
  const grp = c.p!=='BAĞ'? groups[c.p+'|'+c.d] : null;
  openDrawer(`<div class="eyebrow muted small">${esc(PNAME[c.p])} · ${esc(DLAB(DISTS[c.d]))} listesi · pusula sırası ${c.o}</div>
    <h2>${esc(titleCase(c.n))} ${c.el?'<span class="tag-el">Seçildi</span>':''}</h2>
    ${(()=>{const b=c.el&&BIO.get(c.p+'|'+c.n); return b?`<div class="note small" style="margin:4px 0 12px"><b>Yaş:</b> ${b.age} · <b>Eğitim:</b> ${b.edu?esc(b.edu):'özgeçmişte yok'} · <b>Milletvekilliği:</b> ${b.term}. dönemi${b.note?' ('+esc(b.note)+')':''} · <a href="${BIO_SRC}" target="_blank" rel="noopener">kaynak</a></div>`:'';})()}
    <div class="kpis">
      <div class="kpi"><div class="l">Tercih oyu</div><div class="v">${fmt(c.t)}</div><div class="s">genel ${pct(c.gen,2)} · ilçesinde ${pct(c.ilce,2)}</div></div>
      ${c.p!=='BAĞ'?`<div class="kpi"><div class="l">Mühür oyu</div><div class="v">${fmt(c.mu)}</div></div>
      <div class="kpi"><div class="l">Toplam</div><div class="v">${fmt(c.tot)}</div></div>
      <div class="kpi"><div class="l">Parti içi sıra</div><div class="v">${c.rank} / ${grp.length}</div><div class="s">${c.move>0?'▲ '+c.move+' basamak yükseldi':c.move<0?'▼ '+(-c.move)+' basamak düştü':'pusula sırasında kaldı'}</div></div>`:''}
    </div>
    <div class="card"><h3>Tercih oylarının geldiği ilçeler</h3><div class="hint">Kendi ilçesinden gelen pay: ${pct(c.home)}.${pj>=0?' Sağdaki oran: o ilçedeki 100 '+esc(plab(c.p))+' pusulası başına tercih.':''}</div><div id="cdBars"></div></div>
    <div class="grid g2">
      <div class="card"><h3>En çok tercih aldığı yerler</h3><div class="tw"><table><thead><tr><th>Mahalle/Köy</th><th class="n">Tercih</th></tr></thead><tbody>${topPl.map(p=>`<tr><td>${esc(p.loc)} <span class="muted small">${esc(p.bel)}</span></td><td class="n">${fmt(p.v)}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><h3>En çok tercih aldığı sandıklar</h3><div class="tw"><table><thead><tr><th>Sandık</th><th class="n">Tercih</th></tr></thead><tbody>${topBoxes.map(x=>`<tr><td>${esc(DLAB(DISTS[x.b.di]))} ${x.b.no} · <span class="muted small">${esc(x.b.loc)}</span></td><td class="n">${fmt(x.v)}</td></tr>`).join('')}</tbody></table></div></div>
    </div>
    ${grp?`<div class="card"><h3>${esc(plab(c.p))} ${esc(DLAB(DISTS[c.d]))} listesi</h3><div class="tw"><table><thead><tr><th class="n">Sıra</th><th>Aday</th><th class="n">Pusula sırası</th><th class="n">Tercih</th></tr></thead><tbody>${grp.slice().sort((a,b)=>a.rank-b.rank).map(g=>`<tr style="${g===c?'background:var(--hl)':''}"><td class="n">${g.rank}</td><td>${esc(titleCase(g.n))} ${g.el?'<span class="tag-el">Seçildi</span>':''}</td><td class="n">${g.o}</td><td class="n">${fmt(g.t)}</td></tr>`).join('')}</tbody></table></div></div>`:''}`,
  ()=>hbars(document.getElementById('cdBars'),DISTS.map((d,di)=>({lab:esc(DLAB(d))+(di===c.d?' ★':''),val:ctd[c.i][di],color:COL[c.p],txt:`${fmt(ctd[c.i][di])}${pj>=0?` <span class="muted">· ${nf1.format(rate[di])}</span>`:''}`,tip:`<b>${esc(DLAB(d))}</b> sandıklarından ${fmt(ctd[c.i][di])} tercih (${pct(c.t?ctd[c.i][di]/c.t*100:0)})`}))));
}

// ---------- GENEL ----------
function renderGenel(){
  renderPerMv();
  const o=D.official;
  const k=[["Kayıtlı seçmen",fmt(NAT.reg),""],["Oy kullanan",fmt(NAT.voted),"katılım "+pct(NAT.turn,2)],["Geçerli pusula",fmt(NAT.valid),""],["Geçersiz pusula",fmt(NAT.inv),pct(NAT.invr,2)+" oy kullananın"],["Sandık",fmt(B.length),"tamamı açıldı"],["Aday",fmt(NC),"8 parti + 7 bağımsız"]];
  document.getElementById('kpis').innerHTML=k.map(x=>`<div class="kpi"><div class="l">${x[0]}</div><div class="v">${x[1]}</div><div class="s">${x[2]}</div></div>`).join('');
  document.getElementById('sysnote').innerHTML=`<b>Resmi tablolar hakkında kısa not:</b> Sandık sonuçlarında her aday için "Mühür" ve "Tercih" oyları ayrı gösterilir; aynı partinin tüm adaylarının mühür sayısı eşittir. Partinin resmi oyu, mühür sayısının aday sayısıyla (50) çarpımına eşittir (ör. CTP ${fmt(natMu[P.indexOf('CTP')])} × 50 = ${fmt(o.partyVotes.CTP)}). Resmi ilçe tabloları ülke toplamının ilçe sandalye sayısıyla orantılı payını gösterir; bu yüzden ilçelerin <i>gerçek</i> parti desteği aşağıda sandık verisinden ayrıca hesaplandı.`;
  const rows=P.map((p,j)=>({p,j,sh:natSh[j]})).sort((a,b)=>b.sh-a.sh);
  hbars(document.getElementById('partyBars'),rows.map(r=>({lab:pill(r.p),val:r.sh,color:COL[r.p],txt:`${pct(r.sh,2)}`,tip:`<b>${esc(PNAME[r.p])}</b><br>${fmt(natMu[r.j])} mühür<br>${fmt(natMu[r.j]*50)} oy · ${pct(r.sh,2)}<br>${seatsBy[r.p]} milletvekili`})),{thr:5,max:45});
  const order=['CTP','TDP','HP','DP','YDP','UBP','TAM','BY'];
  let seats=[]; order.forEach(p=>{for(let i=0;i<seatsBy[p];i++)seats.push(p);});
  document.getElementById('seatGrid').innerHTML=seats.map((p,i)=>`<span style="background:${COL[p]}" data-tip="<b>${esc(PNAME[p])}</b>: ${seatsBy[p]} sandalye"></span>`).join('');
  document.getElementById('seatLegend').innerHTML=order.filter(p=>seatsBy[p]).map(p=>`<span><span class="sw" style="background:${COL[p]}"></span>${esc(plab(p))} <b>${seatsBy[p]}</b></span>`).join('')+`<span class="muted">Çoğunluk için 26</span>`;
  const wins={}; P.forEach(p=>wins[p]=0); let ties=0; B.forEach(b=>{ if(b.tie) ties++; else wins[b.lead]++; });
  hbars(document.getElementById('boxWins'),P.filter(p=>wins[p]).sort((a,b)=>wins[b]-wins[a]).map(p=>({lab:pill(p),val:wins[p],color:COL[p],txt:`${fmt(wins[p])} <span class="muted">(${pct(wins[p]/B.length*100)})</span>`,tip:`<b>${esc(PNAME[p])}</b> ${fmt(wins[p])} sandıkta birinci`})));
  document.getElementById('winHint').textContent=`Her partinin tek başına birinci çıktığı sandık sayısı (${ties} sandıkta ilk iki parti eşit).`;
  const ptab=rows.map(r=>({...r}));
  table({el:document.getElementById('partyTable'),rows:()=>ptab,sort:{k:'sh',dir:-1},cols:[
    {k:'p',lab:'Parti',html:r=>`${pill(r.p)} <span class="small">${esc(PNAME[r.p])}</span>`},
    {k:'mu',lab:'Mühür',num:true,get:r=>natMu[r.j],fmt:fmt},
    {k:'oy',lab:'Oy (×50)',num:true,get:r=>natMu[r.j]*50,fmt:fmt},
    {k:'sh',lab:'Oran',num:true,fmt:v=>pct(v,2)},
    {k:'bar',lab:'Baraj',get:r=>r.sh,html:(r,v)=>v>=5?'<span class="muted">Geçti</span>':'<b>Altında</b>'},
    {k:'seat',lab:'Milletvekili',num:true,get:r=>seatsBy[r.p],fmt:fmt},
    {k:'wins',lab:'Birinci olduğu sandık',num:true,get:r=>wins[r.p],fmt:fmt}]});
  // heat
  const hp=['CTP','UBP','TDP','YDP','DP','HP','TAM','BY'];
  const el=document.getElementById('distHeat');
  el.innerHTML=`<thead><tr><th>İlçe</th><th class="n">Katılım</th>${hp.map(p=>`<th class="n">${esc(plab(p))}</th>`).join('')}</tr></thead><tbody>`+
   byDist.map((a,di)=>`<tr><td><b>${esc(DLAB(DISTS[di]))}</b></td><td class="n">${pct(a.turn)}</td>${hp.map(p=>{const j=P.indexOf(p),dv=a.sh[j]-natSh[j];return `<td class="h" style="background:${heatColor(dv,8)}" data-tip="<b>${esc(DLAB(DISTS[di]))} · ${esc(plab(p))}</b><br>${pct(a.sh[j],2)} (ülke ${pct(natSh[j],2)})<br>Fark: ${dv>0?'+':''}${nf2.format(dv)} puan">${nf1.format(a.sh[j])}</td>`;}).join('')}</tr>`).join('')+
   `<tr><td><b>Ülke</b></td><td class="n">${pct(NAT.turn)}</td>${hp.map(p=>`<td class="h">${nf1.format(natSh[P.indexOf(p)])}</td>`).join('')}</tr></tbody>`;
}

// ---------- İLÇE ----------
let curDist=0;
function renderIlce(){
  const chips=document.getElementById('distChips');
  chips.innerHTML=DISTS.map((d,i)=>`<button data-i="${i}" class="${i===curDist?'on':''}">${esc(DLAB(d))}</button>`).join('');
  chips.querySelectorAll('button').forEach(b=>b.onclick=()=>{curDist=+b.dataset.i; renderIlce();});
  const a=byDist[curDist], d=DISTS[curDist];
  document.getElementById('distKpis').innerHTML=[["Sandık",fmt(a.n),""],["Kayıtlı seçmen",fmt(a.reg),""],["Katılım",pct(a.turn),"ülke "+pct(NAT.turn)],["Geçersiz",pct(a.invr),"ülke "+pct(NAT.invr)],["Milletvekili",D.seats[d],"1 milletvekili / "+fmt(Math.round(a.reg/D.seats[d]))+" kayıtlı seçmen"],["Birinci parti",esc(plab(a.lead)),"fark "+nf1.format(a.margin)+" puan"]]
    .map(x=>`<div class="kpi"><div class="l">${x[0]}</div><div class="v">${x[1]}</div><div class="s">${x[2]}</div></div>`).join('');
  document.getElementById('distBarsTitle').textContent=DLAB(d)+' — parti desteği';
  hbars(document.getElementById('distBars'),P.map((p,j)=>({lab:pill(p),val:a.sh[j],mark:natSh[j],color:COL[p],txt:pct(a.sh[j]),tip:`<b>${esc(PNAME[p])}</b><br>${fmt(a.mu[j])} mühür · ${pct(a.sh[j],2)}<br>Ülke: ${pct(natSh[j],2)}`})).sort((x,y)=>y.val-x.val),{max:50});
  const mps=D.elected.filter(e=>e.dist===d);
  document.getElementById('distMPs').innerHTML=`<thead><tr><th>Parti</th><th>Aday</th><th class="n">Tercih</th><th class="n">Toplam</th></tr></thead><tbody>${mps.map(e=>`<tr class="click" data-n="${esc(e.p+'|'+e.n)}"><td>${pill(e.p)}</td><td>${esc(titleCase(e.n))}</td><td class="n">${fmt(e.te)}</td><td class="n">${fmt(e.to)}</td></tr>`).join('')}</tbody>`;
  document.querySelectorAll('#distMPs tr.click').forEach(tr=>tr.onclick=()=>{const [p,n]=tr.dataset.n.split('|'); const c=C.find(c=>c.p===p&&c.n===n); c&&candDetail(c);});
  const bl={}; B.filter(b=>b.di===curDist).forEach(b=>(bl[b.belL] ||= []).push(b));
  const rows=Object.entries(bl).map(([k,l])=>({name:k,list:l,...agg(l)}));
  table({el:document.getElementById('distBel'),rows:()=>rows,sort:{k:'reg',dir:-1},onRow:r=>placeDetail(r.name+' Belediyesi',DLAB(d)+' İlçesi',r.list),cols:[
    {k:'name',lab:'Belediye'},{k:'n',lab:'Sandık',num:true},{k:'reg',lab:'Kayıtlı',num:true,fmt:fmt},{k:'turn',lab:'Katılım',num:true,fmt:v=>pct(v)},{k:'lead',lab:'Birinci',html:r=>leadH(r)},...shareCols]});
}

// ---------- YER ----------
let yerLvl='bel', yerT=null, kaleP='CTP';
function yerRows(){
  const di=document.getElementById('yerDist').value, bel=document.getElementById('yerBel').value, q=document.getElementById('yerQ').value.trim().toLocaleLowerCase('tr-TR');
  const g={};
  B.forEach(b=>{ if(di!==''&&b.di!==+di) return; if(bel!==''&&b.belL!==bel) return;
    const key= yerLvl==='bel'? b.belL : b.belL+'|'+b.loc; (g[key] ||= {name: yerLvl==='bel'?(b.bel?b.belL:'Konum belirtilmemiş'):b.loc, bel:b.belL, dist:DLAB(DISTS[b.di]), list:[]}).list.push(b);});
  return Object.values(g).map(r=>Object.assign(r,agg(r.list))).filter(r=>!q||r.name.toLocaleLowerCase('tr-TR').includes(q)||r.bel.toLocaleLowerCase('tr-TR').includes(q));
}
function renderYer(){
  const ds=document.getElementById('yerDist'), bs=document.getElementById('yerBel');
  if(!ds.options.length){ ds.innerHTML=opt(DISTS.map((d,i)=>[i,DLAB(d)]),'Tümü'); ds.onchange=()=>{fillBel(); yerT.reset(); renderKale();}; bs.onchange=()=>{yerT.reset();renderKale();}; document.getElementById('yerQ').oninput=()=>yerT.reset();
    document.querySelectorAll('#lvlSeg button').forEach(b=>b.onclick=()=>{yerLvl=b.dataset.v; document.querySelectorAll('#lvlSeg button').forEach(x=>x.classList.toggle('on',x===b)); yerT.reset();});
    document.getElementById('yerCsv').onclick=()=>csv(yerLvl==='bel'?'belediye_sonuclari.csv':'mahalle_koy_sonuclari.csv',[['Yer',r=>r.name],['Belediye',r=>r.bel],['İlçe',r=>r.dist],['Sandık',r=>r.n],['Kayıtlı',r=>r.reg],['Oy kullanan',r=>r.voted],['Geçersiz',r=>r.inv],...P.map((p,j)=>[p+' mühür',r=>r.mu[j]]),...P.map((p,j)=>[p+' %',r=>r.sh[j].toFixed(2)]),['Birinci',r=>r.lead]],yerT.rows());
    fillBel();
    document.getElementById('kaleParty').innerHTML=P.map(p=>`<button data-p="${p}" class="${p===kaleP?'on':''}">${esc(plab(p))}</button>`).join('');
    document.querySelectorAll('#kaleParty button').forEach(b=>b.onclick=()=>{kaleP=b.dataset.p; document.querySelectorAll('#kaleParty button').forEach(x=>x.classList.toggle('on',x===b)); renderKale();});
    yerT=table({el:document.getElementById('yerTable'),pager:document.getElementById('yerPager'),pageSize:40,rows:yerRows,sort:{k:'reg',dir:-1},
      onRow:r=>placeDetail(yerLvl==='bel'?r.name+' Belediyesi':r.name, yerLvl==='bel'?r.dist+' İlçesi':r.bel+' Belediyesi · '+r.dist,r.list),
      cols:[{k:'name',lab:'Yer'},{k:'bel',lab:'Bağlı olduğu',get:r=>yerLvl==='bel'?r.dist+' İlçesi':r.bel},{k:'n',lab:'Sandık',num:true},{k:'reg',lab:'Kayıtlı',num:true,fmt:fmt},{k:'turn',lab:'Katılım',num:true,fmt:v=>pct(v)},{k:'invr',lab:'Geçersiz',num:true,fmt:v=>pct(v)},{k:'lead',lab:'Birinci',html:r=>leadH(r)},{k:'margin',lab:'Fark (puan)',num:true,fmt:(v,r)=>r.tie?'Eşit':nf1.format(v)},...shareCols]});
  }
  renderKale();
}
function fillBel(){const di=document.getElementById('yerDist').value; const s=[...new Set(B.filter(b=>di===''||b.di===+di).map(b=>b.belL))].sort((a,b)=>a.localeCompare(b,'tr')); document.getElementById('yerBel').innerHTML=opt(s.map(x=>[x,x]),'Tümü');}
function renderKale(){
  const di=document.getElementById('yerDist').value, bel=document.getElementById('yerBel').value, j=P.indexOf(kaleP);
  const g={}; B.forEach(b=>{ if(!b.bel) return; if(di!==''&&b.di!==+di) return; if(bel!==''&&b.belL!==bel) return; (g[b.belL+'|'+b.loc] ||= {name:b.loc,bel:b.belL,list:[]}).list.push(b);});
  const rows=Object.values(g).map(r=>Object.assign(r,agg(r.list))).filter(r=>r.sm>=150);
  const s=rows.slice().sort((a,b)=>b.sh[j]-a.sh[j]); const mx=Math.max(...rows.map(r=>r.sh[j]),1);
  const mk=list=>list.map(r=>({lab:esc(r.name),labPlain:r.name+' — '+r.bel,val:r.sh[j],mark:natSh[j],color:COL[kaleP],txt:pct(r.sh[j]),tip:`<b>${esc(r.name)}</b> · ${esc(r.bel)}<br>${esc(plab(kaleP))}: ${pct(r.sh[j],2)} (${fmt(r.mu[j])} / ${fmt(r.sm)})<br>Ülke: ${pct(natSh[j],2)}`}));
  hbars(document.getElementById('kaleTop'),mk(s.slice(0,15)),{max:mx});
  hbars(document.getElementById('kaleBot'),mk(s.slice(-15).reverse()),{max:mx});
}

function renderPerMv(){
  const S=DISTS.reduce((x,d)=>x+D.seats[d],0), nat=NAT.reg/S;
  const rows=DISTS.map((d,i)=>{const r=byDist[i].reg, m=D.seats[d], per=r/m; return {i,d,reg:r,m,per,per10k:m/r*10000,regSh:r/NAT.reg*100,mSh:m/S*100,dev:(per/nat-1)*100};});
  document.getElementById('perMvHint').innerHTML=`Ülke geneli: ${fmt(NAT.reg)} kayıtlı seçmen ÷ ${S} milletvekili = <b>${fmt(Math.round(nat))}</b> kayıtlı seçmen. Kesikli çizgi bu ortalamayı gösterir. Milletvekili sayıları resmi ilçe cetvellerinden, kayıtlı seçmen sayıları sandık sonuçlarından alındı.`;
  hbars(document.getElementById('perMvBars'),rows.slice().sort((x,y)=>y.per-x.per).map(r=>({lab:esc(DLAB(r.d)),labPlain:DLAB(r.d),val:r.per,color:'var(--accent2)',txt:`${fmt(Math.round(r.per))}`,tip:`<b>${esc(DLAB(r.d))}</b><br>${fmt(r.reg)} kayıtlı seçmen ÷ ${r.m} milletvekili = ${fmt(Math.round(r.per))}<br>Ülke ortalaması: ${fmt(Math.round(nat))}`})),{thr:nat,max:Math.max(...rows.map(r=>r.per))*1.08});
  table({el:document.getElementById('perMvTable'),rows:()=>rows,sort:{k:'per',dir:-1},cols:[
    {k:'d',lab:'İlçe',get:r=>r.i,html:r=>esc(DLAB(r.d))},{k:'reg',lab:'Kayıtlı seçmen',num:true,fmt:fmt},{k:'m',lab:'Milletvekili',num:true},
    {k:'per',lab:'Milletvekili başına kayıtlı seçmen',num:true,fmt:v=>fmt(Math.round(v))},
    {k:'per10k',lab:'10.000 kayıtlı seçmen başına milletvekili',num:true,fmt:v=>nf2.format(v)},
    {k:'regSh',lab:'Kayıtlı seçmen payı',num:true,fmt:v=>pct(v)},{k:'mSh',lab:'Milletvekili payı',num:true,fmt:v=>pct(v)},
    {k:'dev',lab:'Ülke ortalamasından fark',num:true,fmt:v=>(v>0?'+':'')+nf1.format(v)+'%'}]});
}

// ---------- MİLLETVEKİLLERİ ----------
const BIO_SRC='https://www.yeniduzen.com/meslekleri-egitimleri-ve-deneyimleri-202614h.htm';
const BIO=new Map([["SILA USAR İNCİRLİ", "CTP", 1972, "Tıp (Hacettepe), nöroloji uzmanlığı", 3, ""], ["DEVRİM BARÇIN", "CTP", 1982, "İktisat (İstanbul Ü.), hukuk (UKÜ), işletme y. lisans (LAÜ)", 2, ""], ["SAMİ ÖZUSLU", "CTP", 1968, "Basın yayın, y. lisans (Ege Ü.)", 2, "2023 ara seçimi dahil"], ["DOĞUŞ DERYA", "CTP", 1978, "Siyaset bilimi (İstanbul Ü.), sosyoloji y. lisans (Boğaziçi), doktora (Kıbrıs Ü.)", 4, ""], ["EMİNE DİZDARLI", "CTP", 1959, "Hukuk (Londra Guildhall)", 1, ""], ["ÜRÜN SOLYALI", "CTP", 1983, "Hukuk (DAÜ), y. lisans (İngiltere)", 2, ""], ["FİLİZ BESİM", "CTP", 1965, "Diş hekimliği, çene cerrahisi ihtisası (Ankara Ü.)", 2, ""], ["OLGUN AMCAOĞLU", "UBP", 1966, "İşletme (Anadolu AÖF)", 3, "Özgeçmişte yazmayan 2022 seçimi eklendi"], ["FAİZ SUCUOĞLU", "UBP", 1961, "Tıp (Çapa), kadın doğum uzmanlığı", 4, ""], ["HASAN TAÇOY", "UBP", 1963, "Ekonomi ve siyasal bilimler (Wisconsin, ABD)", 8, ""], ["SADIK GARDİYANOĞLU", "UBP", 1977, "Mimarlık (YDÜ)", 2, ""], ["ALİŞAN ŞAN", "UBP", 1978, "Banka finans (DAÜ)", 2, ""], ["AHMET SAVAŞAN", "UBP", 1977, "Mühendislik, y. lisans, doktora (YDÜ), doçent", 2, ""], ["ZEKİ ÇELER", "TDP", 1981, "Siyaset bilimi ve kamu yönetimi (DAÜ)", 3, ""], ["EDA YENEN", "YDP", 1994, "Okul öncesi öğretmenliği (YDÜ), y. lisans, doktora", 1, ""], ["HASAN TOSUNOĞLU", "DP", 1969, "İnşaat yönetimi (GAÜ)", 2, ""], ["ASIM AKANSOY", "CTP", 1967, "İktisat (Anadolu), y. lisans devam ediyor (DAÜ)", 4, ""], ["ERKUT ŞAHALİ", "CTP", 1973, "Halkla ilişkiler (Marmara), lisansüstü (Manchester vd.)", 4, ""], ["TEBERRÜKEN ULUÇAY", "CTP", 1966, "Ekonomi (Gazi Ü.), y. lisans (DAÜ)", 6, ""], ["ŞİFA ÇOLAKOĞLU", "CTP", 1972, "Müzik öğretmenliği (Marmara)", 2, ""], ["AYŞEGÜL BAYBARS", "CTP", 1981, "Hukuk, AB hukuku y. lisans (Marmara)", 3, "Önceki dönemler Halkın Partisi'nden"], ["MİNE KARACA", "CTP", 1979, "Bilgisayar enformatik (DAÜ), kamu yönetimi (Anadolu)", 1, ""], ["OĞUZHAN HASİPOĞLU", "UBP", 1974, "Hukuk (İstanbul Ü.), deniz hukuku y. lisans (Southampton)", 3, ""], ["DURSUN OĞUZ", "UBP", 1966, "İşletme (Anadolu), eğitim yönetimi y. lisans (YDÜ)", 4, ""], ["SUNAT ATUN", "UBP", 1973, "Ekonomi (Leicester), iki y. lisans (Nantes, Plymouth)", 5, ""], ["HÜSEYİN ÇAVUŞ", "UBP", 1979, "Turizm ve otel işletmeciliği (DAÜ)", 2, ""], ["TACAN REYNAR", "TDP", 1982, "Hukuk, kamu hukuku y. lisans (DAÜ)", 1, ""], ["TALİP ATALAY", "YDP", 1968, "İlahiyat, y. lisans, doktora (Selçuk), profesör", 2, "Önceki dönem Lefkoşa'dan"], ["ONGUN TALAT", "CTP", 1983, "Hukuk (DAÜ)", 2, ""], ["MEHMET KALE KİŞİ", "CTP", 1984, "Hukuk (DAÜ), AB hukuku y. lisans (Essex)", 1, ""], ["FAZİLET ÖZDENEFE", "CTP", 1980, "Hukuk (Warwick)", 4, ""], ["FİKRİ TOROS", "CTP", 1962, "İşletme (Salford)", 3, ""], ["JALE REFİK ROGERS", "CTP", 1977, "Biyokimya (Maine), moleküler genetik doktora (Cornell)", 3, "Önceki dönemler Halkın Partisi'nden"], ["TUNÇ ADANIR", "CTP", 1966, "Mimarlık, y. lisans (İTÜ)", 1, ""], ["KUTLU EVREN", "UBP", 1957, "İşletme ve turizm (Hacettepe)", 5, ""], ["ÜNAL ÜSTEL", "UBP", 1955, "Diş hekimliği (İstanbul Ü.)", 9, "1991 ara seçimi dahil; özgeçmişte yazmayan 1998 ve 2003 seçimleri eklendi"], ["HASAN KÜÇÜK", "UBP", 1977, "Matematik öğretmenliği, y. lisans, doktora (DAÜ)", 2, ""], ["ÖZDEMİR BEROVA", "UBP", 1968, "Tıp (Trakya), genel cerrahi uzmanlığı", 4, ""], ["AYŞE ÖZTABAY", "TDP", 1981, "Hukuk (DAÜ)", 1, ""], ["MEHMET TUNÇTÜRK", "YDP", 1990, "Psikolojik danışmanlık ve rehberlik (GAÜ)", 1, ""], ["ASLI MURAT", "CTP", 1985, "Hukuk (İstanbul Ü.), insan hakları hukuku y. lisans (Bilgi)", 1, ""], ["ARMAĞAN CANDAN", "CTP", 1975, "Siyaset bilimi (Boğaziçi), y. lisans (Middlesex)", 4, ""], ["ALİ PİLLİ", "UBP", 1955, "Tıp (Çukurova), iç hastalıkları uzmanlığı", 4, ""], ["FİDE KÜRŞAT", "CTP", 1981, "Radyo-TV-sinema, y. lisans (DAÜ)", 2, ""], ["HAMİT CANER", "CTP", 1964, "Kimya (ODTÜ), y. lisans, doktora (DAÜ), doçent", 1, ""], ["BİRAY HAMZAOĞULLARI", "CTP", 1962, "", 4, ""], ["YASEMİ ÖZTÜRK", "UBP", 1974, "Hukuk (YDÜ), siyaset ve kamu yönetimi y. lisans (LAÜ)", 3, ""], ["NAZIM ÇAVUŞOĞLU", "UBP", 1965, "Türk dili ve edebiyatı (Atatürk Ü.), y. lisans (GAÜ)", 7, ""], ["SALAHİ ŞAHİNER", "CTP", 1980, "Bilgisayar mühendisliği (ODTÜ)", 3, ""], ["AYTAÇ ÇALUDA", "UBP", 1968, "", 2, ""]].map(([n,p,y,e,t,note])=>[p+'|'+n,{y,age:2026-y,edu:e,term:t,note}]));
let mvT=null;
function renderMvler(){
  if(mvT) return;
  const rows=D.elected.map(e=>{const c=C.find(c=>c.p===e.p&&c.n===e.n), b=BIO.get(e.p+'|'+e.n); return {c,n:e.n,p:e.p,di:c.d,age:b.age,edu:b.edu,term:b.term,note:b.note,t:c.t};});
  const ages=rows.map(r=>r.age), minA=Math.min(...ages), maxA=Math.max(...ages);
  const nm=l=>l.map(r=>titleCase(r.n)).join(', ');
  const first=rows.filter(r=>r.term===1);
  document.getElementById('mvKpis').innerHTML=[["Milletvekili",rows.length,""],["Ortalama yaş",nf1.format(ages.reduce((a,b)=>a+b,0)/rows.length),""],["En genç",minA,esc(nm(rows.filter(r=>r.age===minA)))],["En yaşlı",maxA,esc(nm(rows.filter(r=>r.age===maxA)))],["İlk kez seçilen",first.length,"2026'da ilk dönemi"],["En çok dönem",Math.max(...rows.map(r=>r.term)),esc(nm(rows.filter(r=>r.term===Math.max(...rows.map(x=>x.term)))))]]
    .map(x=>`<div class="kpi"><div class="l">${x[0]}</div><div class="v">${x[1]}</div><div class="s">${x[2]}</div></div>`).join('');
  const tmax=Math.max(...rows.map(r=>r.term)), tc=[];
  for(let k=1;k<=tmax;k++){const l=rows.filter(r=>r.term===k); if(l.length) tc.push({lab:k===1?'1. dönem (ilk kez)':k+'. dönem',labPlain:k+'. dönem',val:l.length,color:'var(--accent2)',txt:l.length+' kişi',tip:esc(nm(l))});}
  hbars(document.getElementById('mvTermBars'),tc,{max:Math.max(...tc.map(x=>x.val))*1.1});
  const ag=[[30,39],[40,49],[50,59],[60,69],[70,99]].map(([a,b])=>{const l=rows.filter(r=>r.age>=a&&r.age<=b); return {lab:b===99?'70 ve üstü':a+'–'+b,labPlain:a+'-'+b,val:l.length,color:'var(--accent2)',txt:l.length+' kişi',tip:esc(nm(l))||'—'};});
  hbars(document.getElementById('mvAgeBars'),ag,{max:Math.max(...ag.map(x=>x.val))*1.1});
  document.getElementById('mvD').innerHTML=opt(DISTS.map((d,i)=>[i,DLAB(d)]),'Tümü');
  const fold2=s=>String(s).toLocaleLowerCase('tr-TR');
  const filt=()=>{const q=fold2(document.getElementById('mvQ').value.trim()), d=document.getElementById('mvD').value; return rows.filter(r=>(d===''||r.di===+d)&&(!q||fold2(r.n+' '+r.edu+' '+DISTS[r.di]+' '+r.p).includes(q)));};
  document.getElementById('mvD').onchange=()=>mvT.reset(); document.getElementById('mvQ').oninput=()=>mvT.reset();
  const noted=rows.filter(r=>r.note);
  mvT=table({el:document.getElementById('mvTable'),rows:filt,sort:{k:'t',dir:-1},onRow:r=>candDetail(r.c),cols:[
    {k:'n',lab:'Milletvekili',html:r=>esc(titleCase(r.n))+(r.note?` <sup class="muted" title="${esc(r.note)}">${noted.indexOf(r)+1}</sup>`:'')},{k:'p',lab:'Parti',html:r=>pill(r.p)},{k:'di',lab:'İlçe',html:r=>esc(DLAB(DISTS[r.di]))},
    {k:'age',lab:'Yaş',num:true},{k:'edu',lab:'Eğitim',wrap:true,html:r=>r.edu?esc(r.edu):'<span class="muted">özgeçmişte yok</span>'},
    {k:'term',lab:'Dönem',num:true,fmt:v=>v+'.'},{k:'t',lab:'Tercih oyu',num:true,fmt:fmt}]});
  document.getElementById('mvNotes').innerHTML=noted.map((r,i)=>`<sup>${i+1}</sup> ${esc(titleCase(r.n))}: ${esc(r.note)}.`).join('<br>')+`<br>Kaynak: <a href="${BIO_SRC}" target="_blank" rel="noopener">Yenidüzen, “Meslekleri, eğitimleri ve deneyimleri”, 10 Aralık 2026</a>.`;
}

// ---------- SANDIK ----------
let sbT=null;
function sbRows(){
  const di=document.getElementById('sbDist').value, bel=document.getElementById('sbBel').value, ld=document.getElementById('sbLead').value, q=document.getElementById('sbQ').value.trim().toLocaleLowerCase('tr-TR');
  return B.filter(b=>(di===''||b.di===+di)&&(bel===''||b.belL===bel)&&(ld===''||b.lead===ld)&&(!q||String(b.no)===q||b.loc.toLocaleLowerCase('tr-TR').includes(q)||b.belL.toLocaleLowerCase('tr-TR').includes(q)));
}
function renderSandik(){
  if(sbT) return;
  const ds=document.getElementById('sbDist'), bs=document.getElementById('sbBel');
  ds.innerHTML=opt(DISTS.map((d,i)=>[i,DLAB(d)]),'Tümü');
  const fb=()=>{const di=ds.value; const s=[...new Set(B.filter(b=>di===''||b.di===+di).map(b=>b.belL))].sort((a,b)=>a.localeCompare(b,'tr')); bs.innerHTML=opt(s.map(x=>[x,x]),'Tümü');}; fb();
  document.getElementById('sbLead').innerHTML=opt(P.filter(p=>B.some(b=>b.lead===p)).map(p=>[p,plab(p)]),'Tümü');
  ds.onchange=()=>{fb();sbT.reset();}; bs.onchange=()=>sbT.reset(); document.getElementById('sbLead').onchange=()=>sbT.reset(); document.getElementById('sbQ').oninput=()=>sbT.reset();
  sbT=table({el:document.getElementById('sbTable'),pager:document.getElementById('sbPager'),pageSize:50,rows:sbRows,sort:{k:'di',dir:1},onRow:boxDetail,cols:[
    {k:'di',lab:'İlçe',num:false,get:r=>r.di*1000+r.no,html:r=>esc(DLAB(DISTS[r.di]))},{k:'no',lab:'No',num:true},{k:'belL',lab:'Belediye'},{k:'loc',lab:'Mahalle/Köy',wrap:true},
    {k:'reg',lab:'Kayıtlı',num:true,fmt:fmt},{k:'voted',lab:'Oy kul.',num:true,fmt:fmt},{k:'turn',lab:'Katılım',num:true,fmt:v=>pct(v),style:(r,v)=>v>100?'background:#fde8e8;font-weight:600':''},
    {k:'invr',lab:'Geçersiz',num:true,fmt:v=>pct(v)},{k:'lead',lab:'Birinci',html:r=>leadH(r)},{k:'margin',lab:'Fark',num:true,fmt:(v,r)=>r.tie?'Eşit':nf1.format(v)},...shareCols]});
  document.getElementById('sbCsv').onclick=()=>csv('sandik_sonuclari.csv',[['İlçe',r=>DISTS[r.di]],['Sandık No',r=>r.no],['Belediye',r=>r.belL],['Mahalle/Köy',r=>r.loc],['Kayıtlı',r=>r.reg],['Oy kullanan',r=>r.voted],['Geçerli pusula',r=>r.valid],['Geçersiz pusula',r=>r.inv],...P.map((p,j)=>[p+' mühür',r=>r.mu[j]]),...P.map((p,j)=>[p+' %',r=>r.sh[j].toFixed(2)]),['Birinci',r=>r.lead]],sbT.rows());
}

// ---------- ADAY ----------
let adT=null;
function adBase(){
  const p=document.getElementById('adParty').value, d=document.getElementById('adDist').value, el=document.getElementById('adEl').checked;
  return C.filter(c=>(p===''||c.p===p)&&(d===''||c.d===+d)&&(!el||c.el));
}
function adRows(){
  const q=document.getElementById('adQ').value.trim().toLocaleLowerCase('tr-TR');
  return adBase().filter(c=>!q||c.n.toLocaleLowerCase('tr-TR').includes(q));
}
function renderAday(){
  if(adT) return;
  document.getElementById('adParty').innerHTML=opt([...P,'BAĞ'].map(p=>[p,plab(p)]),'Tümü');
  document.getElementById('adDist').innerHTML=opt(DISTS.map((d,i)=>[i,DLAB(d)]),'Tümü');
  ['adParty','adDist','adEl'].forEach(id=>document.getElementById(id).onchange=()=>adT.reset()); document.getElementById('adQ').oninput=()=>adT.reset();
  adT=table({el:document.getElementById('adTable'),pager:document.getElementById('adPager'),pageSize:0,rows:adRows,rankRows:adBase,tieBreak:(a,b)=>b.t-a.t||a.n.localeCompare(b.n,'tr'),sort:{k:'t',dir:-1},onRow:candDetail,cols:[
    {k:'n',lab:'Aday',html:r=>esc(titleCase(r.n))+(r.el?' <span class="tag-el">Seçildi</span>':'')},{k:'p',lab:'Parti',html:r=>pill(r.p)},{k:'d',lab:'İlçe',num:false,get:r=>r.d,html:r=>esc(DLAB(DISTS[r.d]))},
    {k:'o',lab:'Pusula sırası',num:true,asc:true},{k:'t',lab:'Tercih',num:true,fmt:fmt},{k:'tot',lab:'Mühür + tercih',num:true,fmt:(v,r)=>r.p==='BAĞ'?fmt(r.t):fmt(v)},
    {k:'rank',lab:'Parti içi sıra',num:true,asc:true,get:r=>r.rank||99,fmt:(v,r)=>r.rank?`${v} / ${groups[r.p+'|'+r.d].length}`:'—'},
    {k:'move',lab:'Sıra değişimi',num:true,get:r=>r.move||0,html:(r,v)=>r.p==='BAĞ'?'—':v>0?`<span style="color:#1e6b34">▲ ${v}</span>`:v<0?`<span style="color:#a12a2a">▼ ${-v}</span>`:'<span class="muted">0</span>'},
    {k:'gen',lab:'Genel %',num:true,fmt:v=>pct(v,2)},{k:'ilce',lab:'İlçesinde %',num:true,fmt:v=>pct(v,2)},{k:'home',lab:'İlçesinden gelen pay',num:true,fmt:v=>pct(v)}]});
  document.getElementById('adCsv').onclick=()=>csv('aday_sonuclari.csv',[['Sıra',r=>adT.rankOf(r)??''],['Aday',r=>r.n],['Parti',r=>r.p],['İlçe',r=>DISTS[r.d]],['Pusula sırası',r=>r.o],['Mühür',r=>r.mu],['Tercih',r=>r.t],['Toplam',r=>r.p==='BAĞ'?r.t:r.tot],['Parti içi sıra',r=>r.rank||''],['Seçildi',r=>r.el?'Evet':''],['Genel %',r=>r.gen.toFixed(2)],['İlçesinde %',r=>r.ilce.toFixed(2)],['İlçesinden gelen pay %',r=>r.home.toFixed(2)],...DISTS.map((d,di)=>['Tercih - '+d,r=>ctd[r.i][di]])],adT.rows());
}

// ---------- TERCİH ----------
function renderTercih(){
  const rows=P.map((p,j)=>{const cs=C.filter(c=>c.p===p); const t=cs.reduce((a,c)=>a+c.t,0); const home=cs.reduce((a,c)=>a+ctd[c.i][c.d],0);
    const top=cs.slice().sort((a,b)=>b.t-a.t)[0]; return {p,t,per:t/natMu[j],home:t?home/t*100:0,top};});
  table({el:document.getElementById('tpTable'),rows:()=>rows,sort:{k:'per',dir:-1},cols:[
    {k:'p',lab:'Parti',html:r=>pill(r.p)},{k:'t',lab:'Toplam tercih',num:true,fmt:fmt},{k:'per',lab:'Mühür başına',num:true,fmt:v=>nf2.format(v)},
    {k:'home',lab:'Seçmenin kendi ilçe adayına',num:true,fmt:v=>pct(v)},{k:'top',lab:'En çok tercih alan',get:r=>r.top.t,html:r=>`${esc(titleCase(r.top.n))} <span class="muted">${fmt(r.top.t)}</span>`}]});
  const top=C.filter(c=>c.p!=='BAĞ').sort((a,b)=>b.t-a.t).slice(0,20);
  hbars(document.getElementById('topTercih'),top.map(c=>({lab:`${esc(titleCase(c.n))}`,labPlain:c.n,val:c.t,color:COL[c.p],txt:fmt(c.t),tip:`<b>${esc(titleCase(c.n))}</b><br>${esc(PNAME[c.p])} · ${esc(DLAB(DISTS[c.d]))}<br>${fmt(c.t)} tercih${c.el?' · seçildi':''}`})));
  document.querySelectorAll('#topTercih .lab').forEach((el,i)=>{el.style.cursor='pointer'; el.onclick=()=>candDetail(top[i]);});
  // flows
  const F=DISTS.map(()=>new Array(DISTS.length).fill(0));
  B.forEach(b=>{const row=T[b.k]; for(const c of C){ if(c.p==='BAĞ')continue; const v=row[c.i]; if(v)F[b.di][c.d]+=v; }});
  const el=document.getElementById('flowTable');
  el.innerHTML=`<thead><tr><th>Sandığın ilçesi ↓ / Adayın ilçesi →</th>${DISTS.map(d=>`<th class="n">${esc(DLAB(d))}</th>`).join('')}<th class="n">Toplam tercih</th></tr></thead><tbody>`+
    F.map((r,i)=>{const s=r.reduce((a,x)=>a+x,0); return `<tr><td><b>${esc(DLAB(DISTS[i]))}</b></td>${r.map((v,j)=>{const p=v/s*100; return `<td class="h" style="background:rgba(22,50,92,${(Math.min(p,80)/80*0.6).toFixed(3)});color:${p>45?'#fff':'inherit'};${i===j?'font-weight:700':''}" data-tip="${esc(DLAB(DISTS[i]))} sandıklarında verilen tercihlerin ${pct(p)}'i ${esc(DLAB(DISTS[j]))} adaylarına (${fmt(v)})">${nf1.format(p)}</td>`;}).join('')}<td class="n">${fmt(s)}</td></tr>`;}).join('')+'</tbody>';
  const movers=C.filter(c=>c.p!=='BAĞ');
  const up=movers.slice().sort((a,b)=>b.move-a.move||b.t-a.t).slice(0,12), dn=movers.slice().sort((a,b)=>a.move-b.move||b.t-a.t).slice(0,12);
  const mt=(el,list,sign)=>{el.innerHTML=`<thead><tr><th>Aday</th><th>Parti</th><th>İlçe</th><th class="n">Pusula → Sonuç</th></tr></thead><tbody>${list.map(c=>`<tr class="click"><td>${esc(titleCase(c.n))} ${c.el?'<span class="tag-el">Seçildi</span>':''}</td><td>${pill(c.p)}</td><td>${esc(DLAB(DISTS[c.d]))}</td><td class="n">${c.o} → ${c.rank} <b style="color:${sign>0?'#1e6b34':'#a12a2a'}">${sign>0?'▲':'▼'}${Math.abs(c.move)}</b></td></tr>`).join('')}</tbody>`; el.querySelectorAll('tr.click').forEach((tr,i)=>tr.onclick=()=>candDetail(list[i]));};
  mt(document.getElementById('moversUp'),up,1); mt(document.getElementById('moversDown'),dn,-1);
}

// ---------- DİKKAT ----------
function renderDikkat(){
  const over=B.filter(b=>b.voted>b.reg);
  const noLoc=B.filter(b=>!b.bel);
  const noSeal=NAT.valid-NAT.sm;
  const mini=(title,hint,list,cols)=>`<div class="card"><h3>${title}</h3>${hint?`<div class="hint">${hint}</div>`:''}<div class="tw"><table class="dk"><thead><tr><th>Sandık</th><th>Yer</th>${cols.map(c=>`<th class="n">${c[0]}</th>`).join('')}</tr></thead><tbody>${list.map(b=>`<tr class="click" data-k="${b.k}"><td>${esc(DLAB(DISTS[b.di]))} ${b.no}</td><td class="wr">${esc(b.loc)} <span class="muted small">${esc(b.belL)}</span></td>${cols.map(c=>`<td class="n">${c[1](b)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  const big=B.filter(b=>b.sm>=50);
  const html=
   `<div class="note warn"><b>Kayıtlı seçmenden fazla oy kullanılan ${over.length} sandık var.</b> ${over.map(b=>`${esc(DLAB(DISTS[b.di]))} ${b.no} (${esc(b.loc)}): ${fmt(b.reg)} kayıtlı, ${fmt(b.voted)} oy kullanan — katılım ${pct(b.turn)}`).join('; ')}. Bu sandıklarda başka yerde kayıtlı görevlilerin oy kullanması ya da veri girişi farkı olabilir; resmi tutanakla karşılaştırılması önerilir.</div>`+
   `<div class="note">Geçerli Oy Pusulası Sayısı ile partilerin mühür toplamı arasındaki fark: <b>${fmt(noSeal)}</b> (${fmt(NAT.valid)} − ${fmt(NAT.sm)}). Konum bilgisi bulunamayan sandık: ${noLoc.map(b=>esc(DLAB(DISTS[b.di]))+' '+b.no).join(', ')} (yerel seçim çıktılarında yer almıyor).</div>`+
   `<div class="grid g2 mid">`+
   mini('Geçersiz oy oranı en yüksek 10 sandık','',B.slice().sort((a,b)=>b.invr-a.invr).slice(0,10),[['Oy kul.',b=>fmt(b.voted)],['Geçersiz',b=>fmt(b.inv)],['Oran',b=>pct(b.invr)]])+
   mini('Katılımı en düşük 10 sandık','',B.slice().sort((a,b)=>a.turn-b.turn).slice(0,10),[['Kayıtlı',b=>fmt(b.reg)],['Oy kul.',b=>fmt(b.voted)],['Katılım',b=>pct(b.turn)]])+
   mini('Katılımı en yüksek 10 sandık','',B.slice().sort((a,b)=>b.turn-a.turn).slice(0,10),[['Kayıtlı',b=>fmt(b.reg)],['Oy kul.',b=>fmt(b.voted)],['Katılım',b=>pct(b.turn)]])+
   mini('Tek partinin en baskın olduğu 10 sandık','Mühür toplamı en az 50 olan sandıklar.',big.slice().sort((a,b)=>Math.max(...b.sh)-Math.max(...a.sh)).slice(0,10),[['Birinci',b=>pill(b.lead)],['Oran',b=>pct(Math.max(...b.sh))]])+
   mini('En çekişmeli 10 sandık','İlk iki parti arasındaki fark en az olanlar (mühür toplamı en az 50 olan sandıklar).',big.slice().sort((a,b)=>a.margin-b.margin).slice(0,10),[['Birinci',b=>leadH(b)],['Fark',b=>b.tie?'<b>Eşit</b>':nf1.format(b.margin)+' puan']])+
   mini('Ülke sonucuna en çok benzeyen 10 sandık','Parti oranları ülke geneline en yakın sandıklar.',big.map(b=>({b,d:b.sh.reduce((a,x,j)=>a+Math.abs(x-natSh[j]),0)})).sort((x,y)=>x.d-y.d).slice(0,10).map(x=>Object.assign(x.b,{_d:x.d})),[['Toplam sapma',b=>nf1.format(b._d)+' puan']])+
   `</div>`;
  document.getElementById('dikkatBody').innerHTML=html;
  document.querySelectorAll('#dikkatBody tr.click').forEach(tr=>tr.onclick=()=>boxDetail(B[+tr.dataset.k]));
}

// ---------- YÖNTEM ----------
function renderYontem(){
  document.getElementById('yontemBody').innerHTML=`
  <h3>Kaynak</h3>
  <p>Yüksek Mahkeme Bilgi İşlem Merkezi'nin 7 Aralık 2026 tarihli milletvekilliği çıktıları (19 PDF): 6 ilçenin sandık bazında aday oyları (toplam 14.970 sayfa, 998 sandık × 15 sayfa), 6 ilçe sandıkları toplam aday oyları, 6 ilçe milletvekilliği seçim sonuçları (bölmeler, sandalye ve seçilenler) ve ülke geneli tablo. Sandıkların belediye ve mahalle/köy bilgisi, aynı klasördeki yerel seçim (belediye başkanlığı ve muhtarlık) sandık çıktılarından eşleştirildi.</p>
  <h3>Yapılan doğrulamalar</h3>
  <ul>
    <li>998 sandığın tamamı ayrıştırıldı; her sandıkta 407 aday (8 parti × 50 + 7 bağımsız) bulundu, her satırda mühür + tercih = toplam tuttu ve her partide tüm adayların mühür oyu eşitti.</li>
    <li>Kayıtlı seçmen (${fmt(NAT.reg)}), oy kullanan (${fmt(NAT.voted)}), geçerli ve geçersiz pusula toplamları altı ilçenin resmi özetiyle birebir aynı.</li>
    <li>Sandıklardan toplanan parti mühürleri × 50, ülke geneli resmi parti oylarıyla birebir aynı (ör. CTP ${fmt(D.official.partyVotes.CTP)}, UBP ${fmt(D.official.partyVotes.UBP)}).</li>
    <li>Sandıklardan toplanan aday tercih oyları, ilçe toplam çıktılarındaki 2.442 aday-ilçe değeriyle ve 50 seçilen milletvekilinin resmi tercih oylarıyla birebir aynı.</li>
    <li>Konum eşleştirmesi sandık numarası ile yapıldı ve her eşleşen sandıkta kayıtlı seçmen sayısı iki kaynakta da aynıydı (994/998 sandık eşleşti).</li>
  </ul>
  <h3>Tanımlar</h3>
  <ul>
    <li><b>Parti oranı</b>: partinin mühür sayısı ÷ tüm partilerin mühür toplamı. Ülke geneli için resmi yüzdeyle aynıdır.</li>
    <li><b>Katılım</b>: oy kullanan ÷ kayıtlı seçmen. <b>Geçersiz oranı</b>: geçersiz pusula ÷ oy kullanan.</li>
    <li><b>Tercih</b>: resmi tablolardaki "Tercih" sütunu. Parti içi sıralama mühür eşit olduğundan tercihle belirlenir.</li>
    <li><b>Sıra değişimi</b>: pusula sırası − tercih sonrası parti içi sıra (aynı parti, aynı ilçe listesi).</li>
    <li><b>Fark</b>: birinci ile ikinci parti arasındaki yüzde puanı farkı.</li>
  </ul>
  <p class="muted small">Sonuçlar resmi PDF'lerdeki rakamlardır; buradaki türetilmiş göstergeler (ilçe/mahalle oranları, akışlar, sıralamalar) bu rakamlardan hesaplanmıştır.</p>`;
}

// ================= YEREL SEÇİMLER =================
const YB = Y.bels.map((b,i)=>Object.assign({},b,{i,name:titleCase(b.n)}));
const YX = Y.boxes;
const isInd = p => p.startsWith('BAĞ');
const plabY = p => isInd(p) ? 'Bağımsız' : plab(p);
const pillY = p => isInd(p) ? `<span class="pill" style="background:${COL['BAĞ']}" title="${esc(p)}">Bağımsız</span>` : pill(p);
const share = (v,t) => t ? v/t*100 : 0;
const turnTxt = (voted,reg) => pct(share(voted,reg));
// milletvekilliği sonucunu aynı belediyenin sandıklarından hesapla (karşılaştırma için)
const mvBel = {}; YB.forEach(b=>{ mvBel[b.i]=agg(B.filter(x=>x.bel===b.n)); });
// belediye başkanlığı özetleri
YB.forEach(b=>{
  if(!b.bb) return;
  const c=b.bb.c.map(([n,p,v])=>({n,p,v})); const tot=c.reduce((a,x)=>a+x.v,0);
  const s=c.slice().sort((a,b2)=>b2.v-a.v);
  b.bbx={c,tot,win:s[0],sec:s[1]||null,margin:s[0].v-(s[1]?s[1].v:0),share:share(s[0].v,tot),h:b.bb.h};
});
// belediye meclisi özetleri
YB.forEach(b=>{
  const m=b.bmu; const votes=m.parties.map((p,j)=>m.mu[j]*m.len[j]); const tv=votes.reduce((a,x)=>a+x,0);
  m.votes=votes; m.tv=tv; m.sh=votes.map(v=>share(v,tv));
  const bx=YX.filter(x=>x.bel===b.i); m.voted=bx.reduce((a,x)=>a+x.bmu[0],0); m.valid=bx.reduce((a,x)=>a+x.bmu[1],0); m.inv=bx.reduce((a,x)=>a+x.bmu[2],0); m.reg=bx.reduce((a,x)=>a+x.reg,0); m.nbox=bx.length;
  m.C=m.cands.map(([p,o,n,t,rank,el])=>({p,o,n,t,rank,el:!!el,mu:m.mu[m.parties.indexOf(p)],move:o-rank}));
});
const seatStack = m => `<div class="stack mini">${m.parties.map((p,j)=>m.seats[j]?`<div style="flex:${m.seats[j]};background:${COL[p]}" data-tip="<b>${esc(plab(p))}</b>: ${m.seats[j]} / ${m.S} üye"></div>`:'').join('')}</div>`;
const belOpts = (withBB) => YB.map(b=>[b.i, b.name+' ('+DLAB(DISTS[b.d])+')'+(withBB&&!b.bb?' — veri yok':'')]);

function belDetail(i){
  const b=YB[i], m=b.bmu, mv=mvBel[i];
  const bb=b.bbx;
  openDrawer(`<div class="eyebrow muted small">${esc(DLAB(DISTS[b.d]))} İlçesi</div><h2>${esc(b.name)} Belediyesi</h2>
    ${bb?`<div class="card"><h3>Belediye başkanlığı</h3><div class="hint">Gri işaret: adayın partisinin aynı sandıklarda milletvekilliği seçimindeki oranı.</div><div id="bdBB"></div></div>`:`<div class="note warn">Bu belediyenin başkanlık sonucu elimizdeki dosyalarda yer almıyor.</div>`}
    <div class="card"><h3>Belediye meclisi (${m.S} üye)</h3>${seatStack(m)}<div class="legend">${m.parties.map((p,j)=>m.seats[j]?`<span><span class="sw" style="background:${COL[p]}"></span>${esc(plab(p))} <b>${m.seats[j]}</b></span>`:'').join('')}</div>
      <div class="tw" style="margin-top:12px"><table><thead><tr><th>Parti</th><th>Üye</th><th class="n">Tercih</th></tr></thead><tbody>${m.C.filter(c=>c.el).sort((a,c)=>m.parties.indexOf(a.p)-m.parties.indexOf(c.p)||a.rank-c.rank).map(c=>`<tr><td>${pill(c.p)}</td><td>${esc(titleCase(c.n))}</td><td class="n">${fmt(c.t)}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="ctrl"><button data-go="y-baskan">Başkanlık sandık sonuçları →</button><button data-go="y-meclis">Meclis ayrıntıları →</button></div>`,
  ()=>{
    if(bb) hbars(document.getElementById('bdBB'), bb.c.slice().sort((a,c)=>c.v-a.v).map(x=>{const j=P.indexOf(x.p); return {lab:pillY(x.p)+' '+esc(titleCase(x.n)),labPlain:x.n,val:share(x.v,bb.tot),mark:j>=0?mv.sh[j]:null,color:COL[isInd(x.p)?'BAĞ':x.p],txt:`${pct(share(x.v,bb.tot))} <span class="muted">(${fmt(x.v)})</span>`,tip:`<b>${esc(titleCase(x.n))}</b> (${esc(plabY(x.p))})<br>${fmt(x.v)} oy · ${pct(share(x.v,bb.tot),2)}${j>=0?`<br>${esc(plab(x.p))} milletvekilliğinde (aynı sandıklar): ${pct(mv.sh[j],2)}`:''}`};}),{max:100});
    drBody.querySelectorAll('button[data-go]').forEach(btn=>btn.onclick=()=>{ yBel=i; drawer.classList.remove('on'); location.hash='#'+btn.dataset.go; });
  });
}

// ---------- Yerel özet ----------
let yBel = YB.findIndex(b=>b.n==='LEFKOŞA');
function renderYOzet(){
  const withBB=YB.filter(b=>b.bbx);
  const byP={}; withBB.forEach(b=>{const k=plabY(b.bbx.win.p); byP[k]=(byP[k]||0)+1;});
  const seats={}; let S=0; YB.forEach(b=>{S+=b.bmu.S; b.bmu.parties.forEach((p,j)=>seats[p]=(seats[p]||0)+b.bmu.seats[j]);});
  document.getElementById('yKpis').innerHTML=[
    ['Belediye',fmt(YB.length),withBB.length+' başkanlık sonucu mevcut'],
    ['Belediye başkanlığı',Object.entries(byP).sort((a,c)=>c[1]-a[1]).map(([k,v])=>esc(k)+' '+v).join(' · '),''],
    ['Belediye meclis üyesi',fmt(S),Object.entries(seats).filter(e=>e[1]).sort((a,c)=>c[1]-a[1]).map(([k,v])=>esc(plab(k))+' '+v).join(' · ')],
    ['Muhtarlık seçimi',fmt(Y.mu.length),fmt(Y.mu.reduce((a,u)=>a+u.boxes.length,0))+' sandık'],
    ['İhtiyar heyeti seçimi',fmt(Y.ih.length),'pusula başına 4 aday'],
    ['Sandık',fmt(YX.length),'yerel seçim yapılan']
  ].map(x=>`<div class="kpi"><div class="l">${x[0]}</div><div class="v" style="font-size:${x[1].length>12?'16px':'22px'}">${x[1]}</div><div class="s">${x[2]}</div></div>`).join('');
  hbars(document.getElementById('ySeats'),Object.entries(seats).filter(e=>e[1]).sort((a,c)=>c[1]-a[1]).map(([p,v])=>({lab:pill(p),val:v,color:COL[p],txt:`${fmt(v)} <span class="muted">(${pct(share(v,S))})</span>`,tip:`<b>${esc(plab(p))}</b>: 18 belediyede toplam ${v} meclis üyesi`})));
  hbars(document.getElementById('yMayors'),Object.entries(byP).sort((a,c)=>c[1]-a[1]).map(([k,v])=>{const p=k==='Bağımsız'?'BAĞ':(k==='TAM Parti'?'TAM':k); return {lab:k==='Bağımsız'?pillY('BAĞ'):pill(p),val:v,color:COL[p],txt:fmt(v),tip:`<b>${esc(k)}</b>: ${v} belediye başkanlığı`};}));
  const rows=YB.map(b=>({b,name:b.name,d:b.d,win:b.bbx?b.bbx.win:null,sh:b.bbx?b.bbx.share:-1,mg:b.bbx?b.bbx.margin:-1,turn:b.bbx?share(b.bbx.h[2],b.bbx.h[1]):-1,S:b.bmu.S,mv:mvBel[b.i].lead}));
  table({el:document.getElementById('yBelTable'),rows:()=>rows,sort:{k:'d',dir:1},onRow:r=>belDetail(r.b.i),cols:[
    {k:'name',lab:'Belediye'},{k:'d',lab:'İlçe',get:r=>r.d*100+r.b.i,html:r=>esc(DLAB(DISTS[r.d]))},
    {k:'mayor',lab:'Belediye başkanı',get:r=>r.win?r.win.n:'',html:r=>r.win?esc(titleCase(r.win.n)):'<span class="muted">veri yok</span>'},
    {k:'party',lab:'Parti',get:r=>r.win?plabY(r.win.p):'',html:r=>r.win?pillY(r.win.p):'—'},
    {k:'sh',lab:'Oy oranı',num:true,fmt:v=>v<0?'—':pct(v)},{k:'mg',lab:'Fark (oy)',num:true,fmt:v=>v<0?'—':fmt(v)},
    {k:'turn',lab:'Katılım',num:true,fmt:v=>v<0?'—':pct(v)},
    {k:'S',lab:'Meclis',num:true,html:r=>`<div style="min-width:150px">${seatStack(r.b.bmu)}</div>`},
    {k:'mv',lab:'Milletvekilliğinde birinci',html:r=>pill(r.mv)}]});
  // meclis matrisi
  const allP=['CTP','UBP','TDP','DP','YDP','TAM'];
  document.getElementById('ySeatMatrix').innerHTML=`<thead><tr><th>Belediye</th>${allP.map(p=>`<th class="n">${esc(plab(p))}</th>`).join('')}<th class="n">Toplam</th></tr></thead><tbody>${YB.map(b=>`<tr><td>${esc(b.name)}</td>${allP.map(p=>{const j=b.bmu.parties.indexOf(p); const v=j<0?null:b.bmu.seats[j]; return `<td class="n" style="${v?`background:${COL[p]}${v*2>b.bmu.S?'55':'22'}`:''}">${v==null?'<span class="muted">·</span>':v}</td>`;}).join('')}<td class="n"><b>${b.bmu.S}</b></td></tr>`).join('')}<tr><td><b>Toplam</b></td>${allP.map(p=>`<td class="n"><b>${fmt(seats[p]||0)}</b></td>`).join('')}<td class="n"><b>${fmt(S)}</b></td></tr></tbody>`;
}

// ---------- Belediye başkanlığı ----------
function renderYBaskan(){
  const sel=document.getElementById('ybSel');
  if(!sel.options.length){ sel.innerHTML=opt(belOpts(true)); sel.onchange=()=>{yBel=+sel.value; renderYBaskan();}; }
  sel.value=yBel; const b=YB[yBel], bb=b.bbx, out=document.getElementById('ybBody');
  if(!bb){ out.innerHTML=`<div class="note warn">${esc(b.name)} Belediyesi'nin başkanlık sonucu elimizdeki dosyalarda (ilçe özeti, kazananlar listesi ve sandık dosyası) yer almıyor.</div>`; return; }
  const mv=mvBel[b.i];
  out.innerHTML=`<div class="kpis">${[['Kazanan',esc(titleCase(bb.win.n)),plabY(bb.win.p)+' · '+pct(bb.share)],['Fark',fmt(bb.margin)+' oy',bb.sec?'ikinci: '+esc(titleCase(bb.sec.n)):''],['Sandık',fmt(bb.h[0]),''],['Kayıtlı',fmt(bb.h[1]),''],['Katılım',turnTxt(bb.h[2],bb.h[1]),fmt(bb.h[2])+' oy'],['Geçersiz',pct(share(bb.h[4],bb.h[2])),fmt(bb.h[4])+' pusula']].map(x=>`<div class="kpi"><div class="l">${x[0]}</div><div class="v" style="font-size:${String(x[1]).length>14?'16px':'22px'}">${x[1]}</div><div class="s">${x[2]}</div></div>`).join('')}</div>
    <div class="card"><h3>Adaylar</h3><div class="hint">Gri işaret: adayın partisinin aynı sandıklarda milletvekilliği seçimindeki oranı (bağımsızlarda yok).</div><div id="ybBars"></div></div>
    <div class="card"><h3>Mahalle / köy sonuçları</h3><div class="tw"><table id="ybMah"></table></div></div>
    <div class="card"><h3>Sandık sonuçları</h3><div class="tw"><table id="ybBox"></table></div></div>`;
  hbars(document.getElementById('ybBars'),bb.c.slice().sort((a,c)=>c.v-a.v).map(x=>{const j=P.indexOf(x.p); return {lab:pillY(x.p)+' '+esc(titleCase(x.n)),labPlain:x.n,val:share(x.v,bb.tot),mark:j>=0?mv.sh[j]:null,color:COL[isInd(x.p)?'BAĞ':x.p],txt:`${pct(share(x.v,bb.tot))} <span class="muted">(${fmt(x.v)})</span>`,tip:`<b>${esc(titleCase(x.n))}</b> (${esc(plabY(x.p))})<br>${fmt(x.v)} oy · ${pct(share(x.v,bb.tot),2)}${j>=0?`<br>${esc(plab(x.p))} milletvekilliğinde: ${pct(mv.sh[j],2)}`:''}`};}),{max:100});
  const bx=YX.filter(x=>x.bel===b.i&&x.bb);
  const candCols=bb.c.map((x,j)=>({k:'c'+j,lab:esc(titleCase(x.n).split(' ').slice(-1)[0])+' %',num:true,get:r=>share(r.v[j],r.valid),fmt:v=>nf1.format(v),style:(r,v)=>`background:linear-gradient(90deg, ${COL[isInd(x.p)?'BAĞ':x.p]}2e ${Math.min(100,v)}%, transparent ${Math.min(100,v)}%)`}));
  const winOf=r=>{const s=r.v.map((v,j)=>[v,j]).sort((a,c)=>c[0]-a[0]); return s.length>1&&s[0][0]===s[1][0]?null:bb.c[s[0][1]];};
  const g={}; bx.forEach(x=>{const k=x.mah; const e=(g[k] ||= {mah:titleCase(k),n:0,reg:0,voted:0,inv:0,v:bb.c.map(()=>0)}); e.n++; e.reg+=x.reg; e.voted+=x.bb[0]; e.inv+=x.bb[2]; x.bb[3].forEach((v,j)=>e.v[j]+=v);});
  const mrows=Object.values(g).map(e=>Object.assign(e,{valid:e.v.reduce((a,x)=>a+x,0)}));
  const baseCols=[{k:'reg',lab:'Kayıtlı',num:true,fmt:fmt},{k:'turn',lab:'Katılım',num:true,get:r=>share(r.voted,r.reg),fmt:v=>pct(v)},{k:'w',lab:'Birinci',get:r=>{const w=winOf(r);return w?w.n:'';},html:r=>{const w=winOf(r);return w?pillY(w.p):'<span class="muted">eşit</span>';}}];
  table({el:document.getElementById('ybMah'),rows:()=>mrows,sort:{k:'reg',dir:-1},cols:[{k:'mah',lab:'Mahalle/Köy'},{k:'n',lab:'Sandık',num:true},...baseCols,...candCols]});
  const brows=bx.map(x=>({no:x.no,mah:titleCase(x.mah),reg:x.reg,voted:x.bb[0],inv:x.bb[2],valid:x.bb[1],v:x.bb[3]}));
  table({el:document.getElementById('ybBox'),rows:()=>brows,sort:{k:'no',dir:1},cols:[{k:'no',lab:'No',num:true,asc:true},{k:'mah',lab:'Mahalle/Köy'},...baseCols,{k:'invr',lab:'Geçersiz',num:true,get:r=>share(r.inv,r.voted),fmt:v=>pct(v)},...candCols]});
}

// ---------- Belediye meclisi ----------
let ymParty='';
function renderYMeclis(){
  const sel=document.getElementById('ymSel');
  if(!sel.options.length){ sel.innerHTML=opt(belOpts(false)); sel.onchange=()=>{yBel=+sel.value; ymParty=''; renderYMeclis();}; }
  sel.value=yBel; const b=YB[yBel], m=b.bmu, out=document.getElementById('ymBody');
  out.innerHTML=`<div class="kpis">${[['Meclis üyesi',fmt(m.S),''],['Sandık',fmt(m.nbox),''],['Kayıtlı',fmt(m.reg),''],['Katılım',turnTxt(m.voted,m.reg),fmt(m.voted)+' oy'],['Geçersiz',pct(share(m.inv,m.voted)),fmt(m.inv)+' pusula']].map(x=>`<div class="kpi"><div class="l">${x[0]}</div><div class="v">${x[1]}</div><div class="s">${x[2]}</div></div>`).join('')}</div>
   <div class="grid g2"><div class="card"><h3>Partiler</h3><div class="hint">Oy = mühür × partinin aday sayısı (resmi tablodaki hesap).</div><div class="tw"><table id="ymParties"></table></div></div>
   <div class="card"><h3>Seçilen meclis üyeleri</h3>${seatStack(m)}<div class="tw" style="margin-top:10px"><table id="ymEl"></table></div></div></div>
   <div class="card"><h3>Tüm adaylar</h3><div class="ctrl" id="ymPChips"></div><div class="tw"><table id="ymCands"></table></div></div>
   <div class="card"><h3>Sandıklarda parti oranları</h3><div class="hint">Partinin mühür sayısının sandıktaki mühür toplamına oranı.</div><div class="tw"><table id="ymBox"></table></div></div>`;
  const prow=m.parties.map((p,j)=>({p,len:m.len[j],mu:m.mu[j],v:m.votes[j],sh:m.sh[j],s:m.seats[j]}));
  table({el:document.getElementById('ymParties'),rows:()=>prow,sort:{k:'v',dir:-1},cols:[{k:'p',lab:'Parti',html:r=>pill(r.p)},{k:'len',lab:'Aday',num:true},{k:'mu',lab:'Mühür',num:true,fmt:fmt},{k:'v',lab:'Oy',num:true,fmt:fmt},{k:'sh',lab:'Oran',num:true,fmt:v=>pct(v,2)},{k:'s',lab:'Üye',num:true}]});
  const el=m.C.filter(c=>c.el);
  table({el:document.getElementById('ymEl'),rows:()=>el,sort:{k:'p',dir:1},cols:[{k:'p',lab:'Parti',get:r=>m.parties.indexOf(r.p)*100+r.rank,html:r=>pill(r.p)},{k:'n',lab:'Üye',html:r=>esc(titleCase(r.n))},{k:'t',lab:'Tercih',num:true,fmt:fmt},{k:'o',lab:'Pusula → sıra',num:true,html:r=>`${r.o} → ${r.rank}`}]});
  document.getElementById('ymPChips').innerHTML=`<button data-p="" class="${ymParty===''?'on':''}">Tümü</button>`+m.parties.map(p=>`<button data-p="${p}" class="${ymParty===p?'on':''}">${esc(plab(p))}</button>`).join('');
  const ct=table({el:document.getElementById('ymCands'),rows:()=>m.C.filter(c=>!ymParty||c.p===ymParty),sort:{k:'t',dir:-1},cols:[
    {k:'n',lab:'Aday',html:r=>esc(titleCase(r.n))+(r.el?' <span class="tag-el">Seçildi</span>':'')},{k:'p',lab:'Parti',html:r=>pill(r.p)},
    {k:'o',lab:'Pusula sırası',num:true,asc:true},{k:'t',lab:'Tercih',num:true,fmt:fmt},{k:'tot',lab:'Mühür + tercih',num:true,get:r=>r.mu+r.t,fmt:fmt},
    {k:'rank',lab:'Parti içi sıra',num:true,asc:true},{k:'move',lab:'Sıra değişimi',num:true,html:(r,v)=>v>0?`<span style="color:#1e6b34">▲ ${v}</span>`:v<0?`<span style="color:#a12a2a">▼ ${-v}</span>`:'<span class="muted">0</span>'}]});
  document.querySelectorAll('#ymPChips button').forEach(btn=>btn.onclick=()=>{ymParty=btn.dataset.p; document.querySelectorAll('#ymPChips button').forEach(x=>x.classList.toggle('on',x===btn)); ct.reset();});
  const bx=YX.filter(x=>x.bel===b.i).map(x=>{const sm=x.bmu[3].reduce((a,v)=>a+v,0); return {no:x.no,mah:titleCase(x.mah),reg:x.reg,voted:x.bmu[0],inv:x.bmu[2],mu:x.bmu[3],sm};});
  table({el:document.getElementById('ymBox'),rows:()=>bx,sort:{k:'no',dir:1},cols:[{k:'no',lab:'No',num:true,asc:true},{k:'mah',lab:'Mahalle/Köy'},{k:'reg',lab:'Kayıtlı',num:true,fmt:fmt},{k:'turn',lab:'Katılım',num:true,get:r=>share(r.voted,r.reg),fmt:v=>pct(v)},{k:'invr',lab:'Geçersiz',num:true,get:r=>share(r.inv,r.voted),fmt:v=>pct(v)},
    ...m.parties.map((p,j)=>({k:'p'+j,lab:esc(plab(p))+' %',num:true,get:r=>share(r.mu[j],r.sm),fmt:v=>nf1.format(v),style:(r,v)=>`background:linear-gradient(90deg, ${COL[p]}2e ${Math.min(100,v)}%, transparent ${Math.min(100,v)}%)`}))]});
}

// ---------- Muhtarlık & ihtiyar heyeti ----------
const unitName = u => titleCase(u.mah);
function unitStats(u,top){
  const s=u.c.map(([n,v],j)=>({n,v,j})).sort((a,c)=>c.v-a.v); const tot=u.c.reduce((a,x)=>a+x[1],0);
  const r={u,d:u.d,bel:YB[u.bel].name,mah:unitName(u),nc:u.c.length,turn:share(u.h[2],u.h[1]),reg:u.h[1],nbox:u.h[0],s,tot};
  if(top){ r.k=Math.min(top,s.length); r.gap=s.length>top? s[top-1].v-s[top].v : null; r.tie=r.gap===0; }
  else { r.win=s[0]; r.sec=s[1]||null; r.mg=s[0].v-(s[1]?s[1].v:0); r.sh=share(s[0].v,tot); r.tie=!!(s[1]&&r.mg===0); }
  return r;
}
function unitDetail(r,kind){
  const u=r.u, top=kind==='ih'?4:1;
  openDrawer(`<div class="eyebrow muted small">${esc(DLAB(DISTS[u.d]))} · ${esc(r.bel)} Belediyesi · ${kind==='ih'?'İhtiyar heyeti':'Muhtarlık'}</div><h2>${esc(r.mah)}</h2>
   <div class="kpis">${[['Sandık',fmt(u.h[0])],['Kayıtlı',fmt(u.h[1])],['Katılım',turnTxt(u.h[2],u.h[1])],['Geçersiz',pct(share(u.h[4],u.h[2]))]].map(x=>`<div class="kpi"><div class="l">${x[0]}</div><div class="v">${x[1]}</div></div>`).join('')}</div>
   ${kind==='ih'&&r.tie?`<div class="note warn">4. ve 5. sıradaki adaylar eşit oy aldı.</div>`:''}
   <div class="card"><h3>Adaylar</h3><div class="hint">${kind==='ih'?'Her pusulada 4 aday işaretlenir; oran = adayın oyu ÷ geçerli pusula. En çok oy alan 4 aday işaretli.':'Oran = adayın oyu ÷ geçerli oy.'}</div><div id="udBars"></div></div>
   ${u.boxes.length>1?`<div class="card"><h3>Sandıklar</h3><div class="tw"><table><thead><tr><th>Sandık</th><th class="n">Oy kul.</th>${u.c.map(c=>`<th class="n">${esc(titleCase(c[0]).split(' ').slice(-1)[0])}</th>`).join('')}</tr></thead><tbody>${u.boxes.map(x=>`<tr><td>${esc(DLAB(DISTS[u.d]))} ${x[0]}</td><td class="n">${fmt(x[1])}</td>${x[4].map(v=>`<td class="n">${fmt(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`:''}`,
  ()=>{ const base=kind==='ih'?u.h[3]:r.tot;
    hbars(document.getElementById('udBars'),r.s.map((x,k)=>({lab:esc(titleCase(x.n))+(k<top&&!(kind==='mu'&&r.tie)?` <span class="tag-el">${kind==='ih'?'En çok oy alan 4':'Kazanan'}</span>`:''),labPlain:x.n,val:share(x.v,base),color:k<top?'var(--accent2)':'#aab3c2',txt:`${fmt(x.v)} <span class="muted">(${pct(share(x.v,base))})</span>`,tip:`<b>${esc(titleCase(x.n))}</b>: ${fmt(x.v)} oy`})),{max:100}); });
}
function unitPage(kind){
  const P_=kind==='mu'?'ymu':'yih', data=kind==='mu'?Y.mu:Y.ih;
  const rows=data.map(u=>unitStats(u,kind==='ih'?4:0));
  const ds=document.getElementById(P_+'Dist'), bs=document.getElementById(P_+'Bel'), q=document.getElementById(P_+'Q');
  if(ds.options.length) return;
  ds.innerHTML=opt(DISTS.map((d,i)=>[i,DLAB(d)]),'Tümü');
  const fb=()=>{bs.innerHTML=opt([...new Set(rows.filter(r=>ds.value===''||r.d===+ds.value).map(r=>r.bel))].sort((a,c)=>a.localeCompare(c,'tr')).map(x=>[x,x]),'Tümü');}; fb();
  const flt=()=>{const qq=q.value.trim().toLocaleLowerCase('tr-TR'); return rows.filter(r=>(ds.value===''||r.d===+ds.value)&&(bs.value===''||r.bel===bs.value)&&(!qq||r.mah.toLocaleLowerCase('tr-TR').includes(qq)||r.s.some(x=>x.n.toLocaleLowerCase('tr-TR').includes(qq))));};
  const cols = kind==='mu' ? [
    {k:'d',lab:'İlçe',get:r=>r.d,html:r=>esc(DLAB(DISTS[r.d]))},{k:'bel',lab:'Belediye'},{k:'mah',lab:'Muhtarlık'},{k:'nc',lab:'Aday',num:true},
    {k:'win',lab:'Kazanan',get:r=>r.win.n,html:r=>esc(titleCase(r.win.n))},{k:'wv',lab:'Oy',num:true,get:r=>r.win.v,fmt:fmt},{k:'sh',lab:'Oran',num:true,fmt:v=>pct(v)},
    {k:'sec',lab:'İkinci',get:r=>r.sec?r.sec.n:'',html:r=>r.sec?esc(titleCase(r.sec.n)):'—'},{k:'mg',lab:'Fark (oy)',num:true,fmt:(v,r)=>r.sec?fmt(v):'—'},{k:'turn',lab:'Katılım',num:true,fmt:v=>pct(v)},{k:'nbox',lab:'Sandık',num:true}]
   : [
    {k:'d',lab:'İlçe',get:r=>r.d,html:r=>esc(DLAB(DISTS[r.d]))},{k:'bel',lab:'Belediye'},{k:'mah',lab:'Mahalle/Köy'},{k:'nc',lab:'Aday',num:true},
    {k:'top',lab:'En çok oy alan 4 aday',wrap:true,get:r=>r.s[0].n,html:r=>r.s.slice(0,4).map(x=>esc(titleCase(x.n))).join(', ')},
    {k:'gap',lab:'4.–5. fark',num:true,get:r=>r.gap==null?9e9:r.gap,html:(v,r)=>''},{k:'turn',lab:'Katılım',num:true,fmt:v=>pct(v)},{k:'nbox',lab:'Sandık',num:true}];
  if(kind==='ih') cols[5].html=r=>r.gap==null?'<span class="muted">—</span>':r.gap===0?'<b style="color:#a12a2a">Eşit</b>':fmt(r.gap);
  const t=table({el:document.getElementById(P_+'Table'),pager:document.getElementById(P_+'Pager'),pageSize:50,rows:flt,sort:{k:'d',dir:1},onRow:r=>unitDetail(r,kind),cols});
  ds.onchange=()=>{fb();t.reset();}; bs.onchange=()=>t.reset(); q.oninput=()=>t.reset();
  document.getElementById(P_+'Csv').onclick=()=>csv(kind==='mu'?'muhtarlik_sonuclari.csv':'ihtiyar_heyeti_sonuclari.csv',
    [['İlçe',r=>DISTS[r.d]],['Belediye',r=>r.bel],['Yer',r=>r.mah],['Kayıtlı',r=>r.reg],['Oy kullanan',r=>r.u.h[2]],['Geçersiz',r=>r.u.h[4]],['Adaylar (oy)',r=>r.s.map(x=>x.n+' '+x.v).join(' | ')]],t.rows());
}
function renderYMuhtar(){ unitPage('mu'); }
function renderYIhtiyar(){ unitPage('ih'); }


// ================= YERİNİ BUL =================
const fold = s => String(s).toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû]/g,c=>({'ç':'c','ğ':'g','ı':'i','ö':'o','ş':'s','ü':'u','â':'a','î':'i','û':'u'}[c])).normalize('NFD').replace(/[̀-ͯ]/g,'');
const slug = s => fold(s).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const mvByKey = new Map(B.map(b=>[b.di+'|'+b.no,b]));
const PL = (()=>{
  const g=new Map();
  YX.forEach(x=>{ if(!x.mah) return; const k=x.bel+'|'+x.mah; if(!g.has(k)) g.set(k,{bel:x.bel,mah:x.mah,d:x.d,yx:[]}); g.get(k).yx.push(x); });
  const mu=new Map(Y.mu.map(u=>[u.bel+'|'+u.mah,u])), ih=new Map(Y.ih.map(u=>[u.bel+'|'+u.mah,u]));
  return [...g.values()].map(p=>{ const k=p.bel+'|'+p.mah; p.yx.sort((a,c)=>a.no-c.no);
    return Object.assign(p,{name:titleCase(p.mah),belN:YB[p.bel].name,mv:p.yx.map(x=>mvByKey.get(x.d+'|'+x.no)).filter(Boolean),mu:mu.get(k)||null,ih:ih.get(k)||null,
      slug:slug(YB[p.bel].n)+'/'+slug(p.mah),f:fold(p.mah+' '+YB[p.bel].n+' '+DISTS[p.d])}); })
    .sort((a,c)=>a.name.localeCompare(c.name,'tr'));
})();
const PLs=new Map(PL.map(p=>[p.slug,p]));
const plOfBox=new Map(); PL.forEach(p=>p.mv.forEach(b=>plOfBox.set(b,p)));
const linkOf = p => { let framed=true; try{framed=window.top!==window;}catch(e){} const base=(framed||!/^https?:$/.test(location.protocol))?'https://kktc-secim-2026.github.io/':location.href.split('#')[0]; return base+'#bul/'+p.slug; };
function bulSearch(){
  const q=fold(document.getElementById('bulQ').value.trim()), out=document.getElementById('bulRes');
  if(!q){ out.innerHTML=''; return; }
  let items=[];
  if(/^\d+$/.test(q)){
    B.filter(b=>String(b.no)===q).sort((a,c)=>a.di-c.di).forEach(b=>{const p=plOfBox.get(b); items.push({t:`Sandık ${b.no} · ${DLAB(DISTS[b.di])} İlçesi`,m:p?p.name+', '+p.belN:'konum belirtilmemiş',go:p?()=>{location.hash='#bul/'+p.slug;}:()=>boxDetail(b)});});
  } else {
    const toks=q.split(/\s+/).filter(Boolean);
    const sc=p=>{const n=fold(p.mah); return n.startsWith(q)?0:toks.every(t=>n.includes(t))?1:2;};
    PL.filter(p=>toks.every(t=>p.f.includes(t))).map(p=>[sc(p),p]).sort((a,c)=>a[0]-c[0]||a[1].name.localeCompare(c[1].name,'tr')).map(x=>x[1]).slice(0,12)
      .forEach(p=>items.push({t:p.name,m:p.belN+' · '+DLAB(DISTS[p.d]),go:()=>{location.hash='#bul/'+p.slug;}}));
  }
  out.innerHTML = items.length? items.map((x,i)=>`<button data-i="${i}"><span>${esc(x.t)}</span><span class="m">${esc(x.m)}</span></button>`).join('') : '<div class="muted small">Sonuç bulunamadı. Yazımı kontrol edin ya da aşağıdaki listeden seçin.</div>';
  out.querySelectorAll('button').forEach(b=>b.onclick=()=>{items[+b.dataset.i].go();});
}
function sumArr(rows,n){ const a=new Array(n).fill(0); rows.forEach(r=>r.forEach((v,j)=>a[j]+=v)); return a; }
function renderPlace(p){
  const el=document.getElementById('bulCard');
  const a=agg(p.mv), b=YB[p.bel], bb=b.bbx, m=b.bmu;
  const reg=p.yx.reduce((s,x)=>s+x.reg,0);
  // milletvekilliği tercih
  const mvT=new Array(NC).fill(0); p.mv.forEach(x=>{const row=T[x.k]; for(let i=0;i<NC;i++) if(row[i]) mvT[i]+=row[i];});
  const mvTop=C.map(c=>({c,v:mvT[c.i]})).filter(x=>x.v>0).sort((x,y)=>y.v-x.v).slice(0,5);
  // başkanlık
  const bbx=p.yx.filter(x=>x.bb); const bbV=bb&&bbx.length? sumArr(bbx.map(x=>x.bb[3]),bb.c.length) : null; const bbTot=bbV?bbV.reduce((s,v)=>s+v,0):0;
  // meclis
  const mMu=sumArr(p.yx.map(x=>x.bmu[3]),m.parties.length), mSm=mMu.reduce((s,v)=>s+v,0);
  const mT=sumArr(p.yx.map(x=>x.bmu[4]),m.C.length);
  const mTop=m.C.map((c,k)=>({c,v:mT[k]})).filter(x=>x.v>0).sort((x,y)=>y.v-x.v).slice(0,5);
  const mvd=p.yx.reduce((s,x)=>s+x.bmu[0],0);
  const nos=p.yx.map(x=>x.no);
  const boxTxt = nos.length===1? `Sandık ${nos[0]}` : `Sandıklar ${nos.join(', ')}`;
  const muR=p.mu?unitStats(p.mu,0):null, ihR=p.ih?unitStats(p.ih,4):null;
  const sec=(t,sub,body)=>`<div class="card bulsec"><h3>${t}${sub?` <span class="sm">${sub}</span>`:''}</h3>${body}</div>`;
  el.innerHTML=`<div class="card">
    <div class="bulhead"><div><div class="eyebrow muted small">${esc(DLAB(DISTS[p.d]))} İlçesi · ${esc(p.belN)} Belediyesi</div><h2>${esc(p.name)}</h2><div class="muted small">${esc(DLAB(DISTS[p.d]))} ilçesi ${esc(boxTxt)}</div></div>
      <div class="ctrl" style="margin:0"><button id="bulCopy">Linki kopyala</button></div></div>
    <div class="kpis" style="margin-bottom:0">
      <div class="kpi"><div class="l">Sandık</div><div class="v">${fmt(p.yx.length)}</div></div>
      <div class="kpi"><div class="l">Kayıtlı seçmen</div><div class="v">${fmt(reg)}</div></div>
      <div class="kpi"><div class="l">Oy kullanan</div><div class="v">${fmt(a.voted)}</div><div class="s">milletvekilliği · katılım ${pct(a.turn)}</div></div>
      <div class="kpi"><div class="l">Geçersiz</div><div class="v">${fmt(a.inv)}</div><div class="s">milletvekilliği · ${pct(a.invr)}</div></div>
    </div></div>
    <div class="grid g2">
    ${sec('Milletvekilliği','parti oranları',`<div class="hint">Oran = partinin mühür sayısı ÷ mühür toplamı. Gri işaret: ülke geneli oran.</div><div id="bulMv"></div>
      <h3 style="margin-top:16px">En çok tercih alan adaylar <span class="sm">bu yerde</span></h3><div class="tw"><table><thead><tr><th>Aday</th><th>Parti</th><th class="n">Tercih</th></tr></thead><tbody>${mvTop.map(x=>`<tr><td><a class="cl" data-c="${x.c.i}">${esc(titleCase(x.c.n))}</a> ${x.c.el?'<span class="tag-el">Seçildi</span>':''}</td><td>${pill(x.c.p)}</td><td class="n">${fmt(x.v)}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">Tercih oyu yok</td></tr>'}</tbody></table></div>`)}
    ${sec('Belediye başkanlığı',esc(p.belN),bbV?`<div class="hint">Bu yerdeki oylar. Belediye genelinde kazanan: <b>${esc(titleCase(bb.win.n))}</b> (${esc(plabY(bb.win.p))}, ${pct(bb.share)}).</div><div id="bulBB"></div>`:`<div class="note warn" style="margin:0">${esc(p.belN)} Belediyesi'nin başkanlık sonucu elimizdeki dosyalarda (ilçe özeti, kazananlar listesi ve sandık dosyası) yer almıyor.</div>`)}
    ${sec('Belediye meclisi',esc(p.belN)+' · '+m.S+' üye',`<div class="hint">Bu yerdeki mühür oranları. Belediye genelinde üye dağılımı:</div>${seatStack(m)}<div class="legend">${m.parties.map((q,j)=>m.seats[j]?`<span><span class="sw" style="background:${COL[q]}"></span>${esc(plab(q))} <b>${m.seats[j]}</b></span>`:'').join('')}</div><div id="bulBmu" style="margin-top:12px"></div>
      <h3 style="margin-top:16px">En çok tercih alan meclis adayları <span class="sm">bu yerde</span></h3><div class="tw"><table><thead><tr><th>Aday</th><th>Parti</th><th class="n">Tercih</th></tr></thead><tbody>${mTop.map(x=>`<tr><td>${esc(titleCase(x.c.n))} ${x.c.el?'<span class="tag-el">Seçildi</span>':''}</td><td>${pill(x.c.p)}</td><td class="n">${fmt(x.v)}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">Tercih oyu yok</td></tr>'}</tbody></table></div>`)}
    ${sec('Muhtarlık','',muR?`<div class="hint">${fmt(muR.u.h[2])} oy kullanan · oran = adayın oyu ÷ geçerli oy.${muR.tie?' <b style="color:#a12a2a">İlk iki aday eşit oy aldı.</b>':''}</div><div id="bulMu"></div>`:`<div class="muted">Bu mahalle/köy için muhtarlık sonucu elimizdeki dosyalarda yer almıyor.</div>`)}
    ${sec('İhtiyar heyeti','',ihR?`<div class="hint">Her pusulada 4 aday işaretlenir; oran = adayın oyu ÷ geçerli pusula. Resmi belgelerde kazananlar listesi yok; en çok oy alan 4 aday işaretli.${ihR.tie?' <b style="color:#a12a2a">4. ve 5. sıradaki adaylar eşit oy aldı.</b>':''}</div><div id="bulIh"></div>`:`<div class="muted">Bu mahalle/köy için ihtiyar heyeti sonucu elimizdeki dosyalarda yer almıyor.</div>`)}
    </div>
    <div class="card"><h3>Sandıklar</h3><div class="hint">Bir satıra tıklayınca sandığın milletvekilliği ayrıntısı açılır.</div><div class="tw"><table id="bulBoxes"></table></div></div>
    <div class="ctrl"><button data-go="y-baskan">${esc(p.belN)} başkanlık sonuçları →</button><button data-go="y-meclis">${esc(p.belN)} meclis sonuçları →</button></div>`;
  hbars(document.getElementById('bulMv'),P.map((q,j)=>({lab:pill(q),val:a.sh[j],mark:natSh[j],color:COL[q],txt:`${pct(a.sh[j])} <span class="muted">(${fmt(a.mu[j])})</span>`,tip:`<b>${esc(PNAME[q])}</b><br>${fmt(a.mu[j])} mühür · ${pct(a.sh[j],2)}<br>Ülke geneli: ${pct(natSh[j],2)}`})).sort((x,y)=>y.val-x.val),{max:Math.max(60,...a.sh)});
  if(bbV) hbars(document.getElementById('bulBB'),bb.c.map((x,j)=>({x,v:bbV[j]})).sort((u,w)=>w.v-u.v).map(({x,v})=>({lab:pillY(x.p)+' '+esc(titleCase(x.n)),labPlain:x.n,val:share(v,bbTot),color:COL[isInd(x.p)?'BAĞ':x.p],txt:`${pct(share(v,bbTot))} <span class="muted">(${fmt(v)})</span>`,tip:`<b>${esc(titleCase(x.n))}</b> (${esc(plabY(x.p))})<br>Bu yerde ${fmt(v)} oy · ${pct(share(v,bbTot),2)}<br>Belediye genelinde ${fmt(x.v)} oy · ${pct(share(x.v,bb.tot),2)}`})),{max:100});
  hbars(document.getElementById('bulBmu'),m.parties.map((q,j)=>({lab:pill(q),val:share(mMu[j],mSm),color:COL[q],txt:`${pct(share(mMu[j],mSm))} <span class="muted">(${fmt(mMu[j])})</span>`,tip:`<b>${esc(plab(q))}</b><br>Bu yerde ${fmt(mMu[j])} mühür · ${pct(share(mMu[j],mSm),2)}<br>Belediye genelinde ${pct(m.sh[j],2)} · ${m.seats[j]} üye`})).sort((x,y)=>y.val-x.val),{max:100});
  const ub=(id,r,top,base)=>hbars(document.getElementById(id),r.s.map((x,k)=>({lab:esc(titleCase(x.n))+(k<top&&!(top===1&&r.tie)?` <span class="tag-el">${top===4?'En çok oy alan 4':'Kazanan'}</span>`:''),labPlain:x.n,val:share(x.v,base),color:k<top?'var(--accent2)':'#aab3c2',txt:`${fmt(x.v)} <span class="muted">(${pct(share(x.v,base))})</span>`,tip:`<b>${esc(titleCase(x.n))}</b>: ${fmt(x.v)} oy`})),{max:100});
  if(muR) ub('bulMu',muR,1,muR.tot);
  if(ihR) ub('bulIh',ihR,4,ihR.u.h[3]);
  const brows=p.yx.map(x=>{const mb=mvByKey.get(x.d+'|'+x.no); let bw=null; if(bb&&x.bb){const s=x.bb[3].map((v,j)=>[v,j]).sort((u,w)=>w[0]-u[0]); bw= s.length>1&&s[0][0]===s[1][0]?'eq':bb.c[s[0][1]];} return {no:x.no,reg:x.reg,mb,voted:mb?mb.voted:x.mv[0],turn:mb?mb.turn:share(x.mv[0],x.reg),lead:mb?mb.lead:'',bw};});
  table({el:document.getElementById('bulBoxes'),rows:()=>brows,sort:{k:'no',dir:1},onRow:r=>r.mb&&boxDetail(r.mb),cols:[
    {k:'no',lab:'No',num:true,asc:true},{k:'reg',lab:'Kayıtlı',num:true,fmt:fmt},{k:'voted',lab:'Oy kullanan',num:true,fmt:fmt},{k:'turn',lab:'Katılım',num:true,fmt:v=>pct(v)},
    {k:'lead',lab:'Milletvekilliğinde birinci',html:r=>r.mb?leadH(r.mb):'—'},
    {k:'bw',lab:'Başkanlıkta birinci',get:r=>r.bw&&r.bw!=='eq'?r.bw.n:'',html:r=>!r.bw?'<span class="muted">—</span>':r.bw==='eq'?'<span class="muted">eşit</span>':pillY(r.bw.p)+' '+esc(titleCase(r.bw.n))}]});
  el.querySelectorAll('a.cl[data-c]').forEach(x=>x.onclick=e=>{e.preventDefault(); candDetail(C[+x.dataset.c]);});
  el.querySelectorAll('button[data-go]').forEach(btn=>btn.onclick=()=>{ yBel=p.bel; location.hash='#'+btn.dataset.go; });
  const cb=document.getElementById('bulCopy');
  cb.onclick=()=>{ const u=linkOf(p); const done=t=>{cb.textContent=t; setTimeout(()=>cb.textContent='Linki kopyala',2200);};
    if(navigator.clipboard) navigator.clipboard.writeText(u).then(()=>done('Link kopyalandı')).catch(()=>prompt('Link:',u)); else prompt('Link:',u); };
}
function renderBul(arg){
  const q=document.getElementById('bulQ'), all=document.getElementById('bulAll');
  if(!all.innerHTML){
    q.oninput=bulSearch;
    q.onkeydown=e=>{ if(e.key==='Enter'){ const f=document.querySelector('#bulRes button'); if(f) f.click(); } };
    all.innerHTML=DISTS.map((dn,di)=>YB.filter(b=>b.d===di).map(b=>{const ps=PL.filter(p=>p.bel===b.i); return ps.length?`<details><summary>${esc(b.name)} <span class="muted small">· ${esc(DLAB(dn))} · ${ps.length} yer</span></summary><div class="pl">${ps.map(p=>`<a href="#bul/${p.slug}">${esc(p.name)}</a>`).join('')}</div></details>`:'';}).join('')).join('');
  }
  const p=arg?PLs.get(decodeURIComponent(arg)):null, card=document.getElementById('bulCard');
  if(p){ renderPlace(p); document.getElementById('bulRes').innerHTML=''; q.value=''; document.title=p.name+' ('+p.belN+') seçim sonuçları – KKTC 2026'; }
  else { card.innerHTML = arg? '<div class="note warn">Bu link geçerli bir mahalle/köy göstermiyor. Aşağıdan arayın.</div>' : ''; document.title=DOC_TITLE; }
}
const DOC_TITLE=document.title;

// ---------- router ----------
const R={bul:()=>{},'y-ozet':renderYOzet,'y-one':()=>{},'y-baskan':renderYBaskan,'y-meclis':renderYMeclis,'y-muhtar':renderYMuhtar,'y-ihtiyar':renderYIhtiyar,'one-cikanlar':()=>{},genel:renderGenel,ilce:renderIlce,yer:renderYer,sandik:renderSandik,aday:renderAday,tercih:renderTercih,dikkat:renderDikkat,mvler:renderMvler,yontem:renderYontem}, done={};
function go(){
  const id0=(location.hash||'#genel').slice(1); const isBul=id0==='bul'||id0.startsWith('bul/'); const id=isBul?'bul':id0; const p=R[id]?id:'genel';
  document.querySelectorAll('section.page').forEach(s=>s.classList.toggle('on',s.id==='p-'+p));
  const g=p==='bul'?'bul':p.startsWith('y-')?'yerel':'mv';
  document.querySelectorAll('#tabs a').forEach(a=>{a.classList.toggle('on',a.dataset.p===p); a.style.display=((a.dataset.g||'mv')===g)?'':'none';});
  document.querySelectorAll('#grp button').forEach(b=>b.classList.toggle('on',b.dataset.g===g));
  if(g!=='bul'&&document.title!==DOC_TITLE) document.title=DOC_TITLE;
  document.getElementById('subline').textContent = g==='bul' ? `${PL.length} mahalle/köy · milletvekilliği ve yerel seçim sonuçları tek kartta` : g==='mv' ? '998 sandık · 407 milletvekili adayı · Yüksek Mahkeme Bilgi İşlem Merkezi PDF çıktılarından derlendi' : '18 belediye · 996 sandık · belediye başkanlığı, meclis, muhtarlık ve ihtiyar heyeti · Yüksek Mahkeme Bilgi İşlem Merkezi PDF çıktılarından derlendi';
  if(p==='bul'){ renderBul(id0.slice(4)); done[p]=1; }
  else if(!done[p]||p==='ilce'||p==='y-baskan'||p==='y-meclis'){R[p](); done[p]=1;}
  window.scrollTo(0,0);
}
document.querySelectorAll('#grp button').forEach(b=>b.onclick=()=>{ location.hash = b.dataset.g==='bul' ? '#bul' : b.dataset.g==='yerel' ? '#y-ozet' : '#genel'; });
document.getElementById('p-one-cikanlar').addEventListener('click',e=>{const a=e.target.closest('a.cl'); if(a){e.preventDefault(); candDetail(C[+a.dataset.c]);}});
document.querySelectorAll('#tabs a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault(); history.replaceState(null,'','#'+a.dataset.p); go();}));
addEventListener('hashchange',go);
const doPrint=onlyDrawer=>{ document.body.classList.remove('print-card'); document.body.classList.toggle('print-drawer',!!onlyDrawer); try{ window.print(); }catch(e){} };
document.getElementById('printBtn').onclick=()=>doPrint(false);
document.getElementById('drPrint').onclick=()=>doPrint(true);
addEventListener('afterprint',()=>document.body.classList.remove('print-drawer'));
addEventListener('beforeprint',()=>{ const bc=document.body.classList; if(bc.contains('print-card')&&Date.now()-_pcTs>5000){ bc.remove('print-card'); printArea.innerHTML=''; } if(!bc.contains('print-drawer')&&!bc.contains('print-card')&&drawer.classList.contains('on')) bc.add('print-drawer'); });
// ---------- tek kart yazdırma ----------
const printArea=document.getElementById('printArea'); let _pcTs=0;
function cardContext(card){
  const parts=[];
  if(card.closest('#drawer')){
    const h=drBody.querySelector('h2'), e=drBody.querySelector('.eyebrow');
    if(h) parts.push('<b>'+esc(h.textContent.trim())+'</b>'); if(e) parts.push(esc(e.textContent.trim()));
  } else {
    const sec=card.closest('section.page'); if(!sec) return '';
    const tab=document.querySelector('#tabs a.on'), h=sec.querySelector('h2');
    const grp=document.querySelector('#grp button.on');
    parts.push('<b>'+esc((h?h.textContent:(tab?tab.textContent:'')).trim())+'</b>');
    if(grp&&!h) parts.push(esc(grp.textContent.replace('🔍','').trim()));
    const bh=sec.querySelector('#bulCard .bulhead'); if(bh&&sec.contains(card)) parts.push(esc(bh.querySelector('h2').textContent)+' — '+esc(bh.querySelector('.eyebrow').textContent));
    sec.querySelectorAll('.ctrl select').forEach(sel=>{ if(sel.closest('.card')&&!sel.closest('.card').contains(card)) return; const o=sel.options[sel.selectedIndex]; if(!o||sel.value==='') return; const l=sel.previousElementSibling&&sel.previousElementSibling.tagName==='LABEL'?sel.previousElementSibling.textContent+': ':''; parts.push(esc(l+o.textContent)); });
  }
  return parts.join(' · ');
}
function printCard(card){
  const c=card.cloneNode(true); c.querySelectorAll('.cpr').forEach(b=>b.remove());
  c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  const src=card.querySelectorAll('select'), dst=c.querySelectorAll('select'); src.forEach((x,i)=>{ if(dst[i]) dst[i].value=x.value; });
  printArea.innerHTML=`<div class="pctx">${cardContext(card)}</div>`; printArea.appendChild(c);
  document.body.classList.remove('print-drawer'); document.body.classList.add('print-card'); _pcTs=Date.now();
  try{ window.print(); }catch(e){}
}
addEventListener('afterprint',()=>{ document.body.classList.remove('print-card'); printArea.innerHTML=''; });
function decorateCards(){
  document.querySelectorAll('main .card, #drawer .card').forEach(card=>{
    if(card.querySelector(':scope>.cpr')||card.querySelector('.bulhead')) return;
    const b=document.createElement('button'); b.type='button'; b.className='cpr'; b.textContent='🖨 Yazdır'; b.title='Yalnızca bu bölümü yazdır'; b.setAttribute('aria-label','Yalnızca bu bölümü yazdır');
    b.onclick=e=>{ e.stopPropagation(); printCard(card); };
    card.insertBefore(b,card.firstChild);
  });
}
let _dq=0; new MutationObserver(()=>{ if(_dq) return; _dq=requestAnimationFrame(()=>{ _dq=0; decorateCards(); }); }).observe(document.body,{childList:true,subtree:true});
decorateCards();
go();
}
})();
