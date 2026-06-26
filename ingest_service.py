import os
import pickle
import numpy as np
import faiss
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
from langchain_text_splitters import RecursiveCharacterTextSplitter

# Resolve paths relative to this file
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PDF_FOLDER = os.path.join(BASE_DIR, "pdfs")
STORAGE_DIR = os.path.join(BASE_DIR, "storage")
INDEX_PATH = os.path.join(STORAGE_DIR, "index.faiss")
CHUNKS_PATH = os.path.join(STORAGE_DIR, "chunks.pkl")

# Keep the embedding model global or initialize it on demand
_model = None

def get_embedding_model():
    global _model
    if _model is None:
        _model = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")
    return _model

def run_ingestion():
    os.makedirs(PDF_FOLDER, exist_ok=True)
    os.makedirs(STORAGE_DIR, exist_ok=True)
    
    chunks = []
    chunk_size = 600
    overlap = 100
    
    pdf_files = [f for f in os.listdir(PDF_FOLDER) if f.endswith(".pdf")]
    if not pdf_files:
        return {
            "status": "success", 
            "message": "No PDF files found to ingest. Please upload some PDFs first.", 
            "chunks_created": 0,
            "files_ingested": []
        }
        
    for file in pdf_files:
        pdf_path = os.path.join(PDF_FOLDER, file)
        try:
            reader = PdfReader(pdf_path)
            text = ""
            for page in reader.pages:
                extracted_text = page.extract_text()
                if extracted_text:
                    text += extracted_text + "\n"
            
            # recursive character chunking
            text_splitter = RecursiveCharacterTextSplitter(
                chunk_size=chunk_size,
                chunk_overlap=overlap,
                length_function=len
            )
            raw_chunks = text_splitter.split_text(text)
            file_chunks = [c for c in raw_chunks if len(c.strip()) > 50]
            
            # prefix with filename using '|||' to separate filename from text chunk
            chunks.extend([f"{file}|||{c}" for c in file_chunks])
        except Exception as e:
            print(f"Error reading {file}: {e}")
            
    if not chunks:
        return {
            "status": "success", 
            "message": "No text content could be extracted from the PDF files.", 
            "chunks_created": 0,
            "files_ingested": pdf_files
        }
        
    # Get model and embed
    model = get_embedding_model()
    embeddings = model.encode(chunks, show_progress_bar=False)
    embeddings = np.array(embeddings).astype("float32")
    
    # Normalize for cosine similarity (IndexFlatIP matches cosine similarity on normalized vectors)
    faiss.normalize_L2(embeddings)
    
    dimension = embeddings.shape[1]
    index = faiss.IndexFlatIP(dimension)
    index.add(embeddings)
    
    # Save index and chunks
    faiss.write_index(index, INDEX_PATH)
    with open(CHUNKS_PATH, "wb") as f:
        pickle.dump(chunks, f)
        
    return {
        "status": "success",
        "message": f"Successfully ingested {len(pdf_files)} PDF(s) into {len(chunks)} chunks.",
        "chunks_created": len(chunks),
        "files_ingested": pdf_files
    }
