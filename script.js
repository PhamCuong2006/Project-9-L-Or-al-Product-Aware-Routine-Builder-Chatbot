const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');
const responseContainer = document.getElementById('response');

const SYSTEM_MESSAGE = {role: 'system', content: 'You are a an expert skincare specialist and beauty advisor. You provide personalized skincare advice based on user input and skin type information. Your recommendations should be practical, effective, and tailored to individual needs. If you do not have enough information, ask relevant questions to gather more details about the user\'s skin type, concerns, and preferences before providing advice. If the query is unrelated to skincare, politely inform the user that you can only assist with skincare-related questions.'};

let messages = [SYSTEM_MESSAGE];

const STORAGE_KEY = 'chat_messages_v1';

const workerUrl = 'https://lorealchatbot-worker.phamcuong09122006.workers.dev/';


function createBubble(text, role = 'assistant') {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${role}`;
    bubble.textContent = text;
    return bubble;
}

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