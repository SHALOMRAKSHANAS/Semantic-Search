# Semantic Search using Retrieval-Augmented Generation (RAG)

## Overview

Semantic Search using Retrieval-Augmented Generation (RAG) is a document question-answering application that enables users to upload PDF documents and ask questions in natural language. The system retrieves the most relevant information from the uploaded documents using semantic similarity search and generates accurate responses with a local Large Language Model.

The project is built using FastAPI, LangChain, Sentence Transformers, FAISS, and Ollama.

---

## Features

- Upload one or more PDF documents
- Extract text from PDF files
- Recursive text chunking using LangChain
- Generate embeddings using Sentence Transformers
- Store embeddings in FAISS Vector Database
- Semantic similarity search
- Retrieval-Augmented Generation (RAG)
- Local Large Language Model using Ollama (Phi-3 Mini)
- FastAPI REST API
- Simple web interface for document-based question answering

---

## Technologies Used

- Python
- FastAPI
- LangChain
- Sentence Transformers
- FAISS
- PyPDF
- Ollama
- Phi-3 Mini
- HTML
- CSS
- JavaScript

---

## Project Structure

```text
semantic-search/
│
├── api.py
├── ingest.py
├── ingest_service.py
├── main.py
├── requirements.txt
├── README.md
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── pdfs/
│
├── storage/
│   ├── index.faiss
│   └── chunks.pkl
│
└── venv/
```

---

## Installation

### Clone the Repository

```bash
git clone https://github.com/SHALOMRAKSHANAS/Semantic-Search.git
cd Semantic-Search
```

### Create a Virtual Environment

```bash
python -m venv venv
```

### Activate the Virtual Environment

**Windows**

```bash
venv\Scripts\activate
```

**Linux / macOS**

```bash
source venv/bin/activate
```

### Install Dependencies

```bash
pip install -r requirements.txt
```

---

## Install Ollama

Download Ollama from:

https://ollama.com/download

Pull the Phi-3 Mini model:

```bash
ollama pull phi3:mini
```

Start the Ollama server:

```bash
ollama serve
```

---

## Running the Application

### Start the Backend

```bash
uvicorn api:app --reload
```

The backend will run at:

```
http://127.0.0.1:8000
```

### Start the Frontend

```bash
cd frontend
python -m http.server 5500
```

Open your browser and visit:

```
http://localhost:5500
```

---

## Project Workflow

1. Upload one or more PDF documents.
2. Extract text from the uploaded PDFs using PyPDF.
3. Split the extracted text into overlapping chunks using RecursiveCharacterTextSplitter.
4. Generate vector embeddings using Sentence Transformers.
5. Store the embeddings in the FAISS vector database.
6. Convert the user's question into an embedding.
7. Retrieve the most relevant document chunks using semantic similarity search.
8. Pass the retrieved context and the user query to the Phi-3 Mini model through Ollama.
9. Display the generated answer to the user.

---

## Architecture

```text
PDF Upload
      │
      ▼
Text Extraction (PyPDF)
      │
      ▼
Recursive Chunking
      │
      ▼
Sentence Transformers
      │
      ▼
Embeddings
      │
      ▼
FAISS Vector Database
      │
User Question
      │
      ▼
Question Embedding
      │
      ▼
Semantic Search
      │
      ▼
Relevant Chunks
      │
      ▼
Phi-3 Mini (Ollama)
      │
      ▼
Generated Answer
```

---

## Future Enhancements

- Support additional document formats (DOCX, TXT)
- Streaming responses
- Conversation history
- Metadata-based filtering
- Integration with cloud vector databases such as Pinecone or Qdrant
- User authentication and document management

---

## Author

**Shalom Rakshana S**

GitHub: https://github.com/SHALOMRAKSHANAS

---

## License

This project was developed for educational and learning purposes.
