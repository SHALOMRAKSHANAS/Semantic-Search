import faiss

# Load FAISS index
index = faiss.read_index(
    "./storage/index.faiss"
)

print("FAISS DB Loaded!")

print("\nTotal vectors stored:")
print(index.ntotal)

print("\nVector dimension:")
print(index.d)