// ── SVM SCORING ──────────────────────────────────────────────
function svmScore({v1,v14,v17,v3}){
  const s=(v14*-0.89+v17*-0.71+v1*-0.62+v3*-0.22+0.3);
  return Math.min(99,Math.max(1,Math.round(1/(1+Math.exp(-s*2.2))*100)));
}

// ── GEO DISTANCE ─────────────────────────────────────────────
function geoDist(k1,k2){
  const a=CITIES[k1],b=CITIES[k2];if(!a||!b)return 0;
  const R=6371,dLat=(b.lat-a.lat)*Math.PI/180,dLng=(b.lng-a.lng)*Math.PI/180;
  const x=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2;
  return Math.round(R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x)));
}

// ── GENERATE TRANSACTION ─────────────────────────────────────
function genTxn(){
  const roll=Math.random()*100;
  const fraudPct=S.fraudRate, warnPct=5;
  const safePct=100-fraudPct-warnPct;
  let tier=roll<safePct?'safe':roll<safePct+warnPct?'warn':'fraud';
  let cityKey,merchant,amount,v1=0,v3=0,v14=0,v17=0;
  if(tier==='safe'){
    cityKey=SAFE_CITIES[Math.floor(Math.random()*SAFE_CITIES.length)];
    merchant=SAFE_MERCHANTS[Math.floor(Math.random()*SAFE_MERCHANTS.length)];
    amount=parseFloat((5+Math.random()*120).toFixed(2));
    v14=parseFloat((Math.random()*.8-.2).toFixed(3));v17=parseFloat((Math.random()*.8-.2).toFixed(3));
    v1=parseFloat((Math.random()*1-.5).toFixed(3));v3=parseFloat((Math.random()*1-.5).toFixed(3));
  } else if(tier==='warn'){
    const wt=Math.floor(Math.random()*3);
    if(wt===0){cityKey=WARN_CITIES[Math.floor(Math.random()*WARN_CITIES.length)];merchant=SAFE_MERCHANTS[Math.floor(Math.random()*8)];amount=parseFloat((20+Math.random()*300).toFixed(2));}
    else if(wt===1){cityKey=SAFE_CITIES[Math.floor(Math.random()*SAFE_CITIES.length)];merchant=WARN_MERCHANTS[Math.floor(Math.random()*WARN_MERCHANTS.length)];amount=parseFloat((600+Math.random()*600).toFixed(2));}
    else{cityKey=SAFE_CITIES[Math.floor(Math.random()*SAFE_CITIES.length)];merchant=WARN_MERCHANTS[Math.floor(Math.random()*WARN_MERCHANTS.length)];amount=parseFloat((30+Math.random()*150).toFixed(2));}
    v14=parseFloat((-1.5-Math.random()*2).toFixed(3));v17=parseFloat((-1.5-Math.random()*2).toFixed(3));
    v1=parseFloat((-.5-Math.random()*1.5).toFixed(3));v3=parseFloat((-.5-Math.random()*1.5).toFixed(3));
  } else {
    cityKey=CITY_KEYS[Math.floor(Math.random()*CITY_KEYS.length)];
    merchant=FRAUD_MERCHANTS[Math.floor(Math.random()*FRAUD_MERCHANTS.length)];
    amount=parseFloat((800+Math.random()*3500).toFixed(2));
    v14=parseFloat((-6-Math.random()*9).toFixed(3));v17=parseFloat((-5-Math.random()*7).toFixed(3));
    v1=parseFloat((-3-Math.random()*5).toFixed(3));v3=parseFloat((-2-Math.random()*4).toFixed(3));
  }
  return{cityKey,merchant,amount,v1,v3,v14,v17,ts:new Date()};
}

// ── ANALYZE ──────────────────────────────────────────────────
function analyze(txn){
  const homeKey=USER.city||'Bengaluru,IN';
  const dist=geoDist(homeKey,txn.cityKey);
  const city=CITIES[txn.cityKey];
  const svm=svmScore(txn);
  const T=S.thresholds;
  const typical=(USER.spend||800)/30;
  const reasons=[];let level='ok';
  if(dist>T.geoAlert){reasons.push({type:'geo',label:'GEO ALERT',msg:`${dist.toLocaleString()} km from home — ${city?.label||'?'}`,sev:'crit'});level='fraud';}
  else if(dist>T.geoWarn){reasons.push({type:'geo',label:'GEO WARNING',msg:`${dist.toLocaleString()} km from home — ${city?.label||'?'}`,sev:'warn'});if(level==='ok')level='warn';}
  if(txn.amount>T.alertAmt||txn.amount>typical*8){reasons.push({type:'amount',label:'AMOUNT ALERT',msg:`$${txn.amount.toFixed(2)} — far above your typical $${typical.toFixed(0)}/day`,sev:'crit'});level='fraud';}
  else if(txn.amount>T.warnAmt||txn.amount>typical*4){reasons.push({type:'amount',label:'AMOUNT WARNING',msg:`$${txn.amount.toFixed(2)} — above normal range`,sev:'warn'});if(level==='ok')level='warn';}
  if(svm>=T.svmAlert){reasons.push({type:'beh',label:'ABNORMAL BEHAVIOUR',msg:`${svm}% risk — transaction pattern abnormal`,sev:'crit'});level='fraud';}
  else if(svm>=T.svmWarn){reasons.push({type:'beh',label:'BEHAVIOUR WARNING',msg:`${svm}% risk — slightly suspicious pattern`,sev:'warn'});if(level==='ok')level='warn';}
  return{svm,dist,level,reasons};
}

// ── PROCESS TRANSACTION ──────────────────────────────────────
function processTxn(txn){
  const result=analyze(txn);
  S.total++;
  if(result.level==='fraud')S.fraud++;
  else if(result.level==='warn')S.warn++;
  else S.safe++;
  updateStats();addFeedRow(txn,result);updateMap(txn.cityKey);
  if(result.level!=='ok'){
    result.reasons.forEach(r=>S.alertCounts[r.type]++);
    S.alerts.unshift({txn,result});
    fireAlert(txn,result);logAlert(txn,result);showLastAlertDetail(txn,result);
    updateAlertChart();
    document.getElementById('cnt-geo').textContent=S.alertCounts.geo;
    document.getElementById('cnt-amt').textContent=S.alertCounts.amount;
    document.getElementById('cnt-beh').textContent=S.alertCounts.beh;
  }
}

// ── SIMULATION CONTROLS ───────────────────────────────────────
function startSim(){
  stopSim();countdownVal=S.speedSec;
  document.getElementById('countdown').textContent=countdownVal;
  simTimer=setInterval(()=>{processTxn(genTxn());countdownVal=S.speedSec;},S.speedSec*1000);
  countdownTimer=setInterval(()=>{if(!S.autoOn)return;countdownVal=Math.max(0,countdownVal-1);document.getElementById('countdown').textContent=countdownVal||'…';},1000);
}
function stopSim(){clearInterval(simTimer);clearInterval(countdownTimer);simTimer=null;countdownTimer=null;document.getElementById('countdown').textContent='—';}