// ── UI UPDATES ─────────────────────────────────────────────
function updateStats(){
  document.getElementById('s-total').textContent=S.total;
  document.getElementById('s-fraud').textContent=S.fraud;
  document.getElementById('s-warn').textContent=S.warn;
  document.getElementById('s-safe').textContent=S.safe;
  document.getElementById('strip-safe').textContent=S.safe;
  document.getElementById('strip-warn').textContent=S.warn;
  document.getElementById('strip-fraud').textContent=S.fraud;
}

function addFeedRow(txn,result){
  const feed=document.getElementById('txnFeed');
  const empty=document.getElementById('feedEmpty');if(empty)empty.remove();
  const city=CITIES[txn.cityKey];
  const rc=result.svm>=70?'var(--red)':result.svm>=40?'var(--amber)':'var(--green)';
  const tag=result.level==='fraud'?'<span class="tag tag-fraud">FRAUD</span>':result.level==='warn'?'<span class="tag tag-warn">REVIEW</span>':'<span class="tag tag-ok">SAFE</span>';
  const row=document.createElement('div');row.className='txn-row '+result.level;
  row.innerHTML=`<span style="font-family:var(--mono);font-size:10px;color:var(--txt3)">${txn.ts.toTimeString().slice(0,8)}</span>
    <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${txn.merchant}</span>
    <span style="font-family:var(--mono);font-size:11px;color:${result.level==='fraud'?'var(--red)':result.level==='warn'?'var(--amber)':'var(--txt2)'}">$${txn.amount.toFixed(2)}</span>
    <span style="font-size:11px">${city?city.label.split(',')[0]:'?'}</span>
    <div><span style="font-family:var(--mono);font-size:10px;color:${rc}">${result.svm}%</span><div class="risk-bar"><div class="risk-fill" style="width:${result.svm}%;background:${rc}"></div></div></div>
    ${tag}`;
  feed.prepend(row);while(feed.children.length>50)feed.removeChild(feed.lastChild);
}

function fireAlert(txn,result){
  const id='al'+(alertId++);
  const sev=result.level==='fraud'?'critical':'warning';
  const city=CITIES[txn.cityKey];
  const chips=result.reasons.map(r=>`<span class="reason-chip ${r.type==='geo'?'chip-geo':r.type==='amount'?'chip-amt':'chip-beh'}">${r.label}</span>`).join('');
  const el=document.createElement('div');el.className='alert-card '+sev;el.id=id;
  el.innerHTML=`<div class="alert-icon">${sev==='critical'?'⚠':'◈'}</div>
    <div style="flex:1;min-width:0">
      <div class="alert-title">${result.level==='fraud'?'FRAUD DETECTED':'SUSPICIOUS ACTIVITY'}</div>
      <div class="alert-body">${txn.merchant} · $${txn.amount.toFixed(2)} · ${city?.label||'?'}</div>
      <div>${chips}</div><div class="alert-time">${txn.ts.toTimeString().slice(0,8)}</div>
    </div>
    <button class="alert-close" onclick="dismissAlert('${id}')">✕</button>`;
  document.getElementById('alertStack').prepend(el);
  setTimeout(()=>dismissAlert(id),7000);
}

function dismissAlert(id){const el=document.getElementById(id);if(!el)return;el.style.animation='slideOut .3s ease forwards';setTimeout(()=>el.remove(),300);}

function updateMap(cityKey){
  const map=document.getElementById('geoMap');
  const homeKey=USER.city||'Bengaluru,IN';
  const home=CITIES[homeKey],city=CITIES[cityKey];if(!city)return;
  const dist=geoDist(homeKey,cityKey);
  document.getElementById('lastLocLabel').textContent=city.label;
  document.getElementById('lastDistLabel').textContent=dist>0?`${dist.toLocaleString()} km`:'Same city';
  if(!mapDots['home']){const d=document.createElement('div');d.className='map-dot home';d.style.left=home.mapX+'%';d.style.top=home.mapY+'%';d.innerHTML='<div class="map-dot-ring"></div>';map.appendChild(d);mapDots['home']=d;}
  const isFar=dist>S.thresholds.geoAlert;
  if(!mapDots[cityKey]){const d=document.createElement('div');d.className='map-dot '+(isFar?'fraud-loc':'normal');d.style.left=city.mapX+'%';d.style.top=city.mapY+'%';d.innerHTML='<div class="map-dot-ring"></div>';d.title=city.label;map.appendChild(d);mapDots[cityKey]=d;}
  else mapDots[cityKey].className='map-dot '+(isFar?'fraud-loc':'normal');
  const svg=document.getElementById('mapSvg');
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');
  const w=map.offsetWidth||400,h=map.offsetHeight||190;
  line.setAttribute('x1',(home.mapX/100*w)+'');line.setAttribute('y1',(home.mapY/100*h)+'');
  line.setAttribute('x2',(city.mapX/100*w)+'');line.setAttribute('y2',(city.mapY/100*h)+'');
  line.setAttribute('stroke',isFar?'rgba(255,45,85,.5)':'rgba(0,200,240,.25)');
  line.setAttribute('stroke-width','1.5');line.setAttribute('stroke-dasharray','4,4');
  svg.appendChild(line);if(svg.children.length>14)svg.removeChild(svg.firstChild);
}

