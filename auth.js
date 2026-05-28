// ── EMAIL VALIDATION ────────────────────────────────────────
function isValidEmail(email){
  const emailRegex=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function isValidFullName(name){
  const nameParts = name.trim().split(/\s+/);
  return nameParts.length >= 2;
}

// ── SEND OTP LOGIC ──────────────────────────────────────────
async function handleSendCodeClick() {
    const name=document.getElementById('su-name').value.trim();
    const pass=document.getElementById('su-pass').value;
    const pass2=document.getElementById('su-pass2').value;
    const email = document.getElementById('su-email').value.trim();
    const err = document.getElementById('signup-err');
    
    if(!name||!email||pass.length<8||pass!==pass2){
        err.style.display='block';
        err.textContent=pass!==pass2?'Passwords do not match.':pass.length<8?'Password must be at least 8 characters.':'Please fill in all fields.';
        return;
    }
    if (!isValidFullName(name)) {
        err.style.display = 'block';
        err.textContent = "Please enter both first name and last name.";
        return;
    }
    if (!isValidEmail(email)) {
        err.style.display = 'block';
        err.textContent = "Please enter a valid email address.";
        return;
    }

    const btn = document.getElementById('send-code-btn');
    btn.textContent = "SENDING...";
    btn.disabled = true;

    try {
        const response = await fetch('http://127.0.0.1:5000/api/send-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email })
        });
        const data = await response.json();

        if (data.success) {
            err.style.display = 'none';
            alert("OTP sent! Please check your email.");
            
            // Hide the signup fields and show the OTP fields
            document.getElementById('signup-form-fields').style.display = 'none';
            document.getElementById('otp-section').style.display = 'block';
        } else {
            err.style.display = 'block';
            err.textContent = data.message;
            btn.textContent = "SEND VERIFICATION CODE";
            btn.disabled = false;
        }
    } catch (error) {
        err.style.display = 'block';
        err.textContent = "Server error. Could not send OTP.";
        btn.textContent = "SEND VERIFICATION CODE";
        btn.disabled = false;
    }
}

// ── VERIFY OTP LOGIC ──────────────────────────────────────────
async function handleVerifyClick() {
    const email = document.getElementById('su-email').value.trim();
    const otpCode = document.getElementById('otp-input').value.trim();
    const err = document.getElementById('signup-err');

    if (!otpCode) {
        err.style.display = 'block';
        err.textContent = "Please enter the 6-digit OTP.";
        return;
    }

    try {
        const response = await fetch('http://127.0.0.1:5000/api/verify-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, otp: otpCode })
        });
        const data = await response.json();

        if (data.success) {
            err.style.display = 'none';
            alert("Email verified successfully!");
            finalizeUserSignup();
        } else {
            err.style.display = 'block';
            err.textContent = data.message;
        }
    } catch (error) {
        err.style.display = 'block';
        err.textContent = "Server error during verification.";
    }
}

// ── FINALIZE SIGNUP ─────────────────────────────────────────
function finalizeUserSignup() {
    const name = document.getElementById('su-name').value.trim();
    const email = document.getElementById('su-email').value.trim();
    const pass = document.getElementById('su-pass').value;

    USER.name = name;
    USER.email = email;
    USER.pass = pass;

    showScreen('card');
}

// ── LOGIN ───────────────────────────────────────────────────
function submitLogin(){
  const email=document.getElementById('li-email').value.trim();
  const pass=document.getElementById('li-pass').value;
  const err=document.getElementById('login-err');
  if(!email||!pass){ err.style.display='block'; return; }
  if(!isValidEmail(email)){
    err.style.display='block';
    err.textContent='Please enter a valid email address.';
    return;
  }
  err.style.display='none';
  USER.email=email;
  if(USER.card) launchDashboard();
  else showScreen('card');
}

// ── CARD EXPIRY VALIDATION ──────────────────────────────────
function isCardExpired(expiry){
  const [month, year] = expiry.split('/');
  const expMonth = parseInt(month);
  const expYear = parseInt('20' + year);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  
  if(expYear < currentYear) return true;
  if(expYear === currentYear && expMonth < currentMonth) return true;
  return false;
}

// ── CARD ENTRY ──────────────────────────────────────────────
function formatCardNum(input){
  let v=input.value.replace(/\D/g,'').slice(0,16);
  input.value=v.replace(/(.{4})/g,'$1 ').trim();
  document.getElementById('prev-num').textContent =
    (v.padEnd(16,'•')).replace(/(.{4})/g,'$1 ').trim().replace(/[0-9]/g,(c,i)=> i<12 ? '•' : c);
  const types={'4':'VISA','5':'MC','3':'AMEX','6':'DISCOVER'};
  document.getElementById('card-type-badge').textContent = types[v[0]]||'CARD';
}
function formatExpiry(input){
  let v=input.value.replace(/\D/g,'');
  if(v.length>=3) v=v.slice(0,2)+'/'+v.slice(2,4);
  input.value=v;
  document.getElementById('prev-exp').textContent=v||'MM/YY';
}
function updateCardPreview(){
  const n=document.getElementById('cd-name').value||'YOUR NAME';
  document.getElementById('prev-name').textContent=n.toUpperCase();
}
function submitCard(){
  const num=document.getElementById('cd-num').value.replace(/\s/g,'');
  const name=document.getElementById('cd-name').value.trim();
  const exp=document.getElementById('cd-exp').value;
  const cvv=document.getElementById('cd-cvv').value;
  const err=document.getElementById('card-err');
  if(num.length<15||!name||exp.length<5||cvv.length<3){
    err.style.display='block';
    err.textContent='Please fill in all card details correctly.'; return;
  }
  if(isCardExpired(exp)){
    err.style.display='block';
    err.textContent='Your card has expired. Please use a valid card.';
    return;
  }
  err.style.display='none';
  USER.card=num; USER.cardName=name; USER.cardExp=exp;
  showScreen('profile');
}

// ── PROFILE SETUP ────────────────────────────────────────────
function submitProfile(){
  USER.city=document.getElementById('pr-city').value;
  USER.spend=parseInt(document.getElementById('pr-spend').value)||800;
  launchDashboard();
}

function logout(){
  stopSim();
  S.total=0;S.fraud=0;S.warn=0;S.safe=0;
  S.alertCounts={geo:0,amount:0,beh:0};S.alerts=[];
  document.getElementById('txnFeed').innerHTML='<div class="empty-state" id="feedEmpty">Monitoring your card…</div>';
  document.getElementById('alertLog').innerHTML='<div class="empty-state">No alerts yet.</div>';
  document.getElementById('lastAlertCard').style.display='none';
  Object.keys(mapDots).forEach(k=>{if(mapDots[k]?.parentNode)mapDots[k].parentNode.removeChild(mapDots[k]);delete mapDots[k];});
  document.getElementById('mapSvg').innerHTML='';
  showScreen('login');
}