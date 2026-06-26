// DOM Elements Selection
const uploadZone = document.getElementById('upload-zone');
const fileInput = document.getElementById('file-input');
const fileList = document.getElementById('file-list');
const btnIngest = document.getElementById('btn-ingest');
const uploadProgress = document.getElementById('upload-progress');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const ingestStatusMsg = document.getElementById('ingest-status-msg');

const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');

const messagesContainer = document.getElementById('messages-container');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const btnSend = document.getElementById('btn-send');

const advisorForm = document.getElementById('advisor-form');
const btnShowDbAdvisor = document.getElementById('btn-show-db-advisor');
const advisorModal = document.getElementById('advisor-modal');
const modalBackdrop = document.getElementById('modal-backdrop');
const btnCloseModal = document.getElementById('btn-close-modal');
const modalBody = document.getElementById('modal-body');

// Database Details for Recommender
const DB_METADATA = {
    faiss: {
        name: "FAISS (Facebook AI Similarity Search)",
        icon: "cpu",
        desc: "A highly optimized library for fast, in-memory dense vector searches, developed by Meta AI.",
        pros: ["Ultra-low search latency", "Zero hosting infrastructure needed", "Integrates perfectly with NumPy"],
        cons: ["No real-time dynamic CRUD (must re-save entire index)", "In-memory only (limited by RAM size)", "No metadata filtering support natively"],
        latency: "Microseconds (Fastest)",
        scalability: "Local / Up to millions of vectors (RAM bound)",
        ops: "Batch Ingestion / Read Heavy",
        licensing: "Open-source (MIT)"
    },
    chromadb: {
        name: "ChromaDB",
        icon: "database",
        desc: "An open-source AI-native vector database designed to make it simple to store and search embeddings.",
        pros: ["Very simple to set up (Python `pip install`)", "Built-in metadata filtering", "Excellent for prototypes and lightweight apps"],
        cons: ["Not optimized for very large enterprise datasets", "Lacks advanced horizontal clustering capabilities"],
        latency: "Milliseconds (Fast)",
        scalability: "Small to Medium (< 1 million vectors)",
        ops: "Supports dynamic read/write CRUD",
        licensing: "Open-source (Apache 2.0)"
    },
    qdrant: {
        name: "Qdrant",
        icon: "sparkles",
        desc: "A production-grade vector similarity search engine with an advanced JSON metadata filtering API, written in Rust.",
        pros: ["Fast performance with real-time updates", "Extremely rich metadata filtering and payload storage", "Supports clustering and cloud-native scaling"],
        cons: ["Requires hosting a standalone service (Docker/Qdrant Cloud)", "Configuring indexing parameters can be complex"],
        latency: "Milliseconds (Very Fast)",
        scalability: "High (Scaling horizontally to billions)",
        ops: "Real-time updates / Full CRUD",
        licensing: "Open-source (Apache 2.0)"
    },
    pinecone: {
        name: "Pinecone",
        icon: "cloud",
        desc: "A fully managed, serverless cloud vector database. Designed for absolute ease of operation.",
        pros: ["Zero-ops database management", "Highly scalable with serverless scaling options", "Instant real-time data sync"],
        cons: ["Proprietary closed-source", "No offline or local-only mode", "Potential network latency overhead"],
        latency: "Milliseconds + Network overhead",
        scalability: "Infinite (Managed cloud serverless)",
        ops: "Real-time updates / Full CRUD",
        licensing: "Commercial SaaS"
    },
    pgvector: {
        name: "pgvector (PostgreSQL)",
        icon: "database",
        desc: "An open-source extension for PostgreSQL that enables vector storage and similarity searches.",
        pros: ["Leverages existing relational databases", "Keep transactions, metadata, and vectors in one system", "Saves infrastructure overhead"],
        cons: ["Slower index build times", "Not as fast as dedicated vector engines at massive scale"],
        latency: "Milliseconds (Good)",
        scalability: "Depends on PG setup (Good up to 5-10M)",
        ops: "Real-time updates / SQL integration",
        licensing: "Open-source (PostgreSQL License)"
    },
    milvus: {
        name: "Milvus",
        icon: "layers",
        desc: "An enterprise-ready distributed vector database built for massive similarity searches.",
        pros: ["Highly distributed architecture", "Optimized for billions of vectors", "Robust high-availability configurations"],
        cons: ["Extremely complex to deploy (requires Kubernetes)", "Significant resource overhead for small applications"],
        latency: "Milliseconds (Scales under heavy load)",
        scalability: "Unbounded (Distributed enterprise-grade)",
        ops: "Real-time updates / Full CRUD",
        licensing: "Open-source (Apache 2.0)"
    }
};

