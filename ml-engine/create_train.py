import re

with open('notebook_code.py', 'r', encoding='utf-8') as f:
    code = f.read()

# Fix path to data
code = code.replace("pd.read_csv('/content/fmcg_sales_3years_1M_rows.csv')", "pd.read_csv('../data/fmcg_sales_3years_1M_rows.csv', nrows=50000)")

# Fix syntax error
code = code.replace("'2. XGBoost',,", "'2. XGBoost',")

# Save as train.py
with open('train.py', 'w', encoding='utf-8') as f:
    f.write(code)

print("train.py created successfully with fixes and 50k rows limit.")
