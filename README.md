# ⚡ NexusAI – Real World Problem Solver

NexusAI is a powerful AI chatbot that helps users solve real-world problems across **10+ life domains** — health, legal, finance, tech, education, mental health, agriculture, home repairs, career guidance, and more.

## 🌐 Live Demo
👉 **[https://ai-chatbot-smoky-eight-83.vercel.app](https://ai-chatbot-smoky-eight-83.vercel.app)**

## ✨ Features

- **🏥 Health & Medicine** — Symptoms, treatments, medications & wellness
- **⚖️ Legal Advice** — Rights, contracts, disputes & processes
- **💰 Finance & Money** — Budgeting, investing, loans & planning
- **💻 Tech Support** — Devices, software, bugs & cybersecurity
- **🎓 Education** — Homework help, study tips & learning
- **🧠 Mental Health** — Stress, anxiety, motivation & wellbeing
- **🌾 Agriculture** — Crops, pests, soil health & farming
- **🏠 Home & DIY** — Repairs, plumbing, electrical & maintenance
- **💼 Career & Work** — Jobs, interviews, salary & workplace issues
- **🌍 General AI** — Any question across any topic

## 🔐 Authentication
- ✅ Email & Password signup/login
- ✅ Sign in with Google (via Google Identity Services)
- ✅ Guest / Demo mode
- ✅ Persistent user sessions

## 💬 Chat Features
- Chat history sidebar (per user, persisted)
- Markdown-formatted AI responses
- Quick suggestion chips per domain
- Copy response button
- Typing indicator animation

## 🚀 Getting Started

### Option 1 — Open directly
Just open `index.html` in your browser for basic usage.

### Option 2 — Run with local server
```bash
npx serve .
```
Then open `http://localhost:3000`

### Get a Free Gemini API Key
1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a free API key
3. Click **🚀 Activate NexusAI** and enter your key

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, Vanilla CSS, Vanilla JavaScript |
| AI Backend | Google Gemini 1.5 Flash API |
| Auth | localStorage + Google Identity Services |
| Hosting | Vercel (free tier) |
| Fonts | Google Fonts (Inter + Space Grotesk) |

## 📁 Project Structure
```
ai-chatbot/
├── index.html     # App shell with auth, sidebar, chat UI
├── style.css      # Full design system (dark glassmorphism)
└── app.js         # All logic: auth, API, history, chat
```

## 🎨 Design
- Dark glassmorphism UI
- Smooth animations & micro-interactions
- Responsive (mobile + desktop)
- Customizable accent colors

## 📸 Screenshots

### Login Screen
Beautiful split-panel auth with Google Sign-in

### Dashboard
10+ domain category cards with animated hover effects

### Chat Interface
Real-time AI responses with markdown formatting and chat history sidebar

---

Built with ❤️ using Google Gemini AI
