# NeuroShield: AI-Powered Sales Analytics & Inventory Intelligence

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![AI](https://img.shields.io/badge/AI-000000?style=for-the-badge&logo=artificial-intelligence&logoColor=white)
![Machine Learning](https://img.shields.io/badge/Machine_Learning-FF9900?style=for-the-badge&logo=scikit-learn&logoColor=white)

## Executive Summary

**NeuroShield** is an enterprise-grade AI platform designed to revolutionize sales analytics and inventory intelligence. By combining advanced Machine Learning techniques like LSTM Forecasting, XGBoost models, and dynamic pricing strategies with state-of-the-art Generative AI Marketing powered by RAG (Retrieval-Augmented Generation), NeuroShield provides actionable insights and intelligent automation for modern retail and e-commerce ecosystems.

### Key Value Propositions
- **LSTM & XGBoost Forecasting:** Accurately predict future demand and trends based on historical data.
- **Dynamic Pricing:** Optimize pricing strategies in real-time to maximize revenue and competitiveness.
- **Generative AI Marketing:** Craft targeted, compelling marketing campaigns automatically using RAG integration and Groq.
- **Comprehensive Analytics:** Understand complex sales data through intuitive, data-driven dashboards.

## Project Architecture & Folder Structure

NeuroShield is built with a decoupled architecture, separating the heavy machine learning computations from the interactive Node.js backend and dashboard.

```text
.
├── dashboard/        # Node.js Backend & Interactive Frontend Dashboard
├── data/             # Datasets, processed data, and ML outputs (ignored in version control)
├── ml-engine/        # Python Machine Learning Engine (Streamlit app, Training Scripts, Notebooks)
├── .gitignore        # Git ignore configurations
├── requirements.txt  # Python dependencies for the ML Engine
└── README.md         # Project documentation
```

## Getting Started / Setup Instructions

Follow these steps to run both the Python ML engine and the Node.js backend.

### 1. Setup the Python ML Engine

The Machine Learning engine processes data, trains models, and serves forecasts via a Streamlit application.

**Prerequisites:** Python 3.8+

```bash
# Navigate to the root directory
cd "final project depi"

# (Optional but recommended) Create and activate a virtual environment
python -m venv venv
source venv/bin/activate  # On Windows use: venv\Scripts\activate

# Install the required dependencies
pip install -r requirements.txt

# Navigate to the ml-engine directory
cd ml-engine

# Run the Streamlit ML App
streamlit run app.py
```

### 2. Setup the Node.js Dashboard

The Node.js backend provides the web interface and API endpoints for interacting with the analytics and insights.

**Prerequisites:** Node.js (v14+ recommended)

```bash
# Open a new terminal and navigate to the dashboard directory
cd "final project depi/dashboard"

# Install Node.js dependencies
npm install

# Start the Node.js server
npm start
```

*Note: Ensure your `.env` files are properly configured with any necessary API keys (like Groq) and database connection strings before starting the applications.*
