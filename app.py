from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
import secrets
from datetime import datetime, timedelta
import smtplib
from email.mime.text import MIMEText

app = Flask(__name__)
CORS(app)

# Load the trained SVM model and scaler
try:
    model = joblib.load('svm_fraud_model.pkl')
    scaler = joblib.load('amount_scaler.pkl')
except Exception:
    pass

# --- OTP CONFIGURATION & STORAGE ---
SENDER_EMAIL = "fraudshieldassistance@gmail.com"           # <--- CHANGE THIS
SENDER_PASSWORD = "ypyg phtg bmhp czve"  # <--- CHANGE THIS
OTP_STORAGE = {} 

@app.route('/api/send-otp', methods=['POST'])
def send_otp():
    data = request.json
    email = data.get('email')
    
    if not email:
        return jsonify({"success": False, "message": "Email is required"}), 400

    secure_rng = secrets.SystemRandom()
    otp = str(secure_rng.randint(100000, 999999))
    expires_at = datetime.now() + timedelta(minutes=5)

    OTP_STORAGE[email] = {
        "otp": otp,
        "expires_at": expires_at
    }

    msg = MIMEText(f"Your FraudShield verification code is: {otp}\n\nThis code will expire in 5 minutes.")
    msg['Subject'] = 'FraudShield Verification Code'
    msg['From'] = SENDER_EMAIL
    msg['To'] = email

    try:
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
            server.login(SENDER_EMAIL, SENDER_PASSWORD)
            server.sendmail(SENDER_EMAIL, email, msg.as_string())
        return jsonify({"success": True, "message": "OTP sent successfully"})
    except Exception as e:
        print("Mail error:", e)
        return jsonify({"success": False, "message": "Failed to send email. Check credentials."}), 500

@app.route('/api/verify-otp', methods=['POST'])
def verify_otp():
    data = request.json
    email = data.get('email')
    user_otp = data.get('otp')

    if email not in OTP_STORAGE:
        return jsonify({"success": False, "message": "No OTP found. Request a new one."}), 400

    record = OTP_STORAGE[email]

    if datetime.now() > record['expires_at']:
        del OTP_STORAGE[email]
        return jsonify({"success": False, "message": "OTP expired. Request a new one."}), 400

    if record['otp'] == user_otp:
        del OTP_STORAGE[email] 
        return jsonify({"success": True, "message": "Email verified successfully!"})
    else:
        return jsonify({"success": False, "message": "Invalid OTP. Please try again."}), 400

@app.route('/predict', methods=['POST'])
def predict():
    data = request.json
    
    v1 = data.get('v1', 0)
    v3 = data.get('v3', 0)
    v14 = data.get('v14', 0)
    v17 = data.get('v17', 0)
    amount = data.get('amount', 0)

    scaled_amount = scaler.transform([[amount]])[0][0]
    features = np.array([[v1, v3, v14, v17, scaled_amount]])

    fraud_probability = model.predict_proba(features)[0][1] * 100
    risk_score = max(1, min(99, int(fraud_probability)))

    return jsonify({
        "status": "success",
        "risk_score": risk_score,
        "is_fraud": bool(risk_score > 60)
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)