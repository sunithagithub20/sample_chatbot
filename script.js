document.addEventListener('DOMContentLoaded', () => {
    const chatHistory = document.getElementById('chat-history');
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = themeToggle.querySelector('i');

    // Bot Avatar URL reused
    const botAvatarSrc = "https://api.dicebear.com/7.x/bottts/svg?seed=Felix&backgroundColor=b6e3f4";

    // --- Theme Management ---
    // Check local storage or system preference
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const savedTheme = localStorage.getItem('theme');

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.body.setAttribute('data-theme', 'dark');
        themeIcon.className = 'fas fa-sun';
    }

    themeToggle.addEventListener('click', () => {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        if (isDark) {
            document.body.removeAttribute('data-theme');
            themeIcon.className = 'fas fa-moon';
            localStorage.setItem('theme', 'light');
        } else {
            document.body.setAttribute('data-theme', 'dark');
            themeIcon.className = 'fas fa-sun';
            localStorage.setItem('theme', 'dark');
        }
    });

    // --- Chat Logic ---

    // Helper to format current time
    const getFormattedTime = () => {
        const now = new Date();
        return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    // Helper to scroll to bottom
    const scrollToBottom = () => {
        chatHistory.scrollTop = chatHistory.scrollHeight;
    };

    // Append a user message to the UI
    const appendUserMessage = (text) => {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message user-message';

        msgDiv.innerHTML = `
            <div class="msg-content">
                <p>${escapeHTML(text)}</p>
                <span class="timestamp">${getFormattedTime()}</span>
            </div>
        `;

        chatHistory.appendChild(msgDiv);
        scrollToBottom();
    };

    // Show typing indicator
    const showTypingIndicator = () => {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot-message typing-msg';
        typingDiv.id = 'active-typing';

        typingDiv.innerHTML = `
            <img src="${botAvatarSrc}" alt="Bot" class="msg-avatar">
            <div class="msg-content">
                <div class="typing-indicator">
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                </div>
            </div>
        `;

        chatHistory.appendChild(typingDiv);
        scrollToBottom();
        return typingDiv;
    };

    // Append bot message to UI (replaces typing indicator if provided)
    const appendBotMessage = (text, typingElement) => {
        if (typingElement && typingElement.parentNode) {
            typingElement.remove();
        }

        const msgDiv = document.createElement('div');
        msgDiv.className = 'message bot-message';

        msgDiv.innerHTML = `
            <img src="${botAvatarSrc}" alt="Bot" class="msg-avatar">
            <div class="msg-content">
                <p>${escapeHTML(text)}</p>
                <span class="timestamp">${getFormattedTime()}</span>
            </div>
        `;

        chatHistory.appendChild(msgDiv);
        scrollToBottom();
    };

    // Advanced bot response logic using Gemini API via external fetch calls
    const getBotResponse = async (input) => {
        // Retrieve the API key from session storage
        let apiKey = sessionStorage.getItem('gemini_api_key');

        // If not set, prompt the user for it
        if (!apiKey) {
            apiKey = prompt("Please enter your Gemini API Key. You can get a free one at https://aistudio.google.com/app/apikey. It will be temporarily saved in your browser session.");
            if (apiKey) {
                sessionStorage.setItem('gemini_api_key', apiKey.trim());
            } else {
                return "You need to provide a Gemini API Key for me to answer your questions! Reload the page to try again.";
            }
        }

        try {
            // Setup the request payload matching Gemini 2.5 Flash expected format
            const requestBody = {
                contents: [{
                    parts: [{
                        text: input
                    }]
                }],
                systemInstruction: {
                    parts: [{
                        text: "You are Friendly Bot, a highly accessible, helpful, and kind assistant. Keep your answers relatively concise, easy to read, and friendly."
                    }]
                },
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 800,
                }
            };

            // Make actual API call directly from browser to Gemini API
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();

            if (!response.ok) {
                // If API returns an error
                console.error("Gemini API Error:", data);
                if (response.status === 403 || data.error?.message?.includes("API key")) {
                    sessionStorage.removeItem('gemini_api_key');
                    return "It looks like your API key is invalid or expired. Please reload the page to enter a new one.";
                }
                return "I'm having a little trouble connecting to my brain right now. Can you try again later? 🤖";
            }

            // Extract text from Gemini response structure
            if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts.length > 0) {
                let textResponse = data.candidates[0].content.parts[0].text;

                // Very basic markdown parsing: converting **bold** to <strong>bold</strong> 
                // and replacing newlines with <br> tags for correct formatting in HTML
                const formattedHtml = textResponse
                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\n/g, '<br>');

                // Use DOMParser to safely sanitize HTML if needed, but since we are inserting 
                // trusted content from Gemini formatted with basic bold, we return the parsed version.
                return formattedHtml;
            } else {
                return "I got a response, but couldn't understand it. 😵‍💫";
            }

        } catch (error) {
            console.error("Fetch error:", error);
            return "Oops! I encountered an error talking to my server. Please check your internet connection.";
        }
    };

    // Handle form submission
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const message = userInput.value.trim();
        if (!message) return;

        // 1. Add user message
        appendUserMessage(message);

        // 2. Clear input
        userInput.value = '';

        // 3. Show typing indicator
        const typingEl = showTypingIndicator();

        // 4. Fetch real response from Gemini (with custom HTML support mapping)
        const responseHtml = await getBotResponse(message);

        // Notice we are passing raw HTML directly now instead of using escapeHTML
        // so that format tags (like <strong> and <br>) render correctly
        if (typingEl && typingEl.parentNode) {
            typingEl.remove();
        }

        const msgDiv = document.createElement('div');
        msgDiv.className = 'message bot-message';

        msgDiv.innerHTML = `
            <img src="${botAvatarSrc}" alt="Bot" class="msg-avatar">
            <div class="msg-content">
                <p>${responseHtml}</p>
                <span class="timestamp">${getFormattedTime()}</span>
            </div>
        `;

        chatHistory.appendChild(msgDiv);
        scrollToBottom();
    });

    // Helper to prevent XSS (since we inject HTML)
    function escapeHTML(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // Auto focus input on load (if not mobile to prevent unwanted keyboard pop)
    if (window.innerWidth > 600) {
        userInput.focus();
    }
});
