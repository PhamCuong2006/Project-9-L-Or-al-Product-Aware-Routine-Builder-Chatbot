const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');
const responseContainer = document.getElementById('response');
const brandSelect = document.getElementById('products');
const searchResponse = document.getElementById('search-response');
const searchInput = document.getElementById('searchInput');
const selectedProductsEl = document.getElementById('selected-products');
const generateRoutineBtn = document.getElementById('generateRoutine');
let selectedProductNames = new Set();

const SYSTEM_MESSAGE = {role: 'system', content: 'You are a an expert skincare specialist and beauty advisor. You provide personalized skincare advice based on user input and skin type information. Your recommendations should be practical, effective, and tailored to individual needs. If you do not have enough information, ask relevant questions to gather more details about the user\'s skin type, concerns, and preferences before providing advice. If the query is unrelated to skincare, politely inform the user that you can only assist with skincare-related questions.'};

let messages = [SYSTEM_MESSAGE];

const STORAGE_KEY = 'chat_messages_v1';

const workerUrl = 'https://lorealchatbot-worker.phamcuong09122006.workers.dev/';

function renderSelectedProducts() {
    if (!selectedProductsEl) return;
    selectedProductsEl.innerHTML = '';
    if (selectedProductNames.size === 0) {
        const span = document.createElement('span');
        span.className = 'placeholder';
        span.textContent = 'No products selected yet.';
        selectedProductsEl.appendChild(span);
        if (generateRoutineBtn) generateRoutineBtn.disabled = true;
        return;
    }
    selectedProductNames.forEach(name => {
        const pill = document.createElement('span');
        pill.className = 'pill';
        pill.textContent = name;
        selectedProductsEl.appendChild(pill);
    });
    if (generateRoutineBtn) generateRoutineBtn.disabled = false;
}

brandSelect.addEventListener('change', async () => {
    const selectedBrand = brandSelect.value;
    searchInput.value = selectedBrand;
    if (!searchResponse) return;
    searchResponse.innerHTML = '<div class="product-list loading">Loading…</div>';

    try {
        const res = await fetch(`https://makeup-api.herokuapp.com/api/v1/products.json?brand=${encodeURIComponent(selectedBrand)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const products = await res.json();

        if (!products || products.length === 0) {
            searchResponse.innerHTML = '<div class="product-list empty">No products found for the selected brand.</div>';
            return;
        }

        const items = products.map(p => {
            const name = p.name;
            const brand = p.brand;
            const img = p.image_link;
            return `
                <div class="product-item" data-name="${name.replace(/"/g, '&quot;')}">
                    <img class="product-thumb" src="${img}" alt="${name}">
                    <div class="product-info">
                        <div class="product-meta"><small>${brand}</small></div>
                        <div class="product-title"><strong>${name}</strong></div>
                    </div>
                </div>
            `;
        }).join('');

        searchResponse.innerHTML = `<div class="product-list">${items}</div>`;
    } catch (err) {
        console.error('Product fetch failed:', err);
        searchResponse.innerHTML = '<div class="product-list error">Failed to load products. Please try again.</div>';
    }
});

function createBubble(text, role = 'assistant') {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${role}`;
    bubble.textContent = text;
    return bubble;
}

searchResponse.addEventListener('click', (e) => {
    const item = e.target.closest('.product-item');
    if (!item) return;
    const name = item.getAttribute('data-name');
    if (!name) return;
    if (item.classList.contains('selected')) {
        item.classList.remove('selected');
        selectedProductNames.delete(name);
    } else {
        item.classList.add('selected');
        selectedProductNames.add(name);
    }
    renderSelectedProducts();
});

generateRoutineBtn.addEventListener('click', async () => {
    if (selectedProductNames.size === 0) return;
    const list = Array.from(selectedProductNames);
    const prompt = `Please create a personalized skincare routine using ONLY these products (ignore any missing steps unless necessary): ${list.join(', ')}. Provide AM/PM order, usage frequency, ingredient synergy notes, and any conflicts.`;
    const userBubble = createBubble(prompt, 'user');
    responseContainer.appendChild(userBubble);
    messages.push({ role: 'user', content: prompt });

    const assistantBubble = createBubble('Generating routine...', 'assistant');
    responseContainer.appendChild(assistantBubble);
    responseContainer.scrollTop = responseContainer.scrollHeight;

    try {
        const response = await fetch(workerUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages })
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        const replyText = result.choices?.[0]?.message?.content || 'No routine generated.';
        assistantBubble.textContent = replyText;
        messages.push({ role: 'assistant', content: replyText });
        responseContainer.scrollTop = responseContainer.scrollHeight;
    } catch (err) {
        console.error('Routine generation failed:', err);
        assistantBubble.textContent = 'Failed to generate routine. Please try again.';
    }
});

renderSelectedProducts();

chatForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const userText = userInput.value.trim();
    if (!userText) return;

    const userBubble = createBubble(userText, 'user');
    responseContainer.appendChild(userBubble);
    messages.push({role: 'user', content: userText});

    
    const assistantBubble = createBubble('Thinking...', 'assistant');
    responseContainer.appendChild(assistantBubble);
    
    responseContainer.scrollTop = responseContainer.scrollHeight;

    try {
        const response = await fetch(workerUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ messages: messages })
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const result = await response.json();
        const replyText = result.choices[0].message.content;

        
        assistantBubble.textContent = replyText;
        messages.push({role: 'assistant', content: replyText});
        
        responseContainer.scrollTop = responseContainer.scrollHeight;
    } catch (error) {
        console.error('Error:', error);
        assistantBubble.textContent = 'Sorry, something went wrong. Please try again later.';
    }
    
    userInput.value = '';
});