// Initialize Application
window.addEventListener('DOMContentLoaded', () => {
    checkBackendStatus();
    lucide.createIcons();
    
    // Auto-update recommendations on change
    advisorForm.addEventListener('submit', (e) => {
        e.preventDefault();
        generateRecommendation();
    });
});

// Check Backend Status & Fetch List of PDFs
async function checkBackendStatus() {
    statusDot.className = 'status-dot loading';
    statusText.textContent = 'Connecting...';
    
    try {
        const response = await fetch('/status');
        if (response.ok) {
            const data = await response.json();
            
            // Update connection state
            statusDot.className = 'status-dot online';
            statusText.textContent = data.db_loaded 
                ? `Ready (${data.total_chunks} chunks indexed)` 
                : 'Ready (No index loaded)';
                
            // Enable/Disable chat input based on loaded chunks
            if (data.total_chunks > 0) {
                chatInput.disabled = false;
                chatInput.placeholder = "Ask a question about the ingested PDFs...";
                btnSend.disabled = false;
            } else {
                chatInput.disabled = true;
                chatInput.placeholder = "Please upload and ingest PDFs to start chat.";
                btnSend.disabled = true;
            }
            
            // Render file list
            renderFileList(data.uploaded_files);
        } else {
            throw new Error('Backend responded with error');
        }
    } catch (error) {
        statusDot.className = 'status-dot offline';
        statusText.textContent = 'Server Offline';
        chatInput.disabled = true;
        btnSend.disabled = true;
    }
}

// Render Files list in Document Center
function renderFileList(files) {
    fileList.innerHTML = '';
    if (!files || files.length === 0) {
        fileList.innerHTML = '<li class="empty-list-msg">No documents uploaded yet</li>';
        return;
    }
    
    files.forEach(file => {
        const li = document.createElement('li');
        li.innerHTML = `<i data-lucide="file"></i> <span title="${file}">${file}</span>`;
        fileList.appendChild(li);
    });
    lucide.createIcons();
}

// Drag & Drop Upload Handlers
uploadZone.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
        handleUpload(fileInput.files);
    }
});

uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});

uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('dragover');
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
        handleUpload(e.dataTransfer.files);
    }
});

// Upload Files via Endpoint
async function handleUpload(files) {
    const formData = new FormData();
    let hasPdf = false;
    
    for (let i = 0; i < files.length; i++) {
        if (files[i].name.endsWith('.pdf')) {
            formData.append('files', files[i]);
            hasPdf = true;
        }
    }
    
    if (!hasPdf) {
        alert('Please select PDF files only.');
        return;
    }
    
    // UI Progress Reset
    uploadProgress.style.display = 'block';
    progressBar.style.width = '0%';
    progressText.textContent = 'Uploading...';
    
    try {
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        if (response.ok) {
            progressBar.style.width = '100%';
            progressText.textContent = 'Upload Complete!';
            setTimeout(() => {
                uploadProgress.style.display = 'none';
            }, 2000);
            
            // Check status to refresh list
            await checkBackendStatus();
        } else {
            const errData = await response.json();
            alert(`Upload failed: ${errData.detail.errors.join(', ')}`);
            uploadProgress.style.display = 'none';
        }
    } catch (err) {
        console.error('Upload error:', err);
        alert('Failed to upload files. Connect to backend.');
        uploadProgress.style.display = 'none';
    }
}

