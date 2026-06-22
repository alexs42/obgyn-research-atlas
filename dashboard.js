/* OB/GYN Research Atlas — rendering engine. Data: window.DATA (file://-safe global). */
const D = window.DATA;
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const facBySlug = Object.fromEntries(D.faculty.map(f => [f.slug, f]));
const THEME_COLOR = {A:'#9C4221',B:'#1B4332',C:'#7B341E',D:'#2C5282',E:'#975A16',F:'#44337A'};
const THEME_NAME = Object.fromEntries((window.DATA.themes||[]).map(t=>[t.id,t.label]));
const THEME_ABBR = (window.DATA.theme_abbr)||Object.fromEntries((window.DATA.themes||[]).map(t=>[t.id,t.abbr]));
const themeName = c => THEME_ABBR[c]||c;                 // real 2-3 word label, never a bare letter
const themeTip = c => THEME_NAME[c]||'';
const INK='#211C17', INKSOFT='#4A4138', FAINT='#8A7E6E', RULE='#D9D0C0';
const FONT = "'Plus Jakarta Sans',sans-serif";
const tip = $('#tooltip');
function showTip(html,x,y){tip.innerHTML=html;tip.style.opacity=1;tip.style.left=(x+14)+'px';tip.style.top=(y+14)+'px';}
function hideTip(){tip.style.opacity=0;}

/* ---------- navigation ---------- */
let netDrawn=false, fundDrawn=false;
$$('.navlink').forEach(l => l.onclick = () => {
  $$('.navlink').forEach(x=>x.classList.remove('active'));
  l.classList.add('active');
  const v=l.dataset.v;
  $$('.view').forEach(s=>s.classList.remove('active'));
  $('#'+v).classList.add('active');
  $('.rail').classList.remove('open');
  window.scrollTo(0,0);
  if(v==='network'&&!netDrawn){drawNetwork();netDrawn=true;}
  if(v==='funding'&&!fundDrawn){drawFunding();fundDrawn=true;}
});

/* ---------- 01 overview ---------- */
$('#genstamp').textContent = 'Generated '+D.generated;
function renderKPIs(){
  const m=D.meta;
  const items=[
    [m.n_faculty,'Faculty','full census'],
    [(m.department_unique_papers||0).toLocaleString(),'Papers','de-duplicated catalog'],
    [m.n_catalog,'With corpus','publication record'],
    [m.n_nih_pi,'NIH PIs','currently active'],
    [m.n_coauthor_edges,'Co-author ties','verified'],
    [m.n_grants,'Grants','funding web'],
    [m.n_divisions,'Divisions','+ cores'],
    [m.n_themes,'Themes','strategic'],
  ];
  $('#kpis').innerHTML=items.map(([n,l,d])=>`<div class="kpi"><div class="n">${n}</div><div class="l">${l}</div><div class="d">${d}</div></div>`).join('');
}
const TIP={backgroundColor:'#211C17',titleColor:'#FAF7F1',bodyColor:'#FAF7F1',padding:9,cornerRadius:6,displayColors:false,titleFont:{family:FONT,weight:'600'},bodyFont:{family:FONT}};
function renderThemeChart(){
  new Chart($('#themeChart'),{type:'bar',
    data:{labels:D.themes.map(t=>t.abbr),datasets:[{          // real 2-3 word names (no letters)
      data:D.themes.map(t=>t.n_papers),
      backgroundColor:D.themes.map(t=>t.color),borderRadius:5,barThickness:'flex',maxBarThickness:64}]},
    options:{plugins:{legend:{display:false},tooltip:{...TIP,callbacks:{title:c=>D.themes[c[0].dataIndex].short,
      label:c=>{const t=D.themes[c.dataIndex];return [c.raw+' papers · '+t.n_faculty+' faculty'];}}}},
      scales:{x:{grid:{display:false},ticks:{font:{family:FONT,size:13,weight:'600'},color:INKSOFT,autoSkip:false,maxRotation:35,minRotation:35}},
              y:{grid:{color:'#E5DECF'},ticks:{color:FAINT,font:{family:FONT}}}},
      layout:{padding:{bottom:6}},responsive:true,maintainAspectRatio:true,aspectRatio:1.7}});
}
const MODEL_SHORT={'human-clinical':'Clinical','population-data':'Pop. data','human-specimen':'Specimen','cell-line':'Cell line','mouse':'Mouse','NHP':'NHP','in-silico':'In-silico','rat':'Rat','organoid-MPS':'Organoid'};
function renderModelChart(){
  const top=D.model_systems.filter(x=>x.k!=='other').slice(0,8);
  const pal=['#1B4332','#2C5282','#7B341E','#975A16','#44337A','#9C4221','#2D6A4F','#5B3A29'];
  const outLabels={id:'outLabels',afterDraw(chart){
    const meta=chart.getDatasetMeta(0); if(!meta.data.length)return;
    const ctx=chart.ctx,cx=meta.data[0].x,cy=meta.data[0].y;
    const items=meta.data.map((arc,i)=>{const ang=(arc.startAngle+arc.endAngle)/2,r=arc.outerRadius;
      return {ang,r,right:Math.cos(ang)>=0,x0:cx+Math.cos(ang)*r,y0:cy+Math.sin(ang)*r,
        ly:cy+Math.sin(ang)*(r+16),lab:chart.data.labels[i],v:chart.data.datasets[0].data[i]};});
    [items.filter(d=>d.right),items.filter(d=>!d.right)].forEach(side=>{   // declump vertically per side
      side.sort((a,b)=>a.ly-b.ly);
      for(let k=1;k<side.length;k++) if(side[k].ly-side[k-1].ly<15) side[k].ly=side[k-1].ly+15;});
    ctx.save();
    items.forEach(d=>{const p2x=cx+Math.cos(d.ang)*(d.r+14);
      ctx.strokeStyle='#A89C88';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(d.x0,d.y0);ctx.lineTo(p2x,d.ly);ctx.stroke();
      ctx.font='600 12px "Plus Jakarta Sans"';ctx.fillStyle='#211C17';
      ctx.textAlign=d.right?'left':'right';ctx.textBaseline='middle';
      ctx.fillText((MODEL_SHORT[d.lab]||d.lab)+'  '+d.v,p2x+(d.right?4:-4),d.ly);});
    ctx.restore();
  }};
  new Chart($('#modelChart'),{type:'doughnut',plugins:[outLabels],
    data:{labels:top.map(x=>x.k),datasets:[{data:top.map(x=>x.v),backgroundColor:pal,borderColor:'#FBF9F4',borderWidth:2}]},
    options:{layout:{padding:{left:96,right:96,top:22,bottom:22}},
      plugins:{legend:{display:false},tooltip:{...TIP,callbacks:{label:c=>(MODEL_SHORT[c.label]||c.label)+': '+c.raw+' papers'}}},
      cutout:'56%',responsive:true,maintainAspectRatio:true,aspectRatio:1.5}});
}
function renderConnectors(){
  const max=D.connectors[0].degree;
  $('#connectors').innerHTML=D.connectors.slice(0,10).map(c=>{
    const col=(D.divisions.find(d=>d.id===c.division)||{}).color||'#718096';
    return `<div class="tbar" style="margin:.5rem 0"><span style="min-width:11em;font-size:var(--fs-small);font-weight:600">${c.name}</span>
      <div class="track"><div class="fill" style="width:${100*c.degree/max}%;background:${col}"></div></div>
      <span class="v">${c.degree}</span></div>`;
  }).join('');
}
function renderReadme(){
  $('#readme').innerHTML=`
   <p><b>02 Divisions</b> — the org structure and where each division's research mass sits.</p>
   <p><b>03 Themes</b> — six strategic themes and the theme×division matrix.</p>
   <p><b>04 Network</b> — the live collaboration graph; solid = co-authored, dashed = latent.</p>
   <p><b>05 Synergies</b> — the cross-faculty alignment areas, council-vetted.</p>
   <p><b>06 Funding web</b> — who shares grants with whom (the co-I/subaward/foundation ties).</p>
   <p><b>07 Faculty</b> — searchable profiles of every member.</p>
   <p><b>08 Methods</b> — how every fact was verified, and what was excluded.</p>`;
}

