import pickle

# Load chunks
with open("storage/chunks.pkl", "rb") as f:
    chunks = pickle.load(f)

print(f"Total chunks stored: {len(chunks)}")

print("\nFirst 5 chunks:\n")

for i, chunk in enumerate(chunks[:5]):
    print(f"\nChunk {i+1}")
    print(chunk[:300])
    print("-" * 50)