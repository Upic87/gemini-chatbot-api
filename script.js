document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const chatMessages = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input');
    const chatForm = document.getElementById('chat-form');
    const settingsModal = document.getElementById('settings-modal');
    const apiKeyInput = document.getElementById('api-key-input');
    const saveSettingsBtn = document.getElementById('save-settings-btn');

    // State
    const API_KEY_STORAGE_KEY = 'gemini_api_key';
    let apiKey = localStorage.getItem(API_KEY_STORAGE_KEY) || '';
    let isTyping = false;
    let chatHistory = [];

    // System Prompt
    const systemInstruction = `Kamu adalah Assistant bernama Gemini AI.
Gaya bahasamu ceria, ramah, dan sangat membantu. Gunakan bahasa Indonesia.
Format balasanmu menggunakan teks biasa (atau markdown sederhana).`;

    // Initialize API Key Modal if missing
    if (!apiKey) {
        settingsModal.classList.remove('hidden');
    }

    // Settings logic
    saveSettingsBtn.addEventListener('click', () => {
        const key = apiKeyInput.value.trim();
        if (key) {
            apiKey = key;
            localStorage.setItem(API_KEY_STORAGE_KEY, apiKey);
            settingsModal.classList.add('hidden');
        } else {
            alert('Mohon masukkan API Key yang valid.');
        }
    });

    // Form logic
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        sendMessage();
    });

    async function sendMessage() {
        if (isTyping) return;
        const text = chatInput.value.trim();
        if (!text) return;

        if (!apiKey) {
            settingsModal.classList.remove('hidden');
            return;
        }

        // Add user message to UI
        appendMessage('user', text);
        chatInput.value = '';

        // Add to history
        chatHistory.push({
            role: "user",
            parts: [{ text: text }]
        });

        showTypingIndicator();
        isTyping = true;

        try {
            const response = await callGeminiAPI(text);
            removeTypingIndicator();

            if (response && response.candidates && response.candidates.length > 0) {
                const botReply = response.candidates[0].content.parts[0].text;
                appendMessage('bot', botReply);
                chatHistory.push({
                    role: "model",
                    parts: [{ text: botReply }]
                });
            } else {
                appendMessage('bot', "Maaf, saya tidak bisa memproses tanggapan tersebut.");
            }
        } catch (error) {
            removeTypingIndicator();
            const msg = error.message;
            if (msg.toLowerCase().includes("high demand") || msg.toLowerCase().includes("503")) {
                appendMessage('bot', `**Sedang Sibuk:** Server penuh (High Demand). Coba kirim ulang.`);
            } else {
                appendMessage('bot', `**Error:** ${msg}`);
            }
        } finally {
            isTyping = false;
        }
    }

    function appendMessage(role, text) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';

        if (role === 'bot') {
            contentDiv.innerHTML = marked.parse(text);
        } else {
            contentDiv.textContent = text;
        }

        messageDiv.appendChild(contentDiv);
        chatMessages.appendChild(messageDiv);
        scrollToBottom();
    }

    function showTypingIndicator() {
        const indicator = document.createElement('div');
        indicator.className = 'typing-indicator';
        indicator.id = 'typing-indicator';

        indicator.appendChild(document.createElement('div')).className = 'dot';
        indicator.appendChild(document.createElement('div')).className = 'dot';
        indicator.appendChild(document.createElement('div')).className = 'dot';

        chatMessages.appendChild(indicator);
        scrollToBottom();
    }

    function removeTypingIndicator() {
        const doc = document.getElementById('typing-indicator');
        if (doc) doc.remove();
    }

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    let activeModelName = null;
    async function getAvailableModel() {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        if (!res.ok) {
            const err = await res.json();
            if (err.error?.message?.toLowerCase().includes("api key not valid")) {
                localStorage.removeItem(API_KEY_STORAGE_KEY);
                apiKey = "";
                settingsModal.classList.remove("hidden");
            }
            throw new Error(err.error?.message || "Failed to list models");
        }
        const data = await res.json();
        for (const m of data.models) {
            if (m.name.includes("gemini-1.5-flash") && m.supportedGenerationMethods.includes("generateContent")) return m.name;
        }
        for (const m of data.models) {
            if (m.name.includes("gemini") && m.supportedGenerationMethods.includes("generateContent")) return m.name;
        }
        throw new Error("No API Model found.");
    }

    async function callGeminiAPI(prompt, retryCount = 0) {
        if (!activeModelName) {
            activeModelName = await getAvailableModel();
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/${activeModelName}:generateContent?key=${apiKey}`;

        const effectiveHistory = [
            { role: "user", parts: [{ text: "SYSTEM INSTRUCTION: " + systemInstruction }] },
            { role: "model", parts: [{ text: "Baik, dimengerti." }] },
            ...chatHistory
        ];

        const payload = {
            contents: effectiveHistory,
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1000,
            }
        };

        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errorData = await res.json();
            const errMsg = errorData.error?.message || 'API Error';

            if ((res.status === 503 || errMsg.toLowerCase().includes("high demand") || errMsg.toLowerCase().includes("temporarily")) && retryCount < 3) {
                await new Promise(r => setTimeout(r, 3000));
                return callGeminiAPI(prompt, retryCount + 1);
            }
            throw new Error(errMsg);
        }

        return await res.json();
    }
});