function renderSeniority(){
  const max=Math.max(...D.seniority.map(s=>s.n),1);
  const col=['#C99A5B','#B8862F','#7B5A2E','#1B4332'];
  $('#seniority').innerHTML=D.seniority.map((s,i)=>`
    <div class="tbar" style="margin:.55rem 0" title="${s.names.join(', ')||'—'}">
      <span style="min-width:5em;font-size:var(--fs-small);font-weight:600">${s.band}</span>
      <div class="track"><div class="fill" style="width:${100*s.n/max}%;background:${col[i]}"></div></div>
      <span class="v">${s.n}</span></div>`).join('')
    +`<div style="font-size:var(--fs-micro);color:var(--ink-faint);margin-top:.7rem">+ ${D.seniority_unknown} faculty whose UW start is not determinable from public sources</div>`;
}

/* ---------- 02 divisions ---------- */
function renderDivisions(){
  $('#divthemekey').innerHTML='<span class="ti" style="font-weight:600;color:var(--ink-faint);font-size:var(--fs-micro);text-transform:uppercase;letter-spacing:.08em">Theme key</span>'
    +D.themes.map(t=>`<span class="ti"><span class="lt" style="background:${t.color}"></span>${t.label}</span>`).join('');
  const divs=D.divisions.filter(d=>d.n_faculty).sort((a,b)=>b.n_nih_pi-a.n_nih_pi||b.papers-a.papers);
  const maxp=Math.max(...divs.flatMap(d=>d.theme_mix.map(t=>t.n)));
  $('#divgrid').innerHTML=divs.map(d=>`
    <div class="divcard" onclick="openDivision('${d.id}')"><div class="bar" style="background:${d.color}"></div>
      <h3>${d.label}</h3>
      <div class="meta">
        <div class="m"><div class="n">${d.n_faculty}</div><div class="l">faculty${d.n_crossappt?` <span style="color:var(--brass)">+${d.n_crossappt} joint</span>`:''}</div></div>
        <div class="m"><div class="n">${d.n_profiled}</div><div class="l">profiled</div></div>
        <div class="m"><div class="n" style="color:${d.n_nih_pi?'var(--brass)':'var(--ink-faint)'}">${d.n_nih_pi}</div><div class="l">NIH PI</div></div>
        <div class="m"><div class="n">${d.papers}</div><div class="l">papers</div></div>
      </div>
      <div class="themebars">${d.theme_mix.slice(0,6).map(t=>`
        <div class="tbar"><span class="tlab" style="color:${THEME_COLOR[t.t]}" title="${themeTip(t.t)}">${themeName(t.t)}</span>
          <div class="track"><div class="fill" style="width:${100*t.n/maxp}%;background:${THEME_COLOR[t.t]}"></div></div>
          <span class="v">${t.n}</span></div>`).join('')}</div>
      <div class="viewlink">Open division →</div>
    </div>`).join('');
}

/* ---------- 02b division detail ---------- */
const COUNTRY={US:'United States',GB:'United Kingdom',CN:'China',CA:'Canada',AU:'Australia',IT:'Italy',
  ES:'Spain',FR:'France',DE:'Germany',JP:'Japan',NL:'Netherlands',SE:'Sweden',CH:'Switzerland',BR:'Brazil',
  IN:'India',KR:'South Korea',BE:'Belgium',DK:'Denmark',NO:'Norway',FI:'Finland',AT:'Austria',IE:'Ireland',
  IL:'Israel',NZ:'New Zealand',MX:'Mexico',RS:'Serbia',PL:'Poland',PT:'Portugal',GR:'Greece',TR:'Turkey',
  ZA:'South Africa',SG:'Singapore',HK:'Hong Kong',TW:'Taiwan',AR:'Argentina',CL:'Chile',CO:'Colombia',
  TH:'Thailand',RU:'Russia',IR:'Iran',EG:'Egypt',SA:'Saudi Arabia',UG:'Uganda',KE:'Kenya',NG:'Nigeria',
  GH:'Ghana',ET:'Ethiopia',TZ:'Tanzania',ZM:'Zambia',MW:'Malawi',PE:'Peru',VN:'Vietnam',ID:'Indonesia'};
