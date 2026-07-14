import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset
import os
import random
import warnings

warnings.filterwarnings("ignore")

# Set random seeds for reproducibility
def set_seed(seed=42):
    np.random.seed(seed)
    random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed(seed)

set_seed(42)

# ==========================================
# 1. SYNTHETIC DATA GENERATION
# ==========================================
def generate_data(n_samples=1000):
    """Generates synthetic time series tabular data"""
    dates = pd.date_range(start='2020-01-01', periods=n_samples, freq='D')
    
    # Seasonal component + trend + noise
    t = np.arange(n_samples)
    trend = t * 0.05
    seasonality = 10 * np.sin(2 * np.pi * t / 30) # Monthly seasonality
    noise = np.random.normal(0, 2, n_samples)
    
    target = 50 + trend + seasonality + noise
    feature1 = np.roll(target, 1) + np.random.normal(0, 1, n_samples)
    feature2 = np.roll(target, 7) + np.random.normal(0, 1, n_samples)
    
    df = pd.DataFrame({
        'date': dates,
        'feature1': feature1,
        'feature2': feature2,
        'target': target
    })
    
    # Drop NaNs from rolling
    df = df.dropna().reset_index(drop=True)
    return df

# ==========================================
# 2. DATA PREPARATION (Strict Chronological)
# ==========================================
def prepare_data(df, target_col='target', seq_len=10):
    # Train (70%), Val (15%), Test (15%)
    n = len(df)
    train_end = int(n * 0.7)
    val_end = int(n * 0.85)
    
    train_df = df.iloc[:train_end]
    val_df = df.iloc[train_end:val_end]
    test_df = df.iloc[val_end:]
    
    # Scaling (Fit ONLY on train to prevent leakage)
    features = [c for c in df.columns if c not in ['date', target_col]]
    
    scaler_x = MinMaxScaler()
    scaler_y = MinMaxScaler()
    
    # Scale features
    X_train_s = scaler_x.fit_transform(train_df[features])
    X_val_s = scaler_x.transform(val_df[features])
    X_test_s = scaler_x.transform(test_df[features])
    
    # Scale target
    y_train_s = scaler_y.fit_transform(train_df[[target_col]])
    y_val_s = scaler_y.transform(val_df[[target_col]])
    y_test_s = scaler_y.transform(test_df[[target_col]])
    
    # Create sequences for LSTM
    def create_sequences(X, y, seq_length):
        xs, ys = [], []
        for i in range(len(X) - seq_length):
            xs.append(X[i:(i + seq_length)])
            ys.append(y[i + seq_length])
        return np.array(xs), np.array(ys)
    
    X_train_seq, y_train_seq = create_sequences(X_train_s, y_train_s, seq_len)
    X_val_seq, y_val_seq = create_sequences(X_val_s, y_val_s, seq_len)
    X_test_seq, y_test_seq = create_sequences(X_test_s, y_test_s, seq_len)
    
    # Test dates for export (aligned with sequences)
    test_dates = test_df['date'].iloc[seq_len:].values
    y_test_actual = test_df[target_col].iloc[seq_len:].values
    
    # Also prepare flat data for XGBoost
    # We will use the last timestep of the sequence for tabular models to ensure aligned evaluation
    X_train_flat = X_train_seq[:, -1, :]
    X_val_flat = X_val_seq[:, -1, :]
    X_test_flat = X_test_seq[:, -1, :]
    
    return {
        'X_train_seq': X_train_seq, 'y_train_seq': y_train_seq,
        'X_val_seq': X_val_seq, 'y_val_seq': y_val_seq,
        'X_test_seq': X_test_seq, 'y_test_seq': y_test_seq,
        'X_train_flat': X_train_flat, 'X_val_flat': X_val_flat, 'X_test_flat': X_test_flat,
        'scaler_y': scaler_y, 'test_dates': test_dates, 'y_test_actual': y_test_actual
    }

# ==========================================
# 3. NAIVE BASELINE
# ==========================================
def run_naive_baseline(data):
    """Predicts the previous step's value (Shift of 1)"""
    # y_test_seq is shifted by 1 relative to the last step of the sequence in 'target'
    # For a true naive, we just predict the last known target value.
    # Since X features are scaled differently, we'll shift the actual target array.
    
    actuals = data['y_test_actual']
    preds = np.roll(actuals, 1)
    preds[0] = preds[1] # handle first NA
    
    mae = mean_absolute_error(actuals, preds)
    mape = mean_absolute_percentage_error(actuals, preds)
    
    return preds, mae, mape

