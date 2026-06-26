from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
import numpy as np
import faiss
import pickle
import os
from langchain_text_splitters import RecursiveCharacterTextSplitter

# embedding model
model = SentenceTransformer(
    "all-MiniLM-L6-v2"
)

PDF_FOLDER = "pdfs"
chunks = []

chunk_size = 600
overlap = 100

# read all PDFs
for file in os.listdir(PDF_FOLDER):

    if file.endswith(".pdf"):

        reader = PdfReader(
            os.path.join(
                PDF_FOLDER,
                file
            )
        )

        text = ""

        for page in reader.pages:
            extracted_text = (
                page.extract_text()
            )

            if extracted_text:
                text += (
                    extracted_text
                    + "\n"
                )

        # recursive character chunking
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=overlap,
            length_function=len
        )
        raw_chunks = text_splitter.split_text(text)
        file_chunks = [c for c in raw_chunks if len(c.strip()) > 50]

        # save with filename
        chunks.extend([
            f"{file}: {c}"
            for c in file_chunks
        ])

print(
    f"Created {len(chunks)} chunks"
)

# embeddings
embeddings = model.encode(
    chunks,
    show_progress_bar=True
)

embeddings = np.array(
    embeddings
).astype("float32")

# normalize for cosine similarity
faiss.normalize_L2(
    embeddings
)

dimension = embeddings.shape[1]

# FAISS index
index = faiss.IndexFlatIP(
    dimension
)

index.add(embeddings)

# save inside storage folder
os.makedirs(
    "storage",
    exist_ok=True
)

faiss.write_index(
    index,
    "storage/index.faiss"
)

with open(
    "storage/chunks.pkl",
    "wb"
) as f:

    pickle.dump(
        chunks,
        f
    )

print(
    "[SUCCESS] Better RAG DB Ready!"
)