import { useEffect } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, Home, RotateCcw, Award, Star, Medal } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';

const ResultPage = () => {
  const { state } = useLocation();
  const { code } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const leaderboard = state?.finalLeaderboard || [];
  
  const myRank = leaderboard.find(p => p.userId === user?.id)?.rank || 0;
  const myScore = leaderboard.find(p => p.userId === user?.id)?.score || 0;

  useEffect(() => {
    // Fire confetti if achieved a podium position
    if (myRank > 0 && myRank <= 3) {
      const duration = 5 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      const randomInRange = (min, max) => Math.random() * (max - min) + min;

      const interval = setInterval(function() {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
      }, 250);
      
      return () => clearInterval(interval);
    }
  }, [myRank]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50/50 pb-20 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full -z-10 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-tr from-blue-50/50 to-purple-50/50 blur-[100px]" />
      </div>

      <div className="container mx-auto px-4 py-12 max-w-4xl text-center">
        <motion.div
           initial={{ opacity: 0, y: 30 }}
           animate={{ opacity: 1, y: 0 }}
           className="mb-12"
        >
          <div className="bg-blue-100/50 w-24 h-24 rounded-[2.5rem] flex items-center justify-center mx-auto mb-6 shadow-xl text-blue-600 border border-white">
            <Trophy className="w-12 h-12" />
          </div>
          <h1 className="text-5xl font-black text-slate-800 mb-2">Quiz Finished!</h1>
          <p className="text-slate-500 font-bold text-lg">Amazing effort by everyone</p>
        </motion.div>

        {/* Podium Display */}
        <div className="flex flex-col md:flex-row items-end justify-center gap-4 mb-16 px-4">
           {/* Second Place */}
           {leaderboard[1] && <PodiumBar player={leaderboard[1]} rank={2} height="h-48" delay={0.3} color="bg-slate-300" icon={<Medal className="text-slate-500" />} />}
           {/* First Place */}
           {leaderboard[0] && <PodiumBar player={leaderboard[0]} rank={1} height="h-64" delay={0.2} color="bg-yellow-400" icon={<Star className="text-yellow-700" />} spotlight />}
           {/* Third Place */}
           {leaderboard[2] && <PodiumBar player={leaderboard[2]} rank={3} height="h-36" delay={0.4} color="bg-amber-600" icon={<Medal className="text-amber-100" />} />}
        </div>

        {/* Final Standings List */}
        <div className="bg-white rounded-[3rem] shadow-2xl shadow-blue-100/30 border border-slate-100 overflow-hidden mb-12">
            <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
               <h3 className="text-xl font-black text-slate-800">Final Leaderboard</h3>
               <span className="text-xs font-black uppercase tracking-widest text-slate-400">{leaderboard.length} Total Players</span>
            </div>
            <div className="divide-y divide-slate-50">
               {leaderboard.map((p, i) => (
                 <motion.div 
                   key={i} 
                   initial={{ opacity: 0, x: -20 }}
                   animate={{ opacity: 1, x: 0 }}
                   transition={{ delay: 0.5 + (i * 0.1) }}
                   className={`p-6 flex items-center justify-between transition-all ${p.userId === user?.id ? 'bg-blue-50/50' : ''}`}
                 >
                   <div className="flex items-center gap-6">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm ${
                        i === 0 ? 'bg-yellow-400 text-white' : i === 1 ? 'bg-slate-300 text-slate-700' : i === 2 ? 'bg-amber-600 text-white' : 'text-slate-400 bg-slate-100'
                      }`}>
                        {i + 1}
                      </span>
                      <div className="text-left">
                         <p className="font-bold text-slate-800">{p.name} {p.userId === user?.id && <span className="text-[10px] ml-2 bg-blue-600 text-white px-1.5 py-0.5 rounded-full">YOU</span>}</p>
                         <p className="text-xs text-slate-500 font-medium">Correct: {p.correctAnswers || 0}</p>
                      </div>
                   </div>
                   <div className="text-right">
                      <p className="text-xl font-black text-blue-600">{p.score}</p>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Points</p>
                   </div>
                 </motion.div>
               ))}
            </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4">
           <motion.button
             whileHover={{ scale: 1.05 }}
             whileTap={{ scale: 0.95 }}
             onClick={() => navigate('/dashboard')}
             className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-xl shadow-blue-200 flex items-center gap-2 hover:bg-blue-700 transition-all"
           >
             <Home className="w-5 h-5" />
             Back to Dashboard
           </motion.button>
           <motion.button
             whileHover={{ scale: 1.05 }}
             whileTap={{ scale: 0.95 }}
             onClick={() => navigate('/join')}
             className="px-8 py-4 bg-white text-slate-700 rounded-2xl font-black border border-slate-200 shadow-lg hover:bg-slate-50 transition-all flex items-center gap-2"
           >
             <RotateCcw className="w-5 h-5" />
             Play Again
           </motion.button>
        </div>
      </div>
    </div>
  );
};

const PodiumBar = ({ player, rank, height, delay, color, icon, spotlight }) => (
  <motion.div 
    initial={{ opacity: 0, y: 100 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.8, delay, type: 'spring' }}
    className="flex flex-col items-center"
  >
    <div className="mb-4 text-center">
       <div className={`w-14 h-14 rounded-full ${color} flex items-center justify-center mx-auto mb-2 shadow-lg relative`}>
          {icon}
          {spotlight && <div className="absolute inset-0 rounded-full animate-ping bg-yellow-400/20" />}
       </div>
       <p className="font-black text-slate-800 max-w-[100px] truncate">{player.name}</p>
       <p className="text-xs font-bold text-blue-600">{player.score} pts</p>
    </div>
    <div className={`w-28 ${height} ${color} rounded-t-3xl shadow-xl flex flex-col items-center pt-4 relative overflow-hidden`}>
       <span className="text-3xl font-black text-white/40">{rank}</span>
       <div className="absolute inset-0 bg-white/10 hidden md:block" />
    </div>
  </motion.div>
);

export default ResultPage;