function logAlert(txn,result){
  const log=document.getElementById('alertLog');
  const empty=log.querySelector('.empty-state');if(empty)empty.remove();
  const city=CITIES[txn.cityKey];
  const el=document.createElement('div');el.className='log-entry '+(result.level==='fraud'?'crit':'warn-e');
  el.innerHTML=`<div class="log-time">${txn.ts.toLocaleTimeString()}</div>
    <div class="log-msg"><strong style="color:${result.level==='fraud'?'var(--red)':'var(--amber)'}">${txn.merchant}</strong> · $${txn.amount.toFixed(2)} · ${city?.label||'?'}<br>${result.reasons.map(r=>r.msg).join(' | ')}</div>`;
  log.prepend(el);document.getElementById('logCount').textContent=`(${S.alerts.length})`;
}

function showLastAlertDetail(txn,result){
  const city=CITIES[txn.cityKey];
  document.getElementById('lastAlertCard').style.display='block';
  document.getElementById('lastAlertContent').innerHTML=`
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:12px">
      <div><div style="font-family:var(--mono);font-size:9px;color:var(--txt3);margin-bottom:3px">MERCHANT</div><div style="font-size:13px;font-weight:600">${txn.merchant}</div></div>
      <div><div style="font-family:var(--mono);font-size:9px;color:var(--txt3);margin-bottom:3px">AMOUNT</div><div style="font-size:13px;font-weight:600;color:${result.level==='fraud'?'var(--red)':'var(--amber)'}">$${txn.amount.toFixed(2)}</div></div>
      <div><div style="font-family:var(--mono);font-size:9px;color:var(--txt3);margin-bottom:3px">LOCATION</div><div style="font-size:13px;font-weight:600">${city?.label||'?'}</div></div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
      ${result.reasons.map(r=>`<div style="flex:1;min-width:140px;background:var(--bg3);border-radius:7px;padding:10px;border-left:3px solid ${r.sev==='crit'?'var(--red)':'var(--amber)'}">
        <div style="font-family:var(--mono);font-size:9px;color:${r.sev==='crit'?'var(--red)':'var(--amber)'};margin-bottom:3px">${r.label}</div>
        <div style="font-size:12px;color:var(--txt2)">${r.msg}</div></div>`).join('')}
    </div>
    <div style="display:flex;align-items:center;gap:8px">
      <span style="font-family:var(--mono);font-size:9px;color:var(--txt3)">BEHAVIOUR RISK</span>
      <span style="font-family:var(--mono);font-size:13px;color:${result.svm>=70?'var(--red)':result.svm>=40?'var(--amber)':'var(--green)'}">${result.svm}%</span>
      <div style="flex:1;height:5px;background:var(--bg4);border-radius:3px;overflow:hidden"><div style="width:${result.svm}%;height:100%;background:${result.svm>=70?'var(--red)':result.svm>=40?'var(--amber)':'var(--green)'};border-radius:3px"></div></div>
    </div>`;
}

