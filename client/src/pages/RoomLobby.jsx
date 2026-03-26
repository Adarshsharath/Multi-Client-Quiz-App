import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { Users, Play, Copy, ArrowLeft, User as UserIcon, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

const RoomLobby = () => {
  const { code } = useParams();
  const { socket } = useSocket();
  const { user } = useAuth();
  const [players, setPlayers] = useState([]);
  const [quizInfo, setQuizInfo] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!socket) return;

    // Handle initial state if we just joined
    socket.on('playerJoined', (data) => {
      setPlayers(data.players);
      if (data.newPlayer && data.newPlayer !== user.name) {
        toast(`${data.newPlayer} joined the room!`, { icon: '👋' });
      }
    });

    socket.on('newQuestion', () => {
      navigate(`/play/${code}`);
    });

    socket.on('kicked', (data) => {
      toast.error(data.message);
      navigate('/dashboard');
    });

    // If we're the host, we might have arrived here from HostControl or direct link
    // Let's check status
    socket.emit('joinRoom', { roomCode: code, playerName: user.name }, (res) => {
      if (res.success) {
        if (res.status === 'active') {
          navigate(`/play/${code}`);
        } else {
          setQuizInfo(res.quiz);
          setPlayers(res.players);
        }
      } else {
        toast.error(res.message);
        navigate('/dashboard');
      }
    });

    return () => {
      socket.off('playerJoined');
      socket.off('newQuestion');
      socket.off('kicked');
    };
  }, [socket, code, navigate, user.name]);

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    toast.success('Room code copied!');
  };

  const handleStart = () => {
    socket.emit('startQuiz', { roomCode: code }, (res) => {
      if (!res.success) toast.error(res.message);
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50/50 pb-12">
      <div className="container mx-auto px-4 py-10 max-w-5xl">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Main Lobby Area */}
          <div className="flex-grow space-y-8">
            <div className="bg-white p-8 md:p-10 rounded-[3rem] shadow-xl shadow-blue-100/30 border border-slate-100 relative overflow-hidden">
               {/* Decor */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16" />
              
              <div className="relative z-10">
                <h1 className="text-4xl font-black text-slate-800 mb-2 truncate max-w-md">
                  {quizInfo?.title || 'Waiting for connection...'}
                </h1>
                <p className="text-slate-500 font-medium mb-8">
                  {quizInfo?.questionCount || 0} Questions • Ready to play
                </p>

                <div className="flex flex-wrap gap-4 items-center">
                  <div className="px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-3xl flex items-center gap-4">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Room Code</span>
                    <span className="text-3xl font-black text-blue-600 tracking-wider">{code}</span>
                    <button 
                      onClick={copyCode}
                      className="p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-blue-600 transition-all shadow-sm"
                    >
                      <Copy className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-3 ml-4">
                <Users className="text-blue-600 w-6 h-6" />
                Players in Room
                <span className="bg-blue-600 text-white text-xs px-2.5 py-1 rounded-full">{players.length}</span>
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                <AnimatePresence>
                  {players.map((player, idx) => (
                    <motion.div
                      key={player.userId || idx}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-md flex flex-col items-center gap-3 text-center"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-100 to-purple-100 flex items-center justify-center text-blue-600 font-black text-xl shadow-inner">
                        {player.name.charAt(0).toUpperCase()}
                      </div>
                      <p className="font-bold text-slate-700 truncate w-full px-2">{player.name}</p>
                      {player.isHost && (
                        <span className="text-[10px] font-black uppercase tracking-tighter bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                          Host
                        </span>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
                {players.length === 0 && (
                  <div className="col-span-full py-20 text-center bg-white/50 rounded-[3rem] border-4 border-dashed border-slate-200">
                    <p className="text-slate-400 font-bold italic">Waiting for players to join...</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Info */}
          <div className="w-full md:w-80 space-y-6">
             <div className="bg-blue-600 rounded-[2.5rem] p-8 text-white shadow-xl shadow-blue-200 relative overflow-hidden">
                <div className="relative z-10 text-center">
                  <h3 className="text-lg font-bold mb-6">Game Status</h3>
                  <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-white/20 animate-pulse">
                     <Users className="w-10 h-10" />
                  </div>
                  <p className="text-blue-100 font-medium mb-8">
                    {players.length < 1 ? 'Waiting for users...' : 'Ready to begin!'}
                  </p>
                  
                  {/* Host Section in Lobby */}
                  <ShieldAlert className="w-5 h-5 mx-auto mb-2 text-blue-300 opacity-50" />
                  <p className="text-[10px] uppercase font-black tracking-widest text-blue-300">Host Controls Only</p>
                </div>
                <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-2xl" />
             </div>

             <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-lg">
                <h4 className="font-black text-slate-800 mb-4 text-sm">Rules of the Game</h4>
                <ul className="space-y-3">
                  <RuleItem text="15 seconds per question" />
                  <RuleItem text="Faster answers get more points" />
                  <RuleItem text="Live leaderboard updates" />
                  <RuleItem text="No switching tabs!" />
                </ul>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const RuleItem = ({ text }) => (
  <li className="flex items-start gap-2 text-sm text-slate-500 font-medium">
    <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
    {text}
  </li>
);

export default RoomLobby;