const cname=c=>COUNTRY[c]||c||'—';
function backToDivisions(){$$('.view').forEach(s=>s.classList.remove('active'));$('#divisions').classList.add('active');window.scrollTo(0,0);}
function openDivision(id){
  renderDivisionPage(id);
  $$('.view').forEach(s=>s.classList.remove('active'));
  $('#division-detail').classList.add('active');
  $$('.navlink').forEach(x=>x.classList.toggle('active',x.dataset.v==='divisions'));
  window.scrollTo(0,0);
  requestAnimationFrame(()=>drawDivMap(id,'world'));   // after view is visible (real svg dims)
}
function switchMap(id,mode,el){$$('.maptab').forEach(t=>t.classList.remove('active'));el.classList.add('active');if(window.drawDivMap)drawDivMap(id,mode);}
function renderDivisionPage(id){
  const d=D.division_detail[id]; if(!d)return;
  const fac=d.faculty;
  const maxT=Math.max(1,...d.theme_mix.map(t=>t.n));
  const maxX=Math.max(1,...d.cross_division_ties.map(c=>c.n_copubs));
  const natl=d.external.national||[], intl=d.external.international||[];
  const maxN=Math.max(1,...natl.map(i=>i.n_copubs)), maxI=Math.max(1,...intl.map(i=>i.n_copubs));
  const facHtml=fac.map(f=>`<span class="f" onclick="openFac('${f.slug}')" title="${f.home_label}${f.cross_appt?' · joint appointment':''}"><span class="dot" style="background:${f.color}"></span>${f.name}${f.cross_appt?'<span class="xa">joint</span>':''}<span class="pc">${f.pub_count||0}</span></span>`).join('');
  const themeHtml=d.theme_mix.map(t=>`<div class="ddrow"><span class="lab"><span class="sw" style="background:${t.color}"></span>${t.abbr}</span><div class="track"><div class="fill" style="width:${100*t.n/maxT}%;background:${t.color}"></div></div><span class="v">${t.n}</span></div>`).join('');
  const crossHtml=d.cross_division_ties.length?d.cross_division_ties.map(c=>`<div class="ddrow"><span class="lab"><span class="sw" style="background:${c.color}"></span>${c.short}</span><div class="track"><div class="fill" style="width:${100*c.n_copubs/maxX}%;background:${c.color}"></div></div><span class="v">${c.n_copubs}</span></div>`).join(''):'<div style="font-size:var(--fs-small);color:var(--ink-faint)">No cross-division co-authorship recorded.</div>';
  const internalHtml=d.internal_collab.length?d.internal_collab.slice(0,10).map(c=>`<div class="ddpair"><span>${c.a_name} — ${c.b_name}</span><span class="c">${c.n_copubs}</span></div>`).join(''):'<div style="font-size:var(--fs-small);color:var(--ink-faint)">No within-division co-authorship recorded.</div>';
  const collabList=(arr,max)=>arr.length?arr.slice(0,12).map(i=>`<div class="ci"><span class="flag">${i.country||''}</span><span class="nm" title="${i.name}">${i.name}</span><div class="track"><div class="fill" style="width:${100*i.n_copubs/max}%;background:${d.color}"></div></div><span class="v">${i.n_copubs}</span></div>`).join(''):'<div style="font-size:var(--fs-small);color:var(--ink-faint)">—</div>';
  const papersHtml=d.top_papers.map(p=>`<div class="ddpaper"><div class="t">${p.title||'—'}</div><div class="m"><span class="cit">${(p.cited_by||0).toLocaleString()} cites</span><span>${p.venue||''} · ${p.year||''}</span><span>${(p.authors||[]).join(', ')}</span></div></div>`).join('');
  const newsHtml=d.news.length?d.news.map(n=>`<a class="ddnews" href="${n.url}" target="_blank" rel="noopener"><span class="dt">${n.date||''}</span><span class="nt">${n.title}</span></a>`).join(''):'<div style="font-size:var(--fs-small);color:var(--ink-faint)">No recent news.</div>';
  const nihHtml=d.nih_pis.length?d.nih_pis.map(p=>`<span class="tag" style="border-color:var(--brass);color:var(--brass)">${p.name}${p.mechanisms&&p.mechanisms.length?' · '+p.mechanisms.join(', '):''}</span>`).join(' '):'<span style="font-size:var(--fs-small);color:var(--ink-faint)">No active NIH PI.</span>';
  const fndHtml=d.foundations.length?d.foundations.map(f=>`<span class="tag">${f.name}${f.n>1?' ×'+f.n:''}</span>`).join(' '):'';
  $('#divdetail').innerHTML=`
    <button class="ddback" onclick="backToDivisions()">← All divisions</button>
    <div class="ddhead"><div class="bar" style="background:${d.color}"></div>
      <div class="eyebrow">Division</div><h2>${d.label}</h2>
      ${d.mission?`<p class="mission">${d.mission}</p>`:''}</div>
    <div class="ddkpis">
      <div class="k"><div class="n">${d.n_faculty}</div><div class="l">Faculty</div></div>
      <div class="k"><div class="n">${(d.papers_catalog_sum||0).toLocaleString()}</div><div class="l">Papers</div></div>
      <div class="k"><div class="n">${d.n_nih_pi}</div><div class="l">NIH PIs</div></div>
      <div class="k"><div class="n">${d.internal_collab.length}</div><div class="l">Internal ties</div></div>
      <div class="k"><div class="n">${natl.length+intl.length}</div><div class="l">Ext. institutions</div></div>
      <div class="k"><div class="n">${intl.length}</div><div class="l">Int'l partners</div></div>
    </div>
    <div class="ddgrid">
      <div>
        <div class="ddsec"><h3>Research themes</h3><div class="sub">Where output concentrates</div>${themeHtml}</div>
        <div class="ddsec"><h3>Faculty</h3><div class="sub">${d.n_faculty} members · number = career publications</div><div class="ddfac">${facHtml}</div></div>
        <div class="ddsec"><h3>Internal collaboration</h3><div class="sub">Co-authored papers within the division</div>${internalHtml}</div>
      </div>
      <div>
        <div class="ddsec"><h3>Ties to other divisions</h3><div class="sub">Co-authored papers across the department</div>${crossHtml}</div>
        <div class="ddsec"><h3>Funding</h3><div class="sub">NIH principal investigators</div><div style="margin-bottom:.7rem">${nihHtml}</div>${fndHtml?`<div class="sub" style="margin-top:.7rem">Foundations &amp; centers</div>${fndHtml}`:''}</div>
        <div class="ddsec"><h3>Recent news</h3><div class="sub">UW OB/GYN department feed</div>${newsHtml}</div>
      </div>
    </div>
    <div class="ddsec full"><h3>External collaborators</h3><div class="sub">Institutions outside the department this division co-publishes with</div>
      <div class="ddmapwrap">
        <div><div class="maptabs"><span class="maptab active" data-m="world" onclick="switchMap('${id}','world',this)">World</span><span class="maptab" data-m="us" onclick="switchMap('${id}','us',this)">United States</span></div>
          <svg class="ddmap" id="ddmap"></svg><div class="mapnote">Bubble area = co-authored papers with that institution · intra-UW (other UW–Madison departments): <b>${d.external.intra_uw_copubs}</b> co-pubs.</div></div>
        <div class="ddcollab"><div class="collabcols">
          <div><div class="sub" style="color:var(--ink-faint)">Top U.S. institutions</div>${collabList(natl,maxN)}</div>
          <div><div class="sub" style="color:var(--ink-faint)">International</div>${collabList(intl,maxI)}</div>
        </div></div>
      </div>
    </div>
    <div class="ddsec full"><h3>Notable papers</h3><div class="sub">Most-cited works with a department author in this division</div>${papersHtml}</div>`;
}
function drawDivMap(id,mode){
  const d=D.division_detail[id]; if(!d)return;
  const el=$('#ddmap'); if(!el||!window.topojson)return;
  const svg=d3.select(el); svg.selectAll('*').remove();
  const W=el.clientWidth||720, H=el.clientHeight||420;
  svg.attr('viewBox',`0 0 ${W} ${H}`);
  const g=svg.append('g'), TJ=window.topojson;
  let insts,proj,feats;
  if(mode==='us'){
    feats=TJ.feature(window.USTOPO,window.USTOPO.objects.states);
    proj=d3.geoAlbersUsa().fitSize([W,H],feats);
    insts=(d.external.national||[]).filter(i=>i.lat&&i.lng);
  }else{
    feats=TJ.feature(window.WORLDTOPO,window.WORLDTOPO.objects.countries);
    proj=d3.geoNaturalEarth1().fitSize([W,H],{type:'Sphere'});
    insts=[...(d.external.national||[]),...(d.external.international||[])].filter(i=>i.lat&&i.lng);
  }
  const path=d3.geoPath(proj);
  if(mode==='world')g.append('path').attr('d',path({type:'Sphere'})).attr('fill','#EEF1ED').attr('stroke','#D9D0C0').attr('stroke-width',.5);
  g.append('g').selectAll('path').data(feats.features).enter().append('path').attr('d',path)
    .attr('fill','#E7E0D1').attr('stroke','#CFC6B4').attr('stroke-width',.5);
  const pts=insts.map(i=>({...i,p:proj([+i.lng,+i.lat])})).filter(i=>i.p);
  const maxN=Math.max(1,...pts.map(i=>i.n_copubs));
  const rs=d3.scaleSqrt().domain([1,maxN]).range([2.5,mode==='us'?20:15]);
  g.append('g').selectAll('circle').data(pts.sort((a,b)=>b.n_copubs-a.n_copubs)).enter().append('circle')
    .attr('cx',i=>i.p[0]).attr('cy',i=>i.p[1]).attr('r',i=>rs(i.n_copubs))
    .attr('fill',d.color).attr('fill-opacity',.42).attr('stroke',d.color).attr('stroke-width',1.1)
    .on('mousemove',(e,i)=>showTip(`<b>${i.name}</b><br>${i.n_copubs} co-authored ${i.n_copubs===1?'paper':'papers'} · ${cname(i.country)}${i.state?' · '+i.state:''}`,e.pageX,e.pageY))
    .on('mouseout',hideTip);
  g.append('text').attr('x',12).attr('y',H-12).attr('font-family',FONT).attr('font-size',11).attr('fill',FAINT)
    .text(`${pts.length} mapped institution${pts.length===1?'':'s'}${mode==='us'?' · United States':' · worldwide'} · ${pts.reduce((a,i)=>a+i.n_copubs,0)} co-pubs`);
}
window.drawDivMap=drawDivMap;
/* dept-wide collaboration geography (overview) */
function drawDeptMap(mode){
  const el=$('#deptmap'); if(!el||!window.topojson)return;
  const de=D.dept_external; const svg=d3.select(el); svg.selectAll('*').remove();
  const W=el.clientWidth||720,H=el.clientHeight||420; svg.attr('viewBox',`0 0 ${W} ${H}`);
  const g=svg.append('g'),TJ=window.topojson;
  let insts,proj,feats;
  if(mode==='us'){feats=TJ.feature(window.USTOPO,window.USTOPO.objects.states);proj=d3.geoAlbersUsa().fitSize([W,H],feats);insts=(de.national||[]).filter(i=>i.lat&&i.lng);}
  else{feats=TJ.feature(window.WORLDTOPO,window.WORLDTOPO.objects.countries);proj=d3.geoNaturalEarth1().fitSize([W,H],{type:'Sphere'});insts=[...(de.national||[]),...(de.international||[])].filter(i=>i.lat&&i.lng);}
  const path=d3.geoPath(proj);
  if(mode==='world')g.append('path').attr('d',path({type:'Sphere'})).attr('fill','#EEF1ED').attr('stroke','#D9D0C0').attr('stroke-width',.5);
  g.append('g').selectAll('path').data(feats.features).enter().append('path').attr('d',path).attr('fill','#E7E0D1').attr('stroke','#CFC6B4').attr('stroke-width',.5);
  const pts=insts.map(i=>({...i,p:proj([+i.lng,+i.lat])})).filter(i=>i.p);
  const maxN=Math.max(1,...pts.map(i=>i.n_copubs));
  const rs=d3.scaleSqrt().domain([1,maxN]).range([2,mode==='us'?22:16]);
  g.append('g').selectAll('circle').data(pts.sort((a,b)=>b.n_copubs-a.n_copubs)).enter().append('circle')
    .attr('cx',i=>i.p[0]).attr('cy',i=>i.p[1]).attr('r',i=>rs(i.n_copubs))
    .attr('fill','#1B4332').attr('fill-opacity',.4).attr('stroke','#1B4332').attr('stroke-width',1)
    .on('mousemove',(e,i)=>showTip(`<b>${i.name}</b><br>${i.n_copubs} co-authored papers · ${cname(i.country)}${i.state?' · '+i.state:''}`,e.pageX,e.pageY)).on('mouseout',hideTip);
  g.append('text').attr('x',12).attr('y',H-12).attr('font-family',FONT).attr('font-size',11).attr('fill',FAINT)
    .text(`${pts.length} institutions${mode==='us'?' (US)':' worldwide'} · ${(D.dept_external.by_country||[]).length} countries`);
}
function switchDeptMap(mode,el){$$('#overview .maptab').forEach(t=>t.classList.remove('active'));el.classList.add('active');drawDeptMap(mode);}
function renderDeptGeography(){
  const bc=D.dept_external.by_country||[]; const max=Math.max(1,...bc.map(c=>c[1]));
  $('#deptcountries').innerHTML='<div style="color:var(--ink-faint);text-transform:uppercase;letter-spacing:.07em;font-weight:600;font-size:var(--fs-micro);margin-bottom:.6rem">Top collaborator countries</div>'
    +bc.slice(0,12).map(c=>`<div class="ci"><span class="nm">${cname(c[0])}</span><div class="track"><div class="fill" style="width:${100*c[1]/max}%;background:#1B4332"></div></div><span class="v">${c[1]}</span></div>`).join('');
  drawDeptMap('world');
}

