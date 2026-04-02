# Real-Time Multi-Client Online Quiz System

A production-quality full-stack application demonstrating advanced Computer Networks concepts like WebSockets, real-time broadcasting, and concurrent client handling.

## 🚀 Concept Demonstration
- **Client-Server Architecture**: Flask (Python) backend serving a React Vite frontend.
- **WebSocket (Socket.IO)**: Real-time, bidirectional communication for game events.
- **Broadcasting**: Simultaneously sending questions and stats to all clients in a room.
- **Concurrency**: Handling multiple players joining and answering in the same room.
- **Persistent HTTP/WebSockets**: Maintaining socket connections iteratively throughout the quiz lifecycle.

## 🛠 Tech Stack
- **Frontend**: React 19, Vite, TailwindCSS v4, Framer Motion, Socket.io-client, React Router DOM, Axios.
- **Backend**: Python 3.10+, Flask, Flask-SocketIO, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-Bcrypt, Eventlet.
- **Database**: SQLite (`quiz_platform.db`).

## 📦 Project Structure
```text
quiz-platform/
├── flask-server/     # Backend (Port 5000)
│   ├── app.py        # Entry point, API routes & Socket.IO handlers
│   ├── models.py     # SQLAlchemy DB Models (User, Quiz, Room, etc.)
│   ├── extensions.py # Flask extensions initialization
│   ├── seed.py       # Database seeder
│   └── requirements.txt # Python dependencies
└── client/           # Frontend (Port 5173)
    ├── src/
    │   ├── components/ # Reusable UI components
    │   ├── context/    # React Context for global state (Auth/Socket)
    │   ├── pages/      # UI screens (QuizPlayer, Host Dashboard, etc.)
    │   └── App.jsx     # Main react-router routing rules
    ├── package.json    # React dependencies
    └── vite.config.js
```

## ⚙️ Setup Instructions

### 1. Prerequisites
- Python (3.10+)
- Node.js (v18+)

### 2. Backend Setup
```bash
cd flask-server
pip install -r requirements.txt
python app.py
```
*Creates the SQLite database automatically. Server runs on `http://localhost:5000`.*

### 3. Frontend Setup
```bash
cd client
npm install
npm run dev
```
*Client runs on `http://localhost:5173`.*

## 🔌 API & Socket.IO Architecture

### REST Endpoints
- **Authentication**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Quizzes**: `GET /api/quizzes`, `POST /api/quizzes`, `GET /api/quizzes/my`, `DELETE /api/quizzes/<id>`

### Real-Time Socket Events
- **`createRoom`**: Host creates a new 6-character code quiz room.
- **`joinRoom`**: Players join via web-sockets with a room code.
- **`playerJoined`**: Broadcast to all room members to update their lobbies.
- **`startQuiz`**: Host initializes the first question and starts the active gameplay phase.
- **`newQuestion`**: The server broadcasts the current question and metadata to all clients iteratively.
- **`submitAnswer`**: A client securely submits its selected option and score calculation.
- **`updateLeaderboard`**: Pushes new ranks visually to all active users.
- **`nextQuestion`**: Host triggers transition to the next round.
- **`kickPlayer`**: Disconnect specific target players natively via sockets.
- **`quizEnded`**: Broadcasts the final leaderboard final presentation.

## 🎮 How to Play Structure

1. **Host Flow**: Register/Login and create a custom quiz module. Click "Start Host" to initialize a WebSocket Room. A unique 6-character lobby socket code will be generated.
2. **Player Flow**: Players use the "Join Game" component. Enter their display name and the 6-character code shown on the host's screen.
3. **Synchronization**: When everyone establishes a successful Socket.IO connection, the host triggers "Start Quiz".
4. **Gameplay**: Questions propagate natively in real-time. Players score points dynamically natively verified internally.
5. **Score & Results**: Upon the last question expiring, everyone receives the final synchronized leaderboard payload.

## 🎨 Design Features
- **Light Theme**: Modern, minimal interface with soft blue accents.
- **Glassmorphism**: Translucent cards and navigation.
- **Framer Motion**: Smooth page transitions and interactive elements.
- **Confetti**: Celebratory effects for winners.
