import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { User, Hash, Play, ArrowLeft, BrainCircuit } from 'lucide-react';
import toast from 'react-hot-toast';

const JoinQuiz = () => {
  const [roomCode, setRoomCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomCode.length !== 6) return toast.error('Room code must be 6 characters');
    
    setIsJoining(true);
    
    socket.emit('joinRoom', { 
      roomCode: roomCode.toUpperCase(), 
      playerName: user?.name || 'Guest' 
    }, (res) => {
      setIsJoining(false);
      if (res.success) {
        toast.success(`Joined room ${roomCode.toUpperCase()}`);
        if (res.status === 'active') {
          navigate(`/play/${roomCode.toUpperCase()}`);
        } else {
          navigate(`/room/${roomCode.toUpperCase()}`);
        }
      } else {
        toast.error(res.message || 'Failed to join room');
      }
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-slate-50/50 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full -z-10 opacity-30 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-blue-200 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-purple-200 rounded-full blur-[100px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg bg-white rounded-[3rem] shadow-2xl shadow-blue-100/50 border border-slate-100 overflow-hidden"
      >
        <div className="p-8 md:p-12">
          <button 
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-1 text-slate-400 hover:text-blue-600 transition-colors mb-10 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold">Back to Dashboard</span>
          </button>

          <div className="text-center mb-12">
            <div className="bg-blue-50 w-20 h-20 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-inner text-blue-600">
              <BrainCircuit className="w-10 h-10" />
            </div>
            <h1 className="text-4xl font-black text-slate-800 mb-3 tracking-tight">Join a Game</h1>
            <p className="text-slate-500 font-medium">Enter the 6-character room code from the host.</p>
          </div>

          <form onSubmit={handleJoin} className="space-y-8">
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-400 ml-2 uppercase tracking-widest">Pin Code</label>
              <div className="relative">
                <Hash className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-blue-300" />
                <input
                  type="text"
                  maxLength={6}
                  required
                  placeholder="ABCDEF"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  className="w-full pl-16 pr-6 py-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-black text-2xl tracking-[0.5em] placeholder:tracking-normal placeholder:font-bold text-center"
                />
              </div>
            </div>

            <div className="p-6 bg-blue-50 rounded-3xl border border-blue-100 flex items-center gap-4">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm shrink-0 border border-blue-200">
                <User className="text-blue-600 w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-blue-400 uppercase">Playing as</p>
                <p className="font-black text-blue-900 truncate text-lg leading-tight">{user?.name}</p>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              disabled={isJoining}
              className="w-full py-6 bg-blue-600 text-white rounded-[2rem] font-black text-xl shadow-xl shadow-blue-100 hover:bg-blue-700 flex items-center justify-center gap-3 transition-all disabled:opacity-70"
            >
              {isJoining ? (
                <div className="w-7 h-7 border-4 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Play className="w-6 h-6 fill-current" />
                  Enter Room
                </>
              )}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default JoinQuiz;