/* ---------- 03 themes ---------- */
function renderThemes(){
  $('#themewrap').innerHTML=D.themes.map(t=>`
    <div class="themecard"><div class="top" style="background:${t.color}">
        <div class="lab">${t.short}</div>
        <div class="stat">${t.n_faculty} faculty · ${t.division_mix.length} divisions</div></div>
      <div class="body">
        <div class="lbl">Where this strength lives</div>
        <div class="divstrength">${t.division_mix.map(d=>`<span class="ds"><span class="dsdot" style="background:${d.color}"></span>${d.label}</span>`).join('')}</div>
        <div class="lbl" style="margin-top:1.1rem">Faculty working in this area <span style="text-transform:none;letter-spacing:0;font-weight:400;color:var(--ink-faint)">(by division — not a ranking)</span></div>
        ${t.contributors.map(f=>`<span class="fac-pill" style="cursor:pointer" onclick="openFac('${f.slug}')" title="${f.division_label}"><span class="dot" style="background:${f.color}"></span>${f.name}</span>`).join('')}
      </div></div>`).join('');
  // matrix
  const divs=D.divisions.filter(d=>d.papers);
  const cell={};let mx=0;
  divs.forEach(d=>{cell[d.id]={};d.theme_mix.forEach(t=>{cell[d.id][t.t]=t.n;mx=Math.max(mx,t.n);});});
  let h='<table class="matrix"><tr><th class="corner"></th>'+D.themes.map(t=>`<th class="thcol"><span class="throt" title="${t.short}" style="color:${t.color}">${t.abbr}</span></th>`).join('')+'</tr>';
  divs.forEach(d=>{h+=`<tr><td class="rowh">${d.label}</td>`+D.themes.map(t=>{
    const v=cell[d.id][t.id]||0;const a=v/mx;
    return `<td><span class="cell" style="background:${a?`rgba(27,67,50,${.08+a*.62})`:'transparent'};color:${a>.55?'#fff':'var(--ink)'}">${v||'·'}</span></td>`;
  }).join('')+'</tr>';});
  $('#matrix').innerHTML=h+'</table>';
}

