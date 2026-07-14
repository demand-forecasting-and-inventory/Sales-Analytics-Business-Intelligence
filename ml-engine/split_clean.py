import re

with open('train.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

train_lines = []
app_lines = []

in_app = False

for i, line in enumerate(lines):
    # Remove pip installs
    if line.strip().startswith('!pip ') or line.strip().startswith('pip '):
        continue
    
    # Handle writefile
    if line.strip().startswith('%%writefile'):
        in_app = True
        continue
    
    # Remove other magics
    if line.strip().startswith('%'):
        continue

    if in_app:
        app_lines.append(line)
    else:
        # Check for LocalTunnel or ngrok or !wget
        if line.strip().startswith('!') or 'localtunnel' in line.lower() or 'ngrok' in line.lower() or 'cloudflare tunnel' in line.lower():
            if not in_app:
                continue # we only keep them out of train.py
        
        # apply the quick fixes
        if "'2. XGBoost',," in line:
            line = line.replace("'2. XGBoost',,", "'2. XGBoost',")
            
        train_lines.append(line)

# Let's fix paths in train.py and app.py
train_content = "".join(train_lines)
train_content = train_content.replace("pd.read_csv('/content/fmcg_sales_3years_1M_rows.csv')", "pd.read_csv('../data/fmcg_sales_3years_1M_rows.csv', nrows=50000)")

app_content = "".join(app_lines)
app_content = app_content.replace("/content/", "")
app_content = app_content.replace("pd.read_csv('fmcg_sales_3years_1M_rows.csv')", "pd.read_csv('../data/fmcg_sales_3years_1M_rows.csv', nrows=50000)")

with open('train_clean.py', 'w', encoding='utf-8') as f:
    f.write(train_content)

with open('app.py', 'w', encoding='utf-8') as f:
    f.write(app_content)

print("Split completed.")
