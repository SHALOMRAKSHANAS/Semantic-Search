from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
import numpy as np
import faiss
from langchain_text_splitters import RecursiveCharacterTextSplitter

# STEP 1: Read PDF
reader = PdfReader("sample.pdf")

text = ""
for page in reader.pages:
    if page.extract_text():
        text += page.extract_text()

# STEP 2: Chunking
chunk_size = 300
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=chunk_size,
    chunk_overlap=50,
    length_function=len
)
chunks = text_splitter.split_text(text)

# STEP 3: Embedding model
model = SentenceTransformer("all-MiniLM-L6-v2")

# STEP 4: Create embeddings
embeddings = model.encode(chunks)

# STEP 5: Convert to numpy float32 (VERY IMPORTANT for FAISS)
embeddings = np.array(embeddings).astype("float32")

# STEP 6: Build FAISS index
dimension = embeddings.shape[1]

index = faiss.IndexFlatL2(dimension)
index.add(embeddings)

print("FAISS Index Ready!")

# STEP 7: Query loop
while True:
    question = input("\nAsk question (exit to stop): ")

    if question.lower() == "exit":
        break

    q_embedding = model.encode([question]).astype("float32")

    # Search top 1 result
    distance, indices = index.search(q_embedding, 1)

    best_index = indices[0][0]

    print("\nAnswer:")
    print(chunks[best_index])