/* ---------- 04 network ---------- */
function drawNetwork(){
  // Synthesized from a 3-model design debate (Claude + codex 5.5-xhigh + Gemini):
  // co-authorship is the layout truth-layer (affinity edges are NOT layout physics); the graph
  // defaults to verified co-authorship, with latent/affinity as an optional overlay; divisions
  // sit in deterministic lobes; cross-division ties curve; isolates and hubs are called out.
  const svg=d3.select('#netsvg');const W=$('#netsvg').clientWidth,H=$('#netsvg').clientHeight;
  svg.selectAll('*').remove();                 // clear prior render — re-filtering must not stack graphs
  svg.attr('viewBox',`0 0 ${W} ${H}`);
  const g=svg.append('g');
  const anchorG=g.append('g').attr('pointer-events','none');
  const zoomB=d3.zoom().scaleExtent([.3,4]).on('zoom',e=>g.attr('transform',e.transform));
  svg.call(zoomB).on('dblclick.zoom',null);
  // ALL faculty are nodes; the 'all' view shows the publishing network, a division filter reveals
  // that division's WHOLE roster (incl. isolates with no dept co-author) and auto-fits to it.
  const nodes=D.faculty.map(f=>({...f}));
  const idset=new Set(nodes.map(n=>n.slug));
  let allLinks=D.edges.filter(e=>idset.has(e.source)&&idset.has(e.target)).map(e=>({...e}));
  const coLinks=allLinks.filter(e=>e.has_coauth);                 // the layout truth-layer
  // deterministic division lobes (order from the collaboration matrix), wider ring + empty center
  const ord=(D.division_matrix&&D.division_matrix.order)||[...new Set(nodes.map(n=>n.division))];
  const divList=ord.filter(dv=>nodes.some(n=>n.division===dv));
  const DA={},rx=Math.min(W,1150)*0.34,ry=H*0.37;
  divList.forEach((dv,i)=>{const a=2*Math.PI*i/divList.length-Math.PI/2;
    DA[dv]={x:W/2+Math.cos(a)*rx,y:H/2+Math.sin(a)*ry,
      label:(D.div_short&&D.div_short[dv])||D.div_labels[dv]||dv,
      color:(D.divisions.find(d=>d.id===dv)||{}).color||'#718096'};});
  nodes.forEach(n=>{const a=DA[n.division]||{x:W/2,y:H/2};n.x=a.x+(Math.random()-.5)*44;n.y=a.y+(Math.random()-.5)*44;});
  anchorG.selectAll('text').data(divList.map(dv=>DA[dv])).enter().append('text')
    .attr('x',a=>a.x).attr('y',a=>a.y).attr('text-anchor','middle').attr('font-family',FONT)
    .attr('font-size',14).attr('font-weight',700).attr('fill',a=>a.color).attr('opacity',.15).text(a=>a.label);
  const hubN=new Set(nodes.slice().sort((a,b)=>(b.coauthor_degree||0)-(a.coauthor_degree||0)).slice(0,12).map(n=>n.slug));
  nodes.forEach(n=>{n.is_hub=hubN.has(n.slug);n.is_iso=(n.coauthor_degree||0)===0;});
  const sel=$('#netdiv');
  divList.forEach(dv=>{const o=document.createElement('option');o.value=dv;o.textContent=(D.div_labels[dv]||dv);sel.appendChild(o);});
  const linkG=g.append('g').attr('fill','none').attr('stroke-linecap','round');   // parent <g> — re-select children each update (no stale-selection stacking)
  const nodeG=g.append('g');
  function rOf(d){const k=$('#netsize').value;const v=d[k]||0;const max=Math.max(...nodes.map(n=>n[k]||0))||1;return 5+Math.sqrt(v/max)*15;}
  const sim=d3.forceSimulation(nodes)
    .force('link',d3.forceLink([]).id(d=>d.slug).distance(d=>d.cross_division?130:50).strength(d=>.14+d.weight*.4))
    .force('charge',d3.forceManyBody().strength(-95))
    .force('x',d3.forceX(d=>(DA[d.division]||{x:W/2}).x).strength(.18))
    .force('y',d3.forceY(d=>(DA[d.division]||{y:H/2}).y).strength(.18))
    .force('center',d3.forceCenter(W/2,H/2).strength(.02))
    .force('collide',d3.forceCollide(d=>rOf(d)+8).iterations(2));
  let L=linkG.selectAll('path'),N=nodeG.selectAll('g.node');
  function eop(d,aff){return d.is_unexpected?(aff?.32:.12):.22+d.weight*.5;}
  function curve(d){const x1=d.source.x,y1=d.source.y,x2=d.target.x,y2=d.target.y;
    if(!d.cross_division)return `M${x1},${y1}L${x2},${y2}`;
    const mx=(x1+x2)/2,my=(y1+y2)/2,dx=x2-x1,dy=y2-y1,n=Math.hypot(dx,dy)||1;
    return `M${x1},${y1}Q${mx-dy/n*24},${my+dx/n*24} ${x2},${y2}`;}
  // view state shared across renders so hover-restore + labels respect the CURRENT filter
  let curAff=false,curDv='all',focusSlug=null,byNodeRef={};
  const labelOp=d=>((curDv!=='all')||d.is_hub)?.95:0;   // a filtered division labels every node
  function restoreView(){L.attr('stroke-opacity',d=>eop(d,curAff));N.select('.main').attr('opacity',1);N.selectAll('text').attr('opacity',labelOp);}
  function fitView(animate){                              // zoom-to-fit the currently shown nodes
    const sh=(N&&N.data?N.data():[]).filter(n=>isFinite(n.x)&&isFinite(n.y));
    if(!sh.length)return;
    let a=Infinity,b=-Infinity,c=Infinity,e=-Infinity;
    sh.forEach(n=>{const r=rOf(n)+16;a=Math.min(a,n.x-r);b=Math.max(b,n.x+r);c=Math.min(c,n.y-r);e=Math.max(e,n.y+r);});
    const bw=Math.max(b-a,40),bh=Math.max(e-c,40),pad=46;
    const scale=Math.max(.3,Math.min(3,Math.min((W-2*pad)/bw,(H-2*pad)/bh)));
    const t=d3.zoomIdentity.translate(W/2-scale*(a+b)/2,H/2-scale*(c+e)/2).scale(scale);
    (animate?svg.transition().duration(520):svg).call(zoomB.transform,t);
  }
  function update(){
    const thr=+$('#netthr').value,dv=$('#netdiv').value,aff=$('#netunexp').checked;
    const byNode=Object.fromEntries(nodes.map(n=>[n.slug,n]));
    curAff=aff;curDv=dv;byNodeRef=byNode;
    const inDv=s=>{const f=facBySlug[s];return f&&(f.divisions&&f.divisions.length?f.divisions:[f.division]).includes(dv);}; // membership incl. joint appointments (matches division pages)
    let drawn=allLinks.filter(e=>e.weight>=thr&&(aff||e.has_coauth));   // co-authorship dominant by default
    if(dv!=='all')drawn=drawn.filter(e=>inDv(e.source)||inDv(e.target));
    const conn=new Set();drawn.forEach(l=>{conn.add(l.source);conn.add(l.target);});
    // resolve drawn-edge endpoints to node objects (for path geometry); layout uses fresh copies
    // so d3.forceLink never mutates the shared allLinks/coLinks arrays.
    const links=drawn.map(e=>({...e,source:byNode[e.source],target:byNode[e.target]}));
    const lay=coLinks.filter(e=>dv==='all'||inDv(e.source)||inDv(e.target))
                     .map(e=>({source:e.source,target:e.target,weight:e.weight,cross_division:e.cross_division}));
    L=linkG.selectAll('path').data(links,d=>d.source.slug+d.target.slug);
    L.exit().remove();
    L=L.enter().append('path')
      .attr('stroke',d=>d.is_unexpected?'#B8862F':'#1B4332')
      .attr('stroke-dasharray',d=>d.is_unexpected?'2 5':null)
      .attr('stroke-width',d=>d.is_unexpected?1:1+d.weight*4)
      .attr('pointer-events',d=>d.is_unexpected?'none':'stroke')
      .on('mousemove',(e,d)=>showTip(`<b>${facBySlug[d.source.slug||d.source].name}</b> — <b>${facBySlug[d.target.slug||d.target].name}</b><br>tie ${d.weight.toFixed(2)} · ${d.primary_type.replace(/_/g,' ')}${d.n_copubs?` · ${d.n_copubs} co-pub`:''}${d.is_unexpected?'<br><i>latent — no co-publication yet</i>':''}`,e.pageX,e.pageY))
      .on('mouseout',hideTip).merge(L);
    L.attr('stroke-opacity',d=>eop(d,aff));
    N=nodeG.selectAll('g.node').data(nodes.filter(n=>dv==='all'?n.profiled:((n.divisions&&n.divisions.length?n.divisions:[n.division]).includes(dv)||conn.has(n.slug))),d=>d.slug);
    N.exit().remove();
    const ng=N.enter().append('g').attr('class','node').style('cursor','pointer').call(drag(sim));
    ng.append('circle').attr('class','iso').attr('fill','none').attr('stroke-dasharray','2 2').attr('stroke-width',1.4);
    ng.append('circle').attr('class','main').attr('stroke','#FBF9F4').attr('stroke-width',1.5);
    ng.append('text').attr('font-family',FONT).attr('fill',INK).attr('dx',d=>rOf(d)+3).attr('dy',3)
      .attr('stroke','#FBF9F4').attr('stroke-width',3.5).attr('stroke-linejoin','round').attr('paint-order','stroke')
      .attr('font-size',d=>d.is_hub?11:10).attr('font-weight',d=>d.is_hub?'600':'400')
      .attr('opacity',d=>d.is_hub?.95:0).text(d=>d.name.split(' ').slice(-1)[0]);
    ng.on('click',(e,d)=>{e.stopPropagation();focusSlug=(focusSlug===d.slug?null:d.slug);if(focusSlug){showNode(d);highlight(d);}else restoreView();}).on('mouseover',(e,d)=>highlight(d))
      .on('mouseout',()=>{if(focusSlug&&byNodeRef[focusSlug])highlight(byNodeRef[focusSlug]);else restoreView();});
    N=ng.merge(N);
    N.select('.main').attr('r',rOf).attr('fill',d=>d.color);
    N.select('.iso').attr('r',d=>rOf(d)+3).attr('stroke',d=>d.is_iso?'#B8862F':'none');
    N.selectAll('text').attr('opacity',labelOp);     // a filtered division labels every node
    sim.nodes(nodes);sim.force('link').links(lay);
    sim.alpha(.7).restart();
  }
  function highlight(d){
    const nb=new Set([d.slug]);L.each(function(l){if((l.source.slug===d.slug)||(l.target.slug===d.slug)){nb.add(l.source.slug);nb.add(l.target.slug);}});
    L.attr('stroke-opacity',l=>(l.source.slug===d.slug||l.target.slug===d.slug)?.85:.03);
    N.select('.main').attr('opacity',n=>nb.has(n.slug)?1:.16);
    N.selectAll('text').attr('opacity',n=>nb.has(n.slug)?1:0);
  }
  sim.on('tick',()=>{L.attr('d',curve);N.attr('transform',d=>`translate(${d.x},${d.y})`);});
  function drag(sim){return d3.drag()
    .on('start',(e,d)=>{if(!e.active)sim.alphaTarget(.3).restart();d.fx=d.x;d.fy=d.y;})
    .on('drag',(e,d)=>{d.fx=e.x;d.fy=e.y;})
    .on('end',(e,d)=>{if(!e.active)sim.alphaTarget(0);d.fx=null;d.fy=null;});}
  ['netthr','netdiv','netunexp','netsize'].forEach(id=>$('#'+id).addEventListener('input',()=>{
    if(id==='netdiv')focusSlug=null;                 // dropping the filter clears any pinned node
    $('#netthrv').textContent=(+$('#netthr').value).toFixed(2);update();
    if($('#netdiv').value!=='all'){clearTimeout(window.__fitT);window.__fitT=setTimeout(()=>fitView(true),900);}
    else svg.transition().duration(420).call(zoomB.transform,d3.zoomIdentity);}));
  svg.on('click',()=>{if(focusSlug){focusSlug=null;restoreView();}});     // click empty space = unfocus
  svg.on('dblclick',()=>{$('#netdiv').value==='all'?svg.transition().duration(420).call(zoomB.transform,d3.zoomIdentity):fitView(true);});
  update();
  $('#netlegend').innerHTML=D.divisions.filter(d=>d.n_profiled).map(d=>`<div class="li"><span class="sw" style="background:${d.color}"></span>${d.short||d.label}</div>`).join('')
    +`<div class="li" title="A verified co-authored tie; line thickness ∝ tie strength."><span class="sw" style="background:#1B4332;border-radius:0;height:4px;width:2.1rem"></span>co-authored</div>`
    +`<div class="li" title="Strong shared funding / methods / themes but no co-publication yet — a potential collaboration (toggle the checkbox to show)."><span class="sw" style="background:none;border-radius:0;height:0;border-top:3px dashed #B8862F;width:2.1rem"></span>latent tie</div>`
    +`<div class="li" title="A faculty member with no department co-author in the catalog."><span class="sw" style="border:2px dashed #B8862F;background:none"></span>isolate · 0 dept co-authors</div>`
    +`<div class="li" style="flex-basis:100%;color:var(--ink-faint);font-size:var(--fs-micro);margin-top:.35rem">Tie strength = weighted blend of co-authorship, shared funding, themes, methods &amp; models (0–1). Click a node to focus · double-click to refit.</div>`;
}
function showNode(d){
  const top=D.edges.filter(e=>e.source===d.slug||e.target===d.slug).sort((a,b)=>b.weight-a.weight).slice(0,6)
    .map(e=>{const o=e.source===d.slug?e.target:e.source;return {name:facBySlug[o].name,w:e.weight,unx:e.is_unexpected};});
  const appts=(d.divisions_labels&&d.divisions_labels.length>1)?d.divisions_labels.join(' + '):d.division_label;
  $('#nodepanel').innerHTML=`<h3>${d.name}</h3><div class="role">${appts} · ${d.rank||''}</div>
    <div class="kv"><span class="k">Themes</span><span>${d.themes.map(t=>`<span class="tag" title="${themeTip(t.t)}" style="border-color:${THEME_COLOR[t.t]}">${themeName(t.t)} · ${t.n}</span>`).join(' ')}</span></div>
    <div class="kv"><span class="k">NIH grants</span><span>${d.nih_grants?d.nih_grants+' ('+d.nih_mechanisms.join(', ')+')':'—'}</span></div>
    <div class="kv"><span class="k">Papers</span><span>${d.n_papers} (${d.pub_count||'?'} total)</span></div>
    <div class="kv"><span class="k">Connections</span><span>${d.coauthor_degree} dept co-authors</span></div>
    <div class="kv" style="flex-direction:column;gap:.3rem"><span class="k">Top methods</span><span>${d.top_skills.slice(0,5).map(s=>`<span class="tag">${s}</span>`).join(' ')}</span></div>
    <div style="margin-top:1rem;border-top:1px solid var(--rule-soft);padding-top:.8rem"><div class="k" style="font-size:var(--fs-micro);color:var(--ink-faint);text-transform:uppercase;letter-spacing:.08em;margin-bottom:.4rem">Strongest collaborators</div>
      ${top.map(t=>`<div style="display:flex;justify-content:space-between;font-size:var(--fs-small);margin:.25rem 0"><span>${t.name}${t.unx?' <span style="color:var(--brass)">⟂</span>':''}</span><span class="mono" style="color:var(--ink-faint)">${t.w.toFixed(2)}</span></div>`).join('')}</div>
    <div style="margin-top:1rem"><button onclick="openFac('${d.slug}')" style="font-family:inherit;font-size:var(--fs-micro);background:var(--forest);color:#fff;border:0;border-radius:5px;padding:.45rem .8rem;cursor:pointer;font-weight:600">Full profile →</button></div>`;
}

