# Gemini AI Chatbot

A clean, minimalist AI chatbot built with Vanilla HTML, CSS, and JavaScript, directly integrated with the **Google Gemini API**.

## Features

- **Minimalist Light Theme**: A beautiful, distraction-free white card design.
- **Dynamic API Fetching**: Automatically queries your Google AI Studio API Key to find the exact allowed conversational model, completely bypassing `Not Found` model errors.
- **Auto-Retry Siluman**: Invisibly intercepts `503 High Demand` errors from Google's overloaded free tier servers, automatically holding and retrying your prompt up to 3 times in the background without bothering the user.
- **Browser Local Storage**: Your Gemini API Key never bounces through a middleman server; it is stored safely in your own browser's local storage and injected directly into requests to `generativelanguage.googleapis.com`.

## How to use

1. Clone this repository.
2. Open `index.html` in your web browser (or serve it via a local server like XAMPP, Live Server, etc.).
3. A settings modal will appear asking for a Google Gemini API Key.
4. Get your free key at [Google AI Studio](https://aistudio.google.com/app/apikey).
5. Paste it in, and start chatting!

---
*Built with simplicity and robustness in mind.*