function updateAlertChart(){
  const ctx=document.getElementById('alertChart');if(!ctx)return;
  const{geo,amount,beh}=S.alertCounts;
  if(alertChartInst){alertChartInst.data.datasets[0].data=[geo,amount,beh];alertChartInst.update();return;}
  alertChartInst=new Chart(ctx,{type:'doughnut',
    data:{labels:['Geographic','Amount','Behaviour'],datasets:[{data:[geo,amount,beh],backgroundColor:['rgba(168,85,247,.6)','rgba(255,171,0,.6)','rgba(255,45,85,.6)'],borderColor:['#a855f7','#ffab00','#ff2d55'],borderWidth:1}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#7a9ab8',font:{size:11},boxWidth:12}}}}});
}

function buildSpendChart(){
  const ctx=document.getElementById('spendChart');if(!ctx)return;
  const months=['Jul','Aug','Sep','Oct','Nov','Dec'];
  const base=USER.spend;
  const data=months.map(()=>Math.round(base*(.7+Math.random()*.6)));
  if(spendChartInst)spendChartInst.destroy();
  spendChartInst=new Chart(ctx,{type:'bar',
    data:{labels:months,datasets:[{label:'Spend (USD)',data,backgroundColor:'rgba(0,200,240,.2)',borderColor:'#00c8f0',borderWidth:1}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},
      scales:{x:{ticks:{color:'#7a9ab8',font:{size:10}},grid:{color:'rgba(26,45,69,.4)'}},
        y:{ticks:{color:'#7a9ab8',font:{size:10}},grid:{color:'rgba(26,45,69,.4)'}}}}});
}

function runManual(){
  const cityKey=document.getElementById('m-location').value;
  if(!cityKey){alert('Please select a location.');return;}
  const amount=parseFloat(document.getElementById('m-amount').value);
  if(isNaN(amount)||amount<0){alert('Please enter a valid amount.');return;}
  const txn={cityKey,merchant:document.getElementById('m-merchant').value||'Unknown',amount,
    v1:parseFloat(document.getElementById('m-v1').value)||0,v3:parseFloat(document.getElementById('m-v3').value)||0,
    v14:parseFloat(document.getElementById('m-v14').value)||0,v17:parseFloat(document.getElementById('m-v17').value)||0,ts:new Date()};
  const result=analyze(txn);const city=CITIES[cityKey];
  const col=result.level==='fraud'?'var(--red)':result.level==='warn'?'var(--amber)':'var(--green)';
  document.getElementById('manualResult').innerHTML=`
    <div style="text-align:center;padding:14px;background:var(--bg3);border-radius:8px;margin-bottom:12px;border:1px solid ${col}33">
      <div style="font-family:var(--mono);font-size:16px;font-weight:700;color:${col}">${result.level==='fraud'?'FRAUD DETECTED':result.level==='warn'?'SUSPICIOUS — REVIEW':'TRANSACTION CLEAR'}</div>
      <div style="font-family:var(--mono);font-size:10px;color:var(--txt3);margin-top:4px">SVM ${result.svm}% · ${result.dist.toLocaleString()} km · ${city?.label||'?'}</div>
    </div>
    ${result.reasons.length?result.reasons.map(r=>`<div style="background:var(--bg3);border-radius:7px;padding:10px;margin-bottom:7px;border-left:3px solid ${r.sev==='crit'?'var(--red)':'var(--amber)'}">
      <div style="font-family:var(--mono);font-size:9px;color:${r.sev==='crit'?'var(--red)':'var(--amber)'};margin-bottom:3px">${r.label}</div>
      <div style="font-size:12px;color:var(--txt2)">${r.msg}</div></div>`).join('')
    :`<div style="text-align:center;padding:12px;color:var(--green);font-family:var(--mono);font-size:11px;background:rgba(0,230,118,.05);border-radius:7px;border:1px solid rgba(0,230,118,.15)">All checks passed.</div>`}`;
  processTxn(txn);
  switchTab('monitor',document.querySelector('.tab'));
}

function updateThresholds(){
  S.thresholds={warnAmt:+document.getElementById('th-warn').value,alertAmt:+document.getElementById('th-alert').value,
    svmWarn:+document.getElementById('th-svm-warn').value,svmAlert:+document.getElementById('th-svm-alert').value,
    geoWarn:+document.getElementById('th-geo-warn').value,geoAlert:+document.getElementById('th-geo-alert').value};
  document.getElementById('th-warn-v').textContent='$'+S.thresholds.warnAmt.toLocaleString();
  document.getElementById('th-alert-v').textContent='$'+S.thresholds.alertAmt.toLocaleString();
  document.getElementById('th-svm-warn-v').textContent=S.thresholds.svmWarn+'%';
  document.getElementById('th-svm-alert-v').textContent=S.thresholds.svmAlert+'%';
  document.getElementById('th-geo-warn-v').textContent=S.thresholds.geoWarn.toLocaleString()+' km';
  document.getElementById('th-geo-alert-v').textContent=S.thresholds.geoAlert.toLocaleString()+' km';
}

function toggleAuto(){
  S.autoOn=!S.autoOn;
  document.getElementById('autoTrack').className='big-toggle-track'+(S.autoOn?' on':'');
  const txt=document.getElementById('autoTxt');txt.textContent=S.autoOn?'ON':'OFF';txt.className='toggle-txt'+(S.autoOn?' on':'');
  document.getElementById('liveLabel').textContent=S.autoOn?'MONITORING ACTIVE':'PAUSED';
  S.autoOn?startSim():stopSim();
}
function changeSpeed(d){S.speedSec=Math.min(15,Math.max(1,S.speedSec+d));document.getElementById('speedDisplay').textContent=S.speedSec+'s';if(S.autoOn)startSim();}
function changeRate(d){S.fraudRate=Math.min(60,Math.max(5,S.fraudRate+d));document.getElementById('rateDisplay').textContent=S.fraudRate+'%';}