function renderDivMatrix(){
  const M=D.division_matrix; if(!M||!M.order)return;
  const order=M.order;
  const mx=Math.max(1,...order.flatMap(a=>order.filter(b=>b!==a).map(b=>M.matrix[a][b]||0)));
  let h='<table class="matrix"><tr><th></th>'+order.map(d=>`<th title="${M.labels[d]}" style="color:${M.colors[d]}">${M.short[d]}</th>`).join('')+'</tr>';
  order.forEach(a=>{h+=`<tr><td class="rowh" style="color:${M.colors[a]}">${M.short[a]}</td>`+order.map(b=>{
    const v=(M.matrix[a]||{})[b]||0,diag=a===b,al=diag?0:v/mx;
    return `<td><span class="cell" style="background:${diag?'rgba(138,126,110,.13)':al?`rgba(27,67,50,${.08+al*.62})`:'transparent'};color:${al>.55?'#fff':'var(--ink)'};font-weight:${diag?'400':'600'}">${v||'·'}</span></td>`;
  }).join('')+'</tr>';});
  $('#divmatrix').innerHTML=h+'</table>';
}

/* ---------- 05 synergies ---------- */
const NOVEL_COLOR={realized:'#1B4332',emerging:'#975A16',latent:'#9A6A1E'};
function renderSynergies(){
  if(!D.synergies||!D.synergies.length){$('#synwrap').innerHTML=`<div class="panel"><h3>Synthesis in progress</h3><div class="ph-sub">The heterogeneous council (independent proposal + adversarial verification) is finalizing the synergy areas. They will appear here, each grounded in named faculty, shared grants, and co-authored papers.</div></div>`;return;}
  const spineCol=['#1B4332','#7B341E','#2C5282','#975A16','#44337A','#9C4221'];
  $('#synwrap').innerHTML=D.synergies.map((s,i)=>{
    const col=spineCol[i%spineCol.length];
    const members=(s.faculty_ids||[]).map(fid=>facBySlug[fid]).filter(Boolean);
    return `<div class="syncard"><div class="spine" style="background:${col}">
        <div class="sid">S${i+1}</div><div class="novelty">${s.novelty||''}</div></div>
      <div class="content">
        <h3>${s.title}</h3>
        <div class="tline">
          ${(s.themes||[]).map(t=>`<span class="tag" style="border-color:${THEME_COLOR[t]};color:${THEME_COLOR[t]}">${themeName(t)}</span>`).join('')}
          ${(s.divisions_spanned||[]).map(d=>`<span class="tag">${D.div_labels[d]||d}</span>`).join('')}
          ${s.novelty?`<span class="badge-novel" style="background:${NOVEL_COLOR[s.novelty]}22;color:${NOVEL_COLOR[s.novelty]}">${s.novelty.toUpperCase()}</span>`:''}
        </div>
        <p class="narr">${(s.narrative&&s.narrative.text)||s.narrative||''}</p>
        <div class="members"><div class="k" style="font-size:var(--fs-micro);color:var(--ink-faint);text-transform:uppercase;letter-spacing:.08em;margin-bottom:.4rem">Faculty (${members.length})</div>
          ${members.map(m=>`<span class="fac-pill" style="cursor:pointer" onclick="openFac('${m.slug}')"><span class="dot" style="background:${m.color}"></span>${m.name}</span>`).join('')}</div>
        ${(s.supporting_evidence&&s.supporting_evidence.length)?`<div class="ev"><div class="k" style="font-size:var(--fs-micro);color:var(--ink-faint);text-transform:uppercase;letter-spacing:.08em;margin-bottom:.5rem">Evidence</div>
          ${s.supporting_evidence.slice(0,6).map(e=>`<div class="ei"><b>${(e.kind||'').replace(/_/g,' ')}:</b> ${e.detail||''}</div>`).join('')}</div>`:''}
        ${(s.suggested_actions&&s.suggested_actions.length)?`<div class="actions">${s.suggested_actions.map(a=>`<span class="act">→ ${a}</span>`).join('')}</div>`:''}
      </div></div>`;
  }).join('');
}

