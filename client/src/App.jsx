import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Dashboard from './pages/Dashboard';
import CreateQuiz from './pages/CreateQuiz';
import JoinQuiz from './pages/JoinQuiz';
import RoomLobby from './pages/RoomLobby';
import QuizPlayer from './pages/QuizPlayer';
import ResultPage from './pages/ResultPage';
import HostControl from './pages/HostControl';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <div className="min-h-screen font-sans selection:bg-blue-100 selection:text-blue-900">
      <Toaster position="top-right" />
      <Navbar />
      <main className="pt-16">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          {/* Protected Routes */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/quiz/create" element={<ProtectedRoute><CreateQuiz /></ProtectedRoute>} />
          <Route path="/join" element={<ProtectedRoute><JoinQuiz /></ProtectedRoute>} />
          <Route path="/room/:code" element={<ProtectedRoute><RoomLobby /></ProtectedRoute>} />
          <Route path="/play/:code" element={<ProtectedRoute><QuizPlayer /></ProtectedRoute>} />
          <Route path="/host/:code" element={<ProtectedRoute><HostControl /></ProtectedRoute>} />
          <Route path="/results/:code" element={<ProtectedRoute><ResultPage /></ProtectedRoute>} />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
