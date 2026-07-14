# NeuroShield Generative AI & RAG Architecture Map

This document outlines the exact locations and implementation details of the Generative AI and Retrieval-Augmented Generation (RAG) components within the NeuroShield project following the enterprise structural refactoring.

## 1. LLM Initialization and API Calls

The Large Language Model (Llama 3.3-70B via the Groq API) is initialized independently in both the Node.js backend and the Python ML Engine.

*   **Node.js Backend**:
    *   **File Path**: `/dashboard/src/services/llmService.js`
    *   **Logic**: The `GroqService` class retrieves the API key from the `.env` file (`process.env.GROQ_API_KEY`). It communicates directly with Groq using native `fetch` POST requests inside the `_callGroq(messages, tools)` function.
*   **Python ML Engine (Streamlit)**:
    *   **File Path**: `/ml-engine/app.py`
    *   **Logic**: Uses the official `groq` Python package. The client is initialized in the `get_groq_client()` function (around line 512) using `st.secrets["GROQ_API_KEY"]`.

## 2. Prompt Engineering and Text-to-SQL Logic

The core logic for converting natural language to SQL queries resides entirely in the Node.js backend.

*   **File Path**: `/dashboard/src/services/llmService.js`
*   **Key Function**: `_handleTextToSql(message, history)`
*   **Prompts Used**:
    1.  **`sqlPrompt`**: Instructs the AI to act as a SQL expert. It strictly injects the database schema (`this.customContext`) and the user's question to generate raw SQL without markdown.
    2.  **`nlpPrompt`**: Instructs the AI to act as a Data Analyst. It takes the JSON output of the executed SQL query and formulates a human-readable, professional response.

## 3. The RAG (Retrieval-Augmented Generation) Flow

NeuroShield utilizes a **Text-to-SQL RAG** architecture, bypassing traditional vector embeddings in favor of deterministic SQL data retrieval. This entire pipeline is orchestrated in `/dashboard/src/services/llmService.js`.

1.  **Retrieval Setup (`analyzeCSV`)**: When a CSV is uploaded, the `analyzeCSV(csvText)` function infers data types and creates an in-memory `sqlite3` database table. It then generates a precise schema definition and stores it in memory (`this.customContext`).
2.  **Augmentation (`_handleTextToSql` Step A & C)**: 
    *   *First Augmentation*: The LLM's `sqlPrompt` is augmented with the database schema context.
    *   *Data Retrieval*: The generated SQL is executed locally against the `sqlite3` database via the `_query(generatedSql)` helper.
    *   *Second Augmentation*: The retrieved exact data (`queryResults`) is injected into the `nlpPrompt`.
3.  **Generation (`_callGroq`)**: The Groq API is called with the heavily augmented `nlpPrompt` to generate the final, highly accurate natural language response, ensuring no hallucinations regarding the dataset.

## 4. Backend to Python AI Logic Communication

*   **For LLM Operations**: The Node.js backend **does not** route LLM requests through the Python ML engine. It acts as an autonomous microservice, communicating directly with the Groq API via `llmService.js` to ensure low latency for dashboard users.
*   **For ML Predictions**: Communication happens via a shared data layer. The Python ML scripts (in `/ml-engine`) generate forecasts and anomaly data, saving them as CSVs to the `/data` folder (e.g., `ml_predictions (1).csv`, `attention_lstm_predictions.csv`). The Node backend then retrieves these pre-computed AI insights into memory via `/dashboard/src/services/dataService.js` to serve them to the UI.