/* ---------- 06 funding web ---------- */
function drawFunding(){
  const svg=d3.select('#fundsvg');const W=$('#fundsvg').clientWidth,H=$('#fundsvg').clientHeight;
  svg.selectAll('*').remove();
  svg.attr('viewBox',`0 0 ${W} ${H}`);const g=svg.append('g');
  svg.call(d3.zoom().scaleExtent([.3,4]).on('zoom',e=>g.attr('transform',e.transform)));
  const web=D.funding_web.filter(f=>f.n>=2);
  const gnodes=web.map(f=>({id:'G:'+f.grant,label:f.grant,type:'grant',n:f.n,kind:f.kind}));
  const pset=new Set();web.forEach(f=>f.pis.forEach(p=>pset.add(p)));
  const pnodes=[...pset].map(p=>({id:'P:'+p,label:p,type:'pi'}));
  const nodes=[...gnodes,...pnodes];
  const links=[];web.forEach(f=>f.pis.forEach(p=>links.push({source:'G:'+f.grant,target:'P:'+p,grant:f.grant,kind:f.kind,copis:f.pis})));
  const byId=Object.fromEntries(nodes.map(n=>[n.id,n]));
  const sim=d3.forceSimulation(nodes)
    .force('link',d3.forceLink(links).id(d=>d.id).distance(46).strength(.4))
    .force('charge',d3.forceManyBody().strength(-130))
    .force('center',d3.forceCenter(W/2,H/2)).force('collide',d3.forceCollide(16));
  const link=g.append('g').attr('stroke','#C9A24B').attr('stroke-opacity',.4).selectAll('line').data(links).enter().append('line').attr('stroke-width',1.4).attr('pointer-events','stroke')
    .on('mouseover',function(e,d){d3.select(this).attr('stroke','#1B4332').attr('stroke-opacity',.95).attr('stroke-width',2.4);})
    .on('mousemove',(e,d)=>{const pi=((d.target.id||d.target)+'').replace(/^P:/,'');const others=(d.copis||[]).filter(x=>x!==pi);
      showTip(`<b>${d.grant}</b> · ${d.kind}<br>connects <b>${pi}</b>${others.length?` with ${others.join(', ')}`:' (sole listed PI)'}`,e.pageX,e.pageY);})
    .on('mouseout',function(){d3.select(this).attr('stroke','#C9A24B').attr('stroke-opacity',.4).attr('stroke-width',1.4);hideTip();});
  const node=g.append('g').selectAll('g').data(nodes).enter().append('g').style('cursor','pointer').call(d3.drag()
    .on('start',(e,d)=>{if(!e.active)sim.alphaTarget(.3).restart();d.fx=d.x;d.fy=d.y;})
    .on('drag',(e,d)=>{d.fx=e.x;d.fy=e.y;}).on('end',(e,d)=>{if(!e.active)sim.alphaTarget(0);d.fx=null;d.fy=null;}));
  node.append('circle').attr('r',d=>d.type==='grant'?6+d.n*2.2:5)
    .attr('fill',d=>d.type==='grant'?(d.kind==='NIH'?'#1B4332':'#9A6A1E'):'#2C5282')
    .attr('stroke','#FBF9F4').attr('stroke-width',1.4);
  node.append('text').attr('font-family',FONT).attr('font-size',d=>d.type==='grant'?10:9)
    .attr('fill',d=>d.type==='grant'?INK:INKSOFT).attr('dx',d=>(d.type==='grant'?8+d.n:7)).attr('dy',3)
    .attr('font-weight',d=>d.type==='grant'?'600':'400')
    .text(d=>d.type==='grant'?d.label:d.label.split(' ').slice(-1)[0]).attr('opacity',d=>d.type==='grant'?.95:.6);
  node.on('mousemove',(e,d)=>{if(d.type==='grant'){const f=web.find(x=>'G:'+x.grant===d.id);showTip(`<b>${d.label}</b> · ${d.kind}<br>${f.pis.length} shared PIs: ${f.pis.join(', ')}`,e.pageX,e.pageY);}else{const gs=web.filter(x=>x.pis.includes(d.label));showTip(`<b>${d.label}</b><br>${gs.length} shared grant${gs.length===1?'':'s'}: ${gs.map(x=>x.grant).join(', ')}`,e.pageX,e.pageY);}}).on('mouseout',hideTip);
  sim.on('tick',()=>{link.attr('x1',d=>d.source.x).attr('y1',d=>d.source.y).attr('x2',d=>d.target.x).attr('y2',d=>d.target.y);
    node.attr('transform',d=>`translate(${d.x},${d.y})`);});
  $('#fundlist').innerHTML=web.slice(0,18).map(f=>`<div class="fundrow"><span class="g">${f.grant}</span> <span class="mono" style="color:var(--ink-faint);font-size:var(--fs-micro)">×${f.n}</span><div class="pis">${f.pis.join(' · ')}</div></div>`).join('');
}

/* ---------- 07 faculty ---------- */
function renderFaculty(){
  const sel=$('#facdiv');
  D.divisions.filter(d=>d.n_faculty).forEach(d=>{const o=document.createElement('option');o.value=d.id;o.textContent=d.label;sel.appendChild(o);});
  const draw=()=>{
    const q=$('#facsearch').value.toLowerCase(),dv=$('#facdiv').value,so=$('#facsort').value;
    let fac=D.faculty.filter(f=>{
      if(dv!=='all'&&f.division!==dv)return false;
      if(!q)return true;
      return (f.name+' '+f.division_label+' '+(f.top_skills||[]).join(' ')+' '+(f.themes||[]).map(t=>themeName(t.t)).join(' ')).toLowerCase().includes(q);
    });
    fac.sort((a,b)=>so==='nih'?b.nih_grants-a.nih_grants:so==='papers'?b.n_papers-a.n_papers:so==='degree'?b.coauthor_degree-a.coauthor_degree:so==='seniority'?((b.years_at_uw??-1)-(a.years_at_uw??-1)):a.name.localeCompare(b.name));
    $('#faccount').textContent=fac.length+' / '+D.faculty.length;
    $('#facgrid').innerHTML=fac.map(f=>`
      <div class="faccard ${f.profiled?'':'census'}" style="border-left-color:${f.color}" onclick="openFac('${f.slug}')">
        <div class="nm">${f.name}</div><div class="rl">${f.division_label} · ${f.rank||'—'}</div>
        <div class="row">
          ${(f.themes||[]).slice(0,4).map(t=>`<span class="tag" title="${themeTip(t.t)}" style="border-color:${THEME_COLOR[t.t]};color:${THEME_COLOR[t.t]}">${themeName(t.t)}</span>`).join('')}
          ${f.nih_grants?`<span class="nih">${f.nih_grants} NIH</span>`:''}
          ${f.profiled?`<span class="mono" style="font-size:var(--fs-micro);color:var(--ink-faint)">${f.n_papers}p</span>`:`<span class="mono" style="font-size:var(--fs-micro);color:var(--ink-faint)">census</span>`}
          ${f.years_at_uw?`<span class="mono" style="font-size:var(--fs-micro);color:var(--brass)" title="earliest documented UW footprint">~${f.years_at_uw}yr</span>`:''}
          ${f.latent_collaborator?`<span class="tag" style="border-color:var(--brass);color:var(--brass)">incoming</span>`:''}
        </div></div>`).join('');
  };
  ['facsearch','facdiv','facsort'].forEach(id=>$('#'+id).addEventListener('input',draw));
  draw();
}
function openFac(slug){
  const f=facBySlug[slug];if(!f)return;
  const appts=(f.divisions_labels&&f.divisions_labels.length>1)?f.divisions_labels.join(' + '):f.division_label;
  const tenure = f.uw_since
    ? `<div class="mtenure">UW–Madison since <b>~${f.uw_since}</b> · ~${f.years_at_uw} years${f.tenure_verify?' <span class="vflag">[VERIFY]</span>':''}${f.tenure_noncontinuous?' <span class="vflag" title="ORCID appointment postdates first footprint — may be non-continuous">non-continuous</span>':''}<div class="tbasis">${(f.tenure_sources||[]).join(' · ')||'no public signal'} — earliest documented footprint (a floor)</div></div>`
    : `<div class="mtenure" style="color:var(--ink-faint)">UW tenure not determinable from public sources <span class="vflag">[VERIFY]</span></div>`;
  $('#modalbody').innerHTML=`<h2>${f.name}</h2><div class="mrole">${appts} · ${f.rank||''}</div>${tenure}
    ${f.namesake_note?`<div class="contrib" style="border-left-color:var(--tA)"><b>Note:</b> ${f.namesake_note}</div>`:''}
    <div class="row" style="display:flex;gap:.5rem;flex-wrap:wrap">
      ${(f.themes||[]).map(t=>`<span class="tag" title="${themeTip(t.t)}" style="border-color:${THEME_COLOR[t.t]};color:${THEME_COLOR[t.t]}">${themeName(t.t)}</span>`).join('')}
      ${f.nih_grants?`<span class="tag" style="border-color:var(--brass);color:var(--brass)">${f.nih_grants} NIH (${f.nih_mechanisms.join(', ')})</span>`:''}
      ${f.pub_count?`<span class="tag" title="total works, OpenAlex">${f.pub_count} publications</span>`:''}
      ${f.profiled?`<span class="tag" title="the ~10–15 most important papers, read & inventoried in depth">${f.n_papers} read in depth</span>`:'<span class="tag">census-only</span>'}
      <span class="tag">${f.coauthor_degree} dept co-authors</span>
    </div>
    ${f.top_skills&&f.top_skills.length?`<div class="sec"><div class="lbl">Signature methods</div>${f.top_skills.map(s=>`<span class="tag">${s}</span>`).join(' ')}</div>`:''}
    ${f.model_systems&&f.model_systems.length?`<div class="sec"><div class="lbl">Model systems</div>${f.model_systems.map(s=>`<span class="tag" style="border-color:var(--forest);color:var(--forest)">${s}</span>`).join(' ')}</div>`:''}
    ${f.contributions&&f.contributions.filter(c=>c&&!c.includes('[VERIFY]')).length?`<div class="sec"><div class="lbl">Signature contributions</div>${f.contributions.filter(c=>c&&!c.includes('[VERIFY]')).map(c=>`<div class="contrib">${c}</div>`).join('')}</div>`:''}
    ${f.funding&&f.funding.length?`<div class="sec"><div class="lbl">Funding acknowledged (${f.funding.length})</div>${f.funding.map(g=>`<span class="tag mono">${g}</span>`).join(' ')}</div>`:''}
    ${f.lab_members&&f.lab_members.length?`<div class="sec"><div class="lbl">Lab &amp; research staff</div>${f.lab_members.map(m=>`<span class="tag"${m.shared_core?` title="shared core / biostatistics scientist (serves multiple labs)"`:''}>${m.name}${m.title?` · ${m.title}`:''}${m.nih?` · <span style="color:var(--brass)">${m.nih}</span>`:''}${m.shared_core?' <span style="color:var(--brass)">core</span>':''}</span>`).join(' ')}</div>`:''}`;
  $('#modal').classList.add('open');
}
function closeModal(){$('#modal').classList.remove('open');}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});

