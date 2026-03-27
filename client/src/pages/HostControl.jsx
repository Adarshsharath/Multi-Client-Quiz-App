import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { Play, Users, BarChart3, Settings, LogOut, ArrowRight, BrainCircuit, Timer, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const HostControl = () => {
  const { code: quizId } = useParams(); // URL usually has /host/:quizId if from dashboard
  const { socket } = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeRoom, setActiveRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(-1);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!socket) return;

    // First, let's create the room for this quiz if we don't have one
    socket.emit('createRoom', { quizId }, (res) => {
      setLoading(false);
      if (res.success) {
        setActiveRoom(res.roomCode);
        toast.success(`Room ${res.roomCode} created!`);
      } else {
        toast.error(res.message);
        navigate('/dashboard');
      }
    });

    socket.on('playerJoined', (data) => {
      setPlayers(data.players);
      toast(`${data.newPlayer} joined!`, { icon: '👤' });
    });

    socket.on('answerStats', (data) => {
      setStats(data);
    });

    socket.on('quizEnded', (data) => {
      navigate(`/results/${activeRoom || ''}`, { state: { finalLeaderboard: data.leaderboard } });
    });

    return () => {
      socket.off('playerJoined');
      socket.off('answerStats');
      socket.off('quizEnded');
    };
  }, [socket, quizId, navigate]);

  const handleStart = () => {
    socket.emit('startQuiz', { roomCode: activeRoom }, (res) => {
      if (res.success) {
        setCurrentIdx(0);
        toast.success('Quiz live!');
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleNext = () => {
    socket.emit('nextQuestion', { roomCode: activeRoom }, (res) => {
      if (res.success) {
        setCurrentIdx(prev => prev + 1);
        setStats(null);
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleEnd = () => {
    if (window.confirm('End quiz for everyone?')) {
      socket.emit('endQuiz', { roomCode: activeRoom });
    }
  };

  const handleKick = (userId) => {
    socket.emit('kickPlayer', { roomCode: activeRoom, targetUserId: userId });
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <div className="w-16 h-16 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mb-4" />
      <p className="font-bold text-slate-500">Initializing your room...</p>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50/50 pb-12">
      <div className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Main Control Panel */}
          <div className="lg:col-span-3 space-y-8">
            <header className="bg-white p-8 md:p-10 rounded-[3rem] shadow-xl shadow-blue-100/30 border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
               <div className="absolute top-0 left-0 w-2 h-full bg-blue-600" />
               <div className="text-center md:text-left">
                  <p className="text-xs font-black text-blue-500 uppercase tracking-widest mb-1">Live Control Room</p>
                  <h1 className="text-3xl font-black text-slate-800">Quiz: {activeRoom}</h1>
                  <p className="text-slate-500 font-medium">Host Dashboard</p>
               </div>

               <div className="flex items-center gap-4">
                  {currentIdx === -1 ? (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleStart}
                      disabled={players.length === 0}
                      className="px-10 py-5 bg-blue-600 text-white rounded-3xl font-black text-xl shadow-xl shadow-blue-200 flex items-center gap-3 disabled:opacity-50"
                    >
                      <Play className="w-6 h-6 fill-current" />
                      Start Quiz
                    </motion.button>
                  ) : (
                    <div className="flex gap-3">
                       <button 
                        onClick={handleNext}
                        className="px-6 py-4 bg-emerald-600 text-white rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-emerald-100"
                       >
                         Next Question <ArrowRight className="w-4 h-4" />
                       </button>
                       <button 
                        onClick={handleEnd}
                        className="px-6 py-4 bg-slate-100 text-red-600 rounded-2xl font-bold flex items-center gap-2 hover:bg-red-50 transition-colors"
                       >
                         End Quiz
                       </button>
                    </div>
                  )}
               </div>
            </header>

            {/* Live Stats Section */}
            <AnimatePresence mode="wait">
              {currentIdx !== -1 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white p-10 rounded-[3rem] shadow-xl border border-slate-100 min-h-[400px] flex flex-col"
                >
                  <div className="flex justify-between items-start mb-10">
                    <div>
                      <h2 className="text-2xl font-black text-slate-800">Question {currentIdx + 1}</h2>
                      <p className="text-slate-500 font-medium">Real-time statistics</p>
                    </div>
                    {stats && (
                      <div className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-2xl font-bold border border-emerald-100 flex items-center gap-2">
                        <Timer className="w-4 h-4" />
                        Responses: {stats.totalAnswered} / {players.length}
                      </div>
                    )}
                  </div>

                  {stats ? (
                    <div className="flex-grow flex flex-col items-center justify-center space-y-12">
                      <div className="w-full flex items-end justify-center gap-6 h-64 max-w-2xl mx-auto">
                        {stats.answerCounts.map((count, i) => {
                          const height = stats.totalAnswered > 0 ? (count / stats.totalAnswered) * 100 : 0;
                          return (
                            <div key={i} className="flex flex-col items-center flex-1">
                              <div className="text-sm font-black text-slate-400 mb-2">{count}</div>
                              <motion.div 
                                initial={{ height: 0 }}
                                animate={{ height: `${Math.max(5, height)}%` }}
                                className={`w-full rounded-t-2xl shadow-lg ${
                                  i === stats.correctAnswer ? 'bg-emerald-500' : 'bg-slate-200'
                                }`}
                              />
                              <div className={`mt-4 w-full h-12 flex items-center justify-center rounded-xl font-black text-lg ${
                                i === stats.correctAnswer ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-400'
                              }`}>
                                {String.fromCharCode(65 + i)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 text-center max-w-lg w-full">
                        <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-1">Correct Answer</p>
                        <p className="text-xl font-black text-emerald-600">Option {String.fromCharCode(65 + stats.correctAnswer)}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-grow flex flex-col items-center justify-center text-center py-20">
                       <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-6 animate-bounce">
                          <BarChart3 className="w-10 h-10 text-blue-600" />
                       </div>
                       <h3 className="text-xl font-bold text-slate-800">Waiting for responses...</h3>
                       <p className="text-slate-500 max-w-xs mx-auto">Players are currently thinking! Stats will update automatically as they submit.</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Waiting For Start State */}
            {currentIdx === -1 && (
               <div className="bg-blue-50/50 p-20 rounded-[4rem] border-4 border-dashed border-blue-200 text-center space-y-6">
                  <div className="bg-white w-24 h-24 rounded-[2rem] flex items-center justify-center mx-auto shadow-xl">
                    <Users className="w-12 h-12 text-blue-600" />
                  </div>
                  <h3 className="text-3xl font-black text-blue-900">Waiting for players to join...</h3>
                  <p className="text-blue-700 font-medium max-w-md mx-auto">Once your players have joined the room using the code <span className="font-black text-blue-900 px-2 py-1 bg-white rounded-lg shadow-sm">{activeRoom}</span>, you can begin the quiz!</p>
               </div>
            )}
          </div>

          {/* Sidebar - Players List */}
          <div className="space-y-6">
             <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 flex flex-col h-full max-h-[600px]">
                <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center justify-between">
                   Players
                   <span className="text-xs bg-slate-100 px-2 py-1 rounded-full text-slate-500">{players.length}</span>
                </h3>
                
                <div className="flex-grow overflow-y-auto space-y-4 pr-2">
                   {players.length > 0 ? (
                     players.map((p, idx) => (
                       <div key={idx} className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl group transition-all hover:bg-white hover:shadow-md border border-transparent hover:border-slate-100">
                         <div className="flex items-center gap-3">
                           <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-xs font-black text-blue-600 shrink-0">
                              {p.name.charAt(0).toUpperCase()}
                           </div>
                           <p className="text-sm font-bold text-slate-700 truncate max-w-[120px]">{p.name}</p>
                         </div>
                         <button 
                           onClick={() => handleKick(p.userId)}
                           className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                         >
                            <LogOut className="w-4 h-4" />
                         </button>
                       </div>
                     ))
                   ) : (
                     <div className="text-center py-10">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest italic">Lobby is empty</p>
                     </div>
                   )}
                </div>

                <div className="mt-6 pt-6 border-t border-slate-100">
                   <div className="p-4 bg-slate-100 rounded-2xl text-center">
                      <p className="text-[10px] font-black uppercase text-slate-500 mb-1">Room Link</p>
                      <p className="text-xs font-bold text-slate-700 select-all">quizflow.io/room/{activeRoom}</p>
                   </div>
                </div>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default HostControl;