// Ingest Files Trigger
btnIngest.addEventListener('click', async () => {
    btnIngest.disabled = true;
    const originalContent = btnIngest.innerHTML;
    btnIngest.innerHTML = '<i data-lucide="loader" class="animate-spin"></i><span>Ingesting...</span>';
    lucide.createIcons();
    
    ingestStatusMsg.className = 'ingest-status-msg';
    ingestStatusMsg.textContent = '';
    
    try {
        const response = await fetch('/ingest', {
            method: 'POST'
        });
        
        if (response.ok) {
            const data = await response.json();
            ingestStatusMsg.className = 'ingest-status-msg success';
            ingestStatusMsg.textContent = data.message;
            
            // Reload status to populate chat
            await checkBackendStatus();
        } else {
            const errData = await response.json();
            ingestStatusMsg.className = 'ingest-status-msg error';
            ingestStatusMsg.textContent = `Ingestion error: ${errData.detail}`;
        }
    } catch (err) {
        ingestStatusMsg.className = 'ingest-status-msg error';
        ingestStatusMsg.textContent = 'Network communication error.';
    } finally {
        btnIngest.innerHTML = originalContent;
        btnIngest.disabled = false;
        lucide.createIcons();
    }
});

// Chat Question Submit Handler
chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const question = chatInput.value.trim();
    if (!question) return;
    
    // Add user message bubble
    appendMessage(question, 'user');
    chatInput.value = '';
    
    // Disable inputs while thinking
    chatInput.disabled = true;
    btnSend.disabled = true;
    
    // Show bot typing bubble
    const typingBubble = appendTypingIndicator();
    
    try {
        const response = await fetch('/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question })
        });
        
        // Remove typing indicator
        typingBubble.remove();
        
        if (response.ok) {
            const data = await response.json();
            appendMessage(data.answer, 'bot', data.sources);
        } else {
            appendMessage("Server returned an error. Check server logs.", 'bot');
        }
    } catch (err) {
        typingBubble.remove();
        appendMessage("Failed to communicate with API server.", 'bot');
    } finally {
        chatInput.disabled = false;
        btnSend.disabled = false;
        chatInput.focus();
    }
});

// Helper to Append Messages to UI
function appendMessage(text, sender, sources = []) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const avatar = sender === 'user' ? 'user' : 'bot';
    
    // Parse formatting / paragraph tags
    const formattedText = text.replace(/\n/g, '<br>');
    
    let sourcesHTML = '';
    if (sources && sources.length > 0) {
        sourcesHTML = `
            <div class="citations-wrapper">
                <div class="citations-header">
                    <i data-lucide="bookmark"></i>
                    <span>Retrieved Context (${sources.length})</span>
                </div>
                <div class="citations-list">
        `;
        
        sources.forEach((src, idx) => {
            const safeText = src.excerpt.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
            sourcesHTML += `
                <div class="citation-card" onclick="toggleCitationExcerpt(this)">
                    <div class="citation-meta">
                        <span class="citation-file">${src.filename}</span>
                        <span class="citation-score">${Math.round(src.score * 100)}% Match</span>
                    </div>
                    <div class="citation-preview">${src.excerpt.substring(0, 75)}...</div>
                    <div class="citation-details" style="display: none;">
                        ${src.excerpt}
                    </div>
                </div>
            `;
        });
        
        sourcesHTML += `
                </div>
            </div>
        `;
    }
    
    messageDiv.innerHTML = `
        <div class="msg-avatar"><i data-lucide="${avatar}"></i></div>
        <div class="msg-content">
            <div class="msg-bubble">${formattedText}</div>
            ${sourcesHTML}
        </div>
    `;
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    lucide.createIcons();
}

// Append Typing Indicator Bubble
function appendTypingIndicator() {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot-message';
    messageDiv.innerHTML = `
        <div class="msg-avatar"><i data-lucide="bot"></i></div>
        <div class="msg-content">
            <div class="msg-bubble">
                <div class="typing-indicator">
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                </div>
            </div>
        </div>
    `;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    lucide.createIcons();
    return messageDiv;
}