# ==========================================
# 4. XGBOOST WITH ANTI-OVERFIT
# ==========================================
def train_xgboost(data):
    # Strict regularization and limits
    model = xgb.XGBRegressor(
        n_estimators=1000,
        max_depth=4,              # Prevent deep trees
        learning_rate=0.05,
        subsample=0.8,            # Use 80% of rows per tree
        colsample_bytree=0.8,     # Use 80% of features per tree
        reg_alpha=0.1,            # L1 Regularization
        reg_lambda=1.0,           # L2 Regularization
        random_state=42,
        early_stopping_rounds=15  # Stop if val_loss doesn't improve
    )
    
    model.fit(
        data['X_train_flat'], data['y_train_seq'].ravel(),
        eval_set=[(data['X_val_flat'], data['y_val_seq'].ravel())],
        verbose=False
    )
    
    # Predict
    preds_scaled = model.predict(data['X_test_flat'])
    preds = data['scaler_y'].inverse_transform(preds_scaled.reshape(-1, 1)).ravel()
    
    actuals = data['y_test_actual']
    mae = mean_absolute_error(actuals, preds)
    mape = mean_absolute_percentage_error(actuals, preds)
    
    return preds, mae, mape

# ==========================================
# 5. ATTENTION LSTM (PyTorch)
# ==========================================
class Attention(nn.Module):
    def __init__(self, hidden_size):
        super(Attention, self).__init__()
        self.attention = nn.Linear(hidden_size, 1, bias=False)
        
    def forward(self, lstm_out):
        # lstm_out shape: (batch_size, seq_length, hidden_size)
        attn_weights = torch.softmax(self.attention(lstm_out), dim=1)
        # Context vector
        context = torch.sum(attn_weights * lstm_out, dim=1)
        return context

class AttentionLSTM(nn.Module):
    def __init__(self, input_size, hidden_size, dropout_rate=0.3):
        super(AttentionLSTM, self).__init__()
        self.lstm = nn.LSTM(input_size, hidden_size, batch_first=True)
        self.attention = Attention(hidden_size)
        # Strict Dropout to prevent overfitting
        self.dropout = nn.Dropout(p=dropout_rate)
        self.fc = nn.Linear(hidden_size, 1)
        
    def forward(self, x):
        lstm_out, _ = self.lstm(x)
        context = self.attention(lstm_out)
        out = self.dropout(context)
        out = self.fc(out)
        return out

class EarlyStopping:
    def __init__(self, patience=10, delta=0):
        self.patience = patience
        self.delta = delta
        self.best_loss = None
        self.counter = 0
        self.early_stop = False
        
    def __call__(self, val_loss):
        if self.best_loss is None:
            self.best_loss = val_loss
        elif val_loss > self.best_loss - self.delta:
            self.counter += 1
            if self.counter >= self.patience:
                self.early_stop = True
        else:
            self.best_loss = val_loss
            self.counter = 0

def train_lstm_epoch(model, train_loader, optimizer, criterion):
    model.train()
    total_loss = 0
    for X_batch, y_batch in train_loader:
        optimizer.zero_grad()
        preds = model(X_batch)
        loss = criterion(preds, y_batch)
        loss.backward()
        optimizer.step()
        total_loss += loss.item()
    return total_loss / len(train_loader)

def evaluate_lstm(model, val_loader, criterion):
    model.eval()
    total_loss = 0
    with torch.no_grad():
        for X_batch, y_batch in val_loader:
            preds = model(X_batch)
            loss = criterion(preds, y_batch)
            total_loss += loss.item()
    return total_loss / len(val_loader)

# ==========================================
# 6. PSO OPTIMIZATION FOR LSTM
# ==========================================
class CustomPSO:
    """Lightweight Particle Swarm Optimization to find best learning_rate & hidden_size"""
    def __init__(self, num_particles=5, iterations=3):
        self.num_particles = num_particles
        self.iterations = iterations
        # Bounds: [lr, hidden_size]
        self.bounds = [(0.0005, 0.01), (16, 64)]
        
    def optimize(self, fitness_function):
        print("--- Starting PSO Optimization for LSTM ---")
        # Initialize particles
        dim = len(self.bounds)
        positions = np.zeros((self.num_particles, dim))
        for i in range(dim):
            positions[:, i] = np.random.uniform(self.bounds[i][0], self.bounds[i][1], self.num_particles)
            
        velocities = np.zeros((self.num_particles, dim))
        personal_best_positions = positions.copy()
        personal_best_scores = np.full(self.num_particles, np.inf)
        
        global_best_position = None
        global_best_score = np.inf
        
        for it in range(self.iterations):
            for i in range(self.num_particles):
                # Ensure integer for hidden size
                pos = positions[i].copy()
                pos[1] = int(pos[1])
                
                score = fitness_function(pos[0], int(pos[1]))
                
                if score < personal_best_scores[i]:
                    personal_best_scores[i] = score
                    personal_best_positions[i] = positions[i]
                    
                if score < global_best_score:
                    global_best_score = score
                    global_best_position = positions[i].copy()
                    
            # Update velocities and positions
            w, c1, c2 = 0.5, 1.5, 1.5
            r1 = np.random.rand(self.num_particles, dim)
            r2 = np.random.rand(self.num_particles, dim)
            
            velocities = w * velocities + c1 * r1 * (personal_best_positions - positions) + c2 * r2 * (global_best_position - positions)
            positions = positions + velocities
            
            # Clip to bounds
            for d in range(dim):
                positions[:, d] = np.clip(positions[:, d], self.bounds[d][0], self.bounds[d][1])
                
            print(f"PSO Iteration {it+1}/{self.iterations} | Best Val Loss: {global_best_score:.4f}")
            
        # Format the best
        best_lr = global_best_position[0]
        best_hidden = int(global_best_position[1])
        return best_lr, best_hidden

