# Real-Time Multi-Client Online Quiz System

A production-quality MERN stack application demonstrating advanced Computer Networks concepts like WebSockets, real-time broadcasting, and concurrent client handling.

## 🚀 Concept Demonstration
- **Client-Server Architecture**: Node/Express backend serving a React Vite frontend.
- **WebSocket (Socket.IO)**: Real-time, bidirectional communication for game events.
- **Broadcasting**: Simultaneously sending questions and stats to all clients in a room.
- **Concurrency**: Handling multiple players joining and answering in the same room.
- **Persistent TCP**: Maintaining socket connections throughout the quiz lifecycle.

## 🛠 Tech Stack
- **Frontend**: React, TailwindCSS, Framer Motion, Socket.io-client, Lucide Icons.
- **Backend**: Node.js, Express, Socket.IO, JWT, Mongoose, Bcrypt.
- **Database**: MongoDB.

## 📦 Project Structure
```
quiz-platform/
├── server/           # Backend (Port 5000)
│   ├── controllers/  # Auth and Quiz logic
│   ├── models/       # Mongoose Schemas
│   ├── routes/       # API Endpoints
│   ├── socket/       # Real-time event handlers
│   └── server.js     # Entry point
└── client/           # Frontend (Port 5173)
    ├── src/
    │   ├── context/  # Auth and Socket providers
    │   ├── pages/    # All UI screens
    │   └── services/ # API axios config
```

## ⚙️ Setup Instructions

### 1. Prerequisites
- Node.js (v16+)
- MongoDB (Running locally on `mongodb://localhost:27017/quiz-platform`)

### 2. Backend Setup
```bash
cd server
npm install
npm start
```
*Creates a `.env` automatically or uses defaults. Server runs on http://localhost:5000*

### 3. Frontend Setup
```bash
cd client
npm install
npm run dev
```
*Client runs on http://localhost:5173*

## 🎮 How to Play
1. **Host**: Register/Login and click "New Quiz" to build a challenge.
2. **Host**: Click "Start Host" on your quiz to open a Room.
3. **Players**: Login and go to "Join Game". Enter the 6-character code shown on the host's screen.
4. **Host**: When everyone is in, click "Start Quiz".
5. **Gameplay**: Answers are broadcasted in real-time. Speed earns bonus points!
6. **Results**: View the final podium and animated leaderboard at the end.

## 🎨 Design Features
- **Light Theme**: Modern, minimal interface with soft blue accents.
- **Glassmorphism**: Translucent cards and navigation.
- **Framer Motion**: Smooth page transitions and interactive elements.
- **Confetti**: Celebratory effects for winners.
