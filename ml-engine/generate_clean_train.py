import re

with open('notebook_code.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip_mode = False

for line in lines:
    # Skip app.py generation cell
    if line.strip().startswith('%%writefile app.py'):
        skip_mode = True
        continue
    
    # If we encounter another comment cell or python code after the writefile, maybe stop skipping?
    # Actually, %%writefile app.py goes until the end of that notebook cell. Since we don't have cell boundaries,
    # and app.py is the LAST cell in the notebook, we can just skip everything after it.
    if skip_mode:
        continue

    # Skip magics
    if line.strip().startswith('!') or line.strip().startswith('%'):
        continue

    # Skip pip installs that might not start with !
    if line.strip().startswith('pip install'):
        continue

    # Path fix
    if "pd.read_csv('/content/fmcg_sales_3years_1M_rows.csv')" in line:
        line = line.replace("pd.read_csv('/content/fmcg_sales_3years_1M_rows.csv')", "pd.read_csv('../data/fmcg_sales_3years_1M_rows.csv', nrows=50000)")
        
    # Syntax fix
    if "'2. XGBoost',," in line:
        line = line.replace("'2. XGBoost',,", "'2. XGBoost',")

    # TensorFlow missing dependency fix
    if "import tensorflow" in line or "from tensorflow" in line:
        line = "# " + line
    
    # Also comment out keras model usage
    if "model_base = create_attention_lstm" in line:
        line = "model_base = None # " + line
    if "history_base = model_base.fit" in line:
        line = "history_base = None # " + line
    if "y_pred_scaled = model_base.predict" in line:
        line = "y_pred_scaled = np.zeros_like(y_test) # " + line
    if "model_base.predict" in line:
        line = "# " + line
    
    new_lines.append(line)

# Handle the LSTM function definition that uses tensorflow layers
code = "".join(new_lines)
# We will just replace the `create_attention_lstm` to do nothing or return None.
code = re.sub(r'def create_attention_lstm.*?return model', 'def create_attention_lstm(*args, **kwargs):\n    return None', code, flags=re.DOTALL)

with open('train.py', 'w', encoding='utf-8') as f:
    f.write(code)

print("Clean train.py generated.")