// Toggle Collapsible Citation Excerpt
window.toggleCitationExcerpt = function(cardElement) {
    const details = cardElement.querySelector('.citation-details');
    const isHidden = details.style.display === 'none';
    details.style.display = isHidden ? 'block' : 'none';
};

// Modal Operations
btnShowDbAdvisor.addEventListener('click', () => {
    // Generate recommendation with default form values on show
    generateRecommendation();
    advisorModal.classList.add('active');
});

const closeModal = () => advisorModal.classList.remove('active');
btnCloseModal.addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', closeModal);

// Advisor Algorithm & Recommendation Logic
function generateRecommendation() {
    const scale = document.getElementById('adv-scale').value;
    const env = document.getElementById('adv-env').value;
    const ops = document.getElementById('adv-ops').value;
    const features = document.getElementById('adv-features').value;
    
    let recommendedKey = "qdrant"; // Default robust solution
    
    // 1. Force pgvector if specifically requested Postgres integration
    if (features === "postgres") {
        recommendedKey = "pgvector";
    }
    // 2. Local-only environments
    else if (env === "local") {
        if (scale === "small" && ops === "read-heavy") {
            recommendedKey = "faiss"; // Current user database
        } else {
            recommendedKey = "chromadb";
        }
    }
    // 3. Managed SaaS environments
    else if (env === "managed") {
        recommendedKey = "pinecone";
    }
    // 4. Large enterprise-scale datasets
    else if (scale === "large") {
        recommendedKey = "milvus";
    }
    // 5. Default self-hosted cloud service (high performance CRUD)
    else {
        recommendedKey = "qdrant";
    }
    
    renderAdvisorResults(recommendedKey);
    advisorModal.classList.add('active');
}

// Render Results inside the Modal
function renderAdvisorResults(recommendedKey) {
    const rec = DB_METADATA[recommendedKey];
    
    // Bullets for pros and cons
    const prosHTML = rec.pros.map(p => `<li><i data-lucide="check" style="color:#4ade80; width:14px; height:14px;"></i>${p}</li>`).join('');
    const consHTML = rec.cons.map(c => `<li><i data-lucide="x" style="color:#f87171; width:14px; height:14px;"></i>${c}</li>`).join('');
    
    // Build Matrix Rows
    let matrixRowsHTML = '';
    Object.keys(DB_METADATA).forEach(key => {
        const db = DB_METADATA[key];
        const isRec = key === recommendedKey;
        matrixRowsHTML += `
            <tr class="${isRec ? 'highlighted' : ''}">
                <td>
                    <strong>${db.name.split(' (')[0]}</strong>
                    ${isRec ? '<span class="badge-recommended">Match</span>' : ''}
                </td>
                <td>${db.latency}</td>
                <td>${db.scalability}</td>
                <td>${db.ops}</td>
                <td>${db.licensing}</td>
            </tr>
        `;
    });

    modalBody.innerHTML = `
        <div class="recommendation-banner">
            <div class="recommendation-badge-container">
                <i data-lucide="${rec.icon}"></i>
            </div>
            <div class="recommendation-desc">
                <h3>Recommended Database: ${rec.name}</h3>
                <p>${rec.desc}</p>
            </div>
        </div>
        
        <div class="db-pros-cons">
            <div class="pros-list">
                <h4>Strengths / Pros</h4>
                <ul>${prosHTML}</ul>
            </div>
            <div class="cons-list">
                <h4>Limitations / Cons</h4>
                <ul>${consHTML}</ul>
            </div>
        </div>
        
        <div class="comparison-section">
            <h3 class="matrix-title">Vector Database Matrix Comparison</h3>
            <div class="matrix-table-container">
                <table class="matrix-table">
                    <thead>
                        <tr>
                            <th>Database Name</th>
                            <th>Search Latency</th>
                            <th>Target Scale</th>
                            <th>Update Style</th>
                            <th>Licensing</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${matrixRowsHTML}
                    </tbody>
                </table>
            </div>
        </div>
    `;
    lucide.createIcons();
}
