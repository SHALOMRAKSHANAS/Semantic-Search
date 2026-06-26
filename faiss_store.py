import faiss
import numpy as np

INDEX_PATH = "faiss.index"

index = None
chunks = []


def save_index(index):
    faiss.write_index(index, INDEX_PATH)


def load_index():
    global index
    index = faiss.read_index(INDEX_PATH)
    return index