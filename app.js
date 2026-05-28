// ── COMPONENT LOADER (NEW) ───────────────────────────────────
async function loadComponents() {
  const components = ['signup', 'login', 'card', 'profile', 'dashboard'];
  const root = document.getElementById('app-root');
  
  for (const comp of components) {
    try {
      const res = await fetch(`components/${comp}.html`);
      const html = await res.text();
      root.insertAdjacentHTML('beforeend', html);
    } catch (e) {
      console.error(`Failed to load component: ${comp}`, e);
    }
  }
  
  // Initialize app state once HTML is mounted
  showScreen('signup');
}

// Kick off the loader when the page is ready
document.addEventListener('DOMContentLoaded', loadComponents);

// ... (Rest of your app.js functions below this) ...
// ── SCREEN NAVIGATION ────────────────────────────────────────
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-'+id).classList.add('active');
}
function showLogin(){ showScreen('login'); }
function showSignup(){ showScreen('signup'); }

function switchTab(id,el){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('on'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));
  document.getElementById('tab-'+id).classList.add('on');
  document.querySelectorAll('.tab').forEach(t=>{if(t.getAttribute('onclick')?.includes("'"+id+"'"))t.classList.add('on');});
  if(id==='alerts'&&S.alerts.length)updateAlertChart();
}

// ── LAUNCH APP ─────────────────────────────────────────
function launchDashboard(){
  // Populate UI with user data
  const first=USER.name.split(' ')[0]||'User';
  document.getElementById('userFirstName').textContent=first;
  document.getElementById('userInitials').textContent=first[0].toUpperCase();
  const masked='•••• •••• •••• '+USER.card.slice(-4);
  document.getElementById('strip-cardnum').textContent=masked;
  document.getElementById('strip-holder').textContent=USER.cardName||USER.name;
  document.getElementById('strip-city').textContent=CITIES[USER.city]?.label||USER.city;
  
  // My card tab
  document.getElementById('mc-num').textContent=masked;
  document.getElementById('mc-name').textContent=(USER.cardName||USER.name).toUpperCase();
  document.getElementById('mc-exp').textContent=USER.cardExp;
  document.getElementById('cd-detail-num').textContent=masked;
  document.getElementById('cd-detail-name').textContent=USER.cardName||USER.name;
  document.getElementById('cd-detail-exp').textContent=USER.cardExp;
  document.getElementById('cd-detail-city').textContent=CITIES[USER.city]?.label||USER.city;
  document.getElementById('cd-detail-spend').textContent='$'+USER.spend.toLocaleString()+'/mo';
  document.getElementById('homeLocLabel').textContent=CITIES[USER.city]?.label||USER.city;
  
  // Settings
  document.getElementById('set-name-disp').textContent=USER.name;
  document.getElementById('set-email-disp').textContent=USER.email;
  document.getElementById('set-city-disp').textContent=CITIES[USER.city]?.label||USER.city;
  document.getElementById('set-spend-disp').textContent='$'+USER.spend.toLocaleString()+'/mo';
  
  showScreen('dashboard');
  buildSpendChart();
  startSim();
}

// ── CLOCK INITIALIZATION ─────────────────────────────────────
setInterval(()=>{
    const el=document.getElementById('clockEl');
    if(el)el.textContent=new Date().toLocaleTimeString();
},1000);