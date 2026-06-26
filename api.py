import os
import pickle
import numpy as np
import faiss
import ollama
from typing import List
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# Import ingestion logic
from ingest_service import (
    run_ingestion, 
    get_embedding_model, 
    INDEX_PATH, 
    CHUNKS_PATH, 
    PDF_FOLDER
)

app = FastAPI(title="RAG Chatbot API")

# Resolve static directory path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(PDF_FOLDER, exist_ok=True)

# Global variables for index and chunks
index = None
chunks = []

def load_vector_db():
    global index, chunks
    if os.path.exists(INDEX_PATH) and os.path.exists(CHUNKS_PATH):
        try:
            index = faiss.read_index(INDEX_PATH)
            with open(CHUNKS_PATH, "rb") as f:
                chunks = pickle.load(f)
            print(f"[SUCCESS] Vector DB loaded successfully! {len(chunks)} chunks available.")
            return True
        except Exception as e:
            print(f"[ERROR] Error loading vector DB: {e}")
            index = None
            chunks = []
            return False
    else:
        print("[WARNING] Vector DB index files not found. Please upload PDFs and run ingestion.")
        index = None
        chunks = []
        return False

# Load DB at startup
load_vector_db()

class Question(BaseModel):
    question: str

@app.post("/upload")
async def upload_files(files: List[UploadFile] = File(...)):
    uploaded_files = []
    errors = []
    
    for file in files:
        if not file.filename.endswith(".pdf"):
            errors.append(f"{file.filename} is not a PDF file.")
            continue
            
        file_path = os.path.join(PDF_FOLDER, file.filename)
        try:
            with open(file_path, "wb") as f:
                content = await file.read()
                f.write(content)
            uploaded_files.append(file.filename)
        except Exception as e:
            errors.append(f"Failed to save {file.filename}: {str(e)}")
            
    if errors and not uploaded_files:
        raise HTTPException(status_code=400, detail={"message": "Upload failed", "errors": errors})
        
    return {
        "message": f"Successfully uploaded {len(uploaded_files)} file(s).",
        "uploaded_files": uploaded_files,
        "errors": errors
    }

@app.post("/ingest")
def trigger_ingestion():
    try:
        result = run_ingestion()
        # Hot-reload vector database in memory
        db_loaded = load_vector_db()
        result["db_loaded"] = db_loaded
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")

@app.post("/ask")
def ask_question(data: Question):
    global index, chunks
    if index is None or len(chunks) == 0:
        return {
            "answer": "No documents have been ingested yet. Please upload files and click 'Ingest Documents' in the sidebar.",
            "sources": []
        }
        
    question = data.question
    
    try:
        # Convert question to vector
        model = get_embedding_model()
        question_embedding = model.encode([question])
        question_embedding = np.array(question_embedding).astype("float32")
        
        # Normalize for cosine similarity (matches the ingestion L2 normalization)
        faiss.normalize_L2(question_embedding)
        
        # Search top 3 chunks (cap at available total)
        k = min(3, index.ntotal)
        if k == 0:
            return {
                "answer": "The database is empty. Please upload files and run ingestion.",
                "sources": []
            }
            
        distances, indices = index.search(question_embedding, k)
        
        context = ""
        sources = []
        
        for idx, dist in zip(indices[0], distances[0]):
            if idx == -1:
                continue
            chunk_text = chunks[idx]
            
            # Parse prefix filename and actual content
            if "|||" in chunk_text:
                filename, chunk_content = chunk_text.split("|||", 1)
            elif ": " in chunk_text:
                filename, chunk_content = chunk_text.split(": ", 1)
            else:
                filename = "Unknown Document"
                chunk_content = chunk_text
                
            context += chunk_content + "\n\n"
            sources.append({
                "filename": filename,
                "score": float(dist), # cosine similarity score
                "excerpt": chunk_content.strip()
            })
            
        prompt = f"""Answer the question ONLY using the provided Context.
If the context does not contain the answer, say "I cannot find the answer in the uploaded documents."

Context:
{context}

Question:
{question}

Answer:
"""
        response = ollama.chat(
            model="phi3:mini",
            messages=[{"role": "user", "content": prompt}]
        )
        answer = response["message"]["content"]
        
        return {
            "answer": answer,
            "sources": sources
        }
        
    except Exception as e:
        return {
            "answer": f"An error occurred while processing the request: {str(e)}",
            "sources": []
        }

@app.get("/status")
def get_status():
    global index, chunks
    
    # List PDFs
    pdf_files = []
    if os.path.exists(PDF_FOLDER):
        pdf_files = [f for f in os.listdir(PDF_FOLDER) if f.endswith(".pdf")]
        
    return {
        "db_loaded": index is not None,
        "total_chunks": len(chunks),
        "total_vectors": index.ntotal if index is not None else 0,
        "vector_dimension": index.d if index is not None else 384, # all-MiniLM-L6-v2 is 384
        "uploaded_files": pdf_files
    }

# Serve the static files
# Make sure to mount /static for assets
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/")
def get_index():
    index_path = os.path.join(STATIC_DIR, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return HTMLResponse("<h2>Backend ready! Please create static/index.html</h2>")