/* ---------- 08 provenance ---------- */
function renderProvenance(){
  const tiers=[
    ['VERIFIED','#1B4332','Bibliographic facts — PMIDs, DOIs, titles, NIH grant numbers — from programmatic APIs (OpenAlex, NIH RePORTER, NCBI). Deterministic.'],
    ['TRIANGULATED','#2C5282','Census facts — division, rank, hire signals — confirmed from ≥2 independent sources (dept directory + org chart + grant records).'],
    ['INTERPRETIVE','#975A16','Theme assignments, method extraction, synergy claims — read from primary sources, then passed through a heterogeneous AI council (Claude + codex) with adversarial verification.'],
    ['[VERIFY]','#9C4221','Open flags surfaced to the principal, never silently resolved — e.g. namesake corpora that need an ORCID to rebuild.'],
  ];
  let h=`<div class="provgrid">${tiers.map(([v,c,d])=>`<div class="provcard"><span class="vs" style="background:${c}22;color:${c}">${v}</span><p style="margin-top:.7rem;font-size:var(--fs-small);color:var(--ink-soft)">${d}</p></div>`).join('')}</div>`;
  const nr=D.namesake_resolution||{recovered:[],excluded:[],no_corpus_names:[]};
  h+=`<hr class="rule"><h3 style="font-size:var(--fs-h3)">Namesake disambiguation — caught, recovered &amp; documented</h3>
    <p class="ph-sub" style="margin:.5rem 0 1.2rem">Author-name disambiguation is the central accuracy risk: OpenAlex splits and merges identities, and its IDs drift over time. Every faculty identity here was confirmed by <b>work-institution distribution and subfield</b> — never by a stored ID alone (one v1 "recovery" ID had itself drifted to a Boston renal-immunology researcher and was caught by a zero-DOI-overlap test). In v2, <b>${nr.recovered.length} wrong-person or merged corpora were recovered</b> (re-resolved via ORCID + UW work-distribution and folded into the catalog); <b>${nr.excluded.length} remain excluded</b> as a different person with no separable UW corpus; a further ${nr.no_corpus_names.length} census-only faculty are clinicians or affiliates with no UW publication record. Independently-verified NIH funding is retained throughout.</p>`;
  h+=`<div style="font-size:var(--fs-micro);text-transform:uppercase;letter-spacing:.08em;color:var(--forest);font-weight:700;margin:.4rem 0 .6rem">Recovered &amp; added to the catalog (${nr.recovered.length})</div>`;
  h+=nr.recovered.map(x=>`<div class="excl-row" style="border-left-color:var(--forest-bright)"><span class="nm">${x.name}</span> <span class="tag" style="border-color:var(--forest);color:var(--forest)">RECOVERED${x.verify?' · [VERIFY]':''}</span><div class="rs">${x.note}</div></div>`).join('');
  h+=`<div style="font-size:var(--fs-micro);text-transform:uppercase;letter-spacing:.08em;color:var(--tA);font-weight:700;margin:1.3rem 0 .6rem">Excluded — different person, no separable UW corpus (${nr.excluded.length})</div>`;
  h+=nr.excluded.map(x=>`<div class="excl-row"><span class="nm">${x.name}</span> <span class="tag" style="border-color:var(--tA);color:var(--tA)">census-only</span><div class="rs">${x.note}</div></div>`).join('');
  h+=`<hr class="rule"><h3 style="font-size:var(--fs-h3)">Division membership &amp; joint appointments</h3>
    <p class="ph-sub" style="margin:.5rem 0 1.2rem">The dept directory lists one <em>primary</em> research division per person. Confirmed <b>joint appointments</b> are credited to every division they belong to, so a cross-appointed PI strengthens both — and per-division faculty/NIH-PI counts intentionally sum to more than the ${D.meta.n_faculty} unique faculty. Joint appointments are added only when confirmed (never inferred); additional ones can be supplied for v2.</p>`;
  h+=`<hr class="rule"><h3 style="font-size:var(--fs-h3)">Tenure / years at UW</h3>
    <p class="ph-sub" style="margin:.5rem 0 1.2rem">Exact hire dates are not public. Years at UW are estimated from the <b>earliest documented footprint</b> — ORCID appointment start, first NIH grant, or first UW-Madison publication, whichever is earliest — which is a <b>floor</b> (actual hire may be earlier; a trainee-era publication can also predate a faculty appointment). Estimates are corroborated by ≥2 signals where possible and flagged <span class="vflag">[VERIFY]</span> where only one weak signal exists (${D.n_tenure_verify} of ${D.meta.n_faculty}). A start year is never asserted as an exact date.</p>`;
  h+=`<hr class="rule"><h3 style="font-size:var(--fs-h3)">How the collaboration network is measured</h3>
    <p class="ph-sub" style="margin:.5rem 0 1.2rem"><b>Tie strength</b> is a weighted blend of five independently-evidenced signals between two faculty, each normalized 0–1: co-authorship (weight 0.25), shared funding (0.20), shared research themes (0.20), shared or complementary methods (0.15), and shared model systems (0.10). A <b>co-authorship</b> tie (solid green) is verified from exact OpenAlex author-id matches — ${D.meta.n_coauthor_edges} of them. An <b>affinity</b> tie is any of the non-publication signals; a <b>latent</b> tie (dashed amber) is the subset where two faculty share strong funding, methods, or themes yet have <em>not</em> co-published — flagged when that affinity is high and crosses a division boundary, the unrealized collaborations worth pursuing. Lab scientists, postdocs and core staff appear under their PI's profile rather than as separate nodes, so every tie shown is faculty-to-faculty.</p>`;
  h+=`<hr class="rule"><h3 style="font-size:var(--fs-h3)">Coverage</h3><p class="ph-sub" style="margin-top:.5rem">${D.meta.n_faculty} faculty in census · ${D.meta.n_catalog} with a publication corpus · ${D.meta.n_census_only} census-only (low-output clinical faculty + excluded namesakes) · <b>${(D.meta.department_unique_papers||0).toLocaleString()} unique department papers</b> catalogued and de-duplicated (${(D.meta.sum_individual_papers||0).toLocaleString()} counting each co-authored paper for every author) · ${D.meta.n_papers_deepread} read in depth · ${D.meta.n_grants} distinct grants · ${D.meta.n_coauthor_edges} verified co-authorship ties.</p>`;
  $('#provbody').innerHTML=h;
}

/* ---------- boot ---------- */
renderKPIs();renderThemeChart();renderModelChart();renderReadme();renderSeniority();
renderDivisions();renderThemes();renderSynergies();renderFaculty();renderProvenance();renderDeptGeography();renderDivMatrix();