def run_lstm_pipeline(data):
    X_train_t = torch.FloatTensor(data['X_train_seq'])
    y_train_t = torch.FloatTensor(data['y_train_seq'])
    X_val_t = torch.FloatTensor(data['X_val_seq'])
    y_val_t = torch.FloatTensor(data['y_val_seq'])
    X_test_t = torch.FloatTensor(data['X_test_seq'])
    
    train_loader = DataLoader(TensorDataset(X_train_t, y_train_t), batch_size=32, shuffle=True)
    val_loader = DataLoader(TensorDataset(X_val_t, y_val_t), batch_size=32, shuffle=False)
    
    input_size = X_train_t.shape[2]
    
    def fitness_fn(lr, hidden_size):
        # Brief training to evaluate hyperparams
        model = AttentionLSTM(input_size, hidden_size)
        criterion = nn.MSELoss()
        # L2 Weight decay to prevent overfit
        optimizer = optim.Adam(model.parameters(), lr=lr, weight_decay=1e-4)
        
        for epoch in range(5): # Short run for PSO evaluation
            train_lstm_epoch(model, train_loader, optimizer, criterion)
        
        val_loss = evaluate_lstm(model, val_loader, criterion)
        return val_loss

    # Run PSO
    pso = CustomPSO(num_particles=3, iterations=2) # Kept small for execution speed
    best_lr, best_hidden = pso.optimize(fitness_fn)
    print(f"Optimal Hyperparameters Found -> LR: {best_lr:.5f}, Hidden Size: {best_hidden}")
    
    # Train final model with best params and Early Stopping
    final_model = AttentionLSTM(input_size, best_hidden)
    criterion = nn.MSELoss()
    optimizer = optim.Adam(final_model.parameters(), lr=best_lr, weight_decay=1e-4)
    early_stopper = EarlyStopping(patience=10)
    
    print("Training Final LSTM Model...")
    for epoch in range(100):
        train_lstm_epoch(final_model, train_loader, optimizer, criterion)
        val_loss = evaluate_lstm(final_model, val_loader, criterion)
        
        early_stopper(val_loss)
        if early_stopper.early_stop:
            print(f"Early stopping triggered at epoch {epoch}")
            break

    # Predict
    final_model.eval()
    with torch.no_grad():
        preds_scaled = final_model(X_test_t).numpy()
        
    preds = data['scaler_y'].inverse_transform(preds_scaled).ravel()
    actuals = data['y_test_actual']
    
    mae = mean_absolute_error(actuals, preds)
    mape = mean_absolute_percentage_error(actuals, preds)
    
    return preds, mae, mape

# ==========================================
# 7. MAIN EXECUTION & EXPORT
# ==========================================
if __name__ == "__main__":
    print("Generating Synthetic Data...")
    df = generate_data(1000)
    
    print("Preparing Chronological Data Splits...")
    data = prepare_data(df, seq_len=14)
    
    print("\n--- Evaluating Models ---")
    
    # 1. Naive Baseline
    naive_preds, naive_mae, naive_mape = run_naive_baseline(data)
    print(f"[Naive Baseline] MAE: {naive_mae:.2f} | MAPE: {naive_mape*100:.2f}%")
    
    # 2. XGBoost
    xgb_preds, xgb_mae, xgb_mape = train_xgboost(data)
    print(f"[XGBoost]        MAE: {xgb_mae:.2f} | MAPE: {xgb_mape*100:.2f}%")
    
    # 3. Attention LSTM with PSO
    lstm_preds, lstm_mae, lstm_mape = run_lstm_pipeline(data)
    print(f"[Attention LSTM] MAE: {lstm_mae:.2f} | MAPE: {lstm_mape*100:.2f}%")
    
    # Combine results
    results_df = pd.DataFrame({
        'Date': data['test_dates'],
        'Actual': data['y_test_actual'],
        'Naive_Pred': naive_preds,
        'XGBoost_Pred': xgb_preds,
        'LSTM_Pred': lstm_preds
    })
    
    # Calculate summary row
    summary_row = pd.DataFrame({
        'Date': ['METRICS_SUMMARY'],
        'Actual': [''],
        'Naive_Pred': [f"MAE: {naive_mae:.2f}, MAPE: {naive_mape*100:.2f}%"],
        'XGBoost_Pred': [f"MAE: {xgb_mae:.2f}, MAPE: {xgb_mape*100:.2f}%"],
        'LSTM_Pred': [f"MAE: {lstm_mae:.2f}, MAPE: {lstm_mape*100:.2f}%"]
    })
    
    final_df = pd.concat([results_df, summary_row], ignore_index=True)
    
    export_path = "../data/ml_predictions.csv"
    final_df.to_csv(export_path, index=False)
    print(f"\n✅ Predictions and metrics exported successfully to {export_path}")
