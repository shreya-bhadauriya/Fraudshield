import pandas as pd
from sklearn.svm import SVC
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import joblib

print("1. Loading Kaggle dataset (creditcard.csv)...")
# Make sure creditcard.csv is in the exact same folder as this script!
df = pd.read_csv('backend/creditcard.csv')

print("2. Preprocessing and Undersampling...")
# Separate fraud and normal transactions
fraud_df = df[df['Class'] == 1]
normal_df = df[df['Class'] == 0]

# SVM is slow on 280k rows. We will take all 492 fraud cases, 
# and a random sample of 2000 normal cases to train quickly and efficiently.
normal_sampled = normal_df.sample(n=2000, random_state=42)
balanced_df = pd.concat([fraud_df, normal_sampled])

# Isolate the exact features our JavaScript frontend sends
# (V1, V3, V14, V17 are historically strong indicators in this dataset)
features = ['V1', 'V3', 'V14', 'V17', 'Amount']
X = balanced_df[features].copy()
y = balanced_df['Class']

print("3. Scaling the Amount feature...")
# SVMs require features to be on a similar scale
scaler = StandardScaler()
X['Amount'] = scaler.fit_transform(X[['Amount']])

print("4. Splitting data into Training and Testing sets...")
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print("5. Training Support Vector Machine (SVM)... This may take 10-30 seconds.")
# probability=True allows us to get the risk percentage (0-100%) for the UI
model = SVC(kernel='rbf', probability=True, random_state=42)
model.fit(X_train, y_train)

# Test the model to see how well it learned
score = model.score(X_test, y_test)
print(f"Model successfully trained! Accuracy on test set: {score * 100:.2f}%")

print("6. Saving model to disk...")
joblib.dump(model, 'svm_fraud_model.pkl')
joblib.dump(scaler, 'amount_scaler.pkl')
print("Complete! You can now run app.py.")