import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { Timer, Trophy, CheckCircle2, XCircle, BrainCircuit, Users } from 'lucide-react';
import toast from 'react-hot-toast';

const QuizPlayer = () => {
  const { code } = useParams();
  const { socket } = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [gameState, setGameState] = useState('question'); // 'question', 'feedback', 'leaderboard'
  const [questionData, setQuestionData] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [score, setScore] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  useEffect(() => {
    if (!socket) return;

    // Listen for new questions
    socket.on('newQuestion', (data) => {
      setGameState('question');
      setQuestionData(data);
      setSelectedAnswer(null);
      setFeedback(null);
      setTimeLeft(data.timeLimit || 15);
      startTimeRef.current = Date.now();
      
      // Start local timer for UI
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    });

    // Listen for manual answer reveals (server timer end)
    socket.on('revealAnswer', (data) => {
      if (selectedAnswer === null) {
        setFeedback({ isCorrect: false, correctAnswer: data.correctAnswer, explanation: data.explanation });
        setGameState('feedback');
      }
    });

    // Listen for leaderboard updates
    socket.on('updateLeaderboard', (data) => {
      setLeaderboard(data.leaderboard);
      const myStat = data.leaderboard.find(p => p.userId === user.id);
      if (myStat) setScore(myStat.score);
    });

    // Listen for quiz end
    socket.on('quizEnded', (data) => {
      navigate(`/results/${code}`, { state: { finalLeaderboard: data.leaderboard } });
    });

    // Rejoin room if we refresh or navigate
    socket.emit('joinRoom', { roomCode: code, playerName: user.name }, (res) => {
      if (res.success) {
        if (res.currentQuestion) {
          setGameState('question');
          setQuestionData(res.currentQuestion);
          setTimeLeft(res.currentQuestion.timeLeft);
          startTimeRef.current = Date.now() - (res.currentQuestion.timeLimit - res.currentQuestion.timeLeft) * 1000;

          // Resume timer
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = setInterval(() => {
            setTimeLeft((prev) => {
              if (prev <= 1) {
                clearInterval(timerRef.current);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        }
      } else {
        toast.error('Session lost. Returning to dashboard.');
        navigate('/dashboard');
      }
    });

    return () => {
      socket.off('newQuestion');
      socket.off('revealAnswer');
      socket.off('updateLeaderboard');
      socket.off('quizEnded');
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [socket, code, user.id, navigate, selectedAnswer]);

  const handleAnswerSubmit = (index) => {
    if (selectedAnswer !== null || timeLeft === 0) return;

    const timeTaken = (Date.now() - startTimeRef.current) / 1000;
    setSelectedAnswer(index);
    
    socket.emit('submitAnswer', {
      roomCode: code,
      questionIndex: questionData.questionIndex,
      selectedAnswer: index,
      timeTaken
    }, (res) => {
      if (res.success) {
        setFeedback({ 
          isCorrect: res.isCorrect, 
          correctAnswer: res.correctAnswer, 
          explanation: res.explanation,
          pointsEarned: res.pointsEarned
        });
        setGameState('feedback');
        if (res.isCorrect) toast.success(`Correct! +${res.pointsEarned} pts`, { icon: '🔥' });
        else toast.error('Wrong answer!', { icon: '❌' });
      } else {
        toast.error(res.message);
      }
    });
  };

  if (!questionData) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
       <div className="w-20 h-20 bg-blue-100 rounded-[2rem] flex items-center justify-center mb-6 animate-pulse">
         <BrainCircuit className="w-10 h-10 text-blue-600" />
       </div>
       <p className="font-bold text-slate-500 text-lg">Waiting for host to start...</p>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50/50 pb-12 overflow-hidden px-4">
      {/* HUD Header */}
      <div className="container mx-auto max-w-5xl pt-10 pb-6 flex justify-between items-center bg-transparent relative z-20">
         <div className="flex items-center gap-4">
            <div className="bg-white p-4 rounded-2xl shadow-md border border-slate-100 hidden sm:block">
               <p className="text-[10px] font-black uppercase text-slate-400">Score</p>
               <p className="text-xl font-black text-blue-600">{score}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-md border border-slate-100">
               <p className="text-[10px] font-black uppercase text-slate-400">Question</p>
               <p className="text-xl font-black text-slate-800">{questionData.questionIndex + 1} / {questionData.totalQuestions}</p>
            </div>
         </div>

         {/* Timer Circle */}
         <div className="relative w-24 h-24 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
               <circle
                cx="48" cy="48" r="40"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                className="text-slate-200"
               />
               <motion.circle
                cx="48" cy="48" r="40"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray="251.2"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: 251.2 * (1 - timeLeft / questionData.timeLimit) }}
                className={`${timeLeft < 5 ? 'text-red-500' : 'text-blue-600'}`}
               />
            </svg>
            <span className={`absolute text-2xl font-black ${timeLeft < 5 ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>
              {timeLeft}
            </span>
         </div>

         <div className="bg-white p-4 rounded-2xl shadow-md border border-slate-100 hidden sm:flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] font-black uppercase text-slate-400">Streak</p>
              <p className="text-xl font-black text-orange-500">🔥 0</p>
            </div>
         </div>
      </div>

      <main className="container mx-auto max-w-4xl mt-4 space-y-8 relative z-10">
        <AnimatePresence mode="wait">
          {gameState === 'question' ? (
            <motion.div
              key="question-box"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, x: -100 }}
              className="space-y-8"
            >
              <div className="bg-white p-10 md:p-16 rounded-[4rem] shadow-2xl shadow-blue-100/50 border border-slate-100 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />
                <h2 className="text-3xl md:text-4xl font-black text-slate-800 leading-tight">
                  {questionData.question}
                </h2>
                {questionData.imageUrl && (
                  <img src={questionData.imageUrl} alt="Context" className="mt-8 rounded-3xl max-h-48 mx-auto" />
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {questionData.options.map((option, idx) => (
                  <OptionButton
                    key={idx}
                    index={idx}
                    text={option}
                    onClick={() => handleAnswerSubmit(idx)}
                    isSelected={selectedAnswer === idx}
                    isDisabled={selectedAnswer !== null || timeLeft === 0}
                  />
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="feedback-box"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white p-10 md:p-16 rounded-[4rem] shadow-2xl border-4 text-center space-y-6 ${
                feedback?.isCorrect ? 'border-emerald-500' : 'border-red-500'
              }`}
            >
              <div className="flex flex-col items-center">
                {feedback?.isCorrect ? (
                   <>
                    <motion.div 
                      initial={{ scale: 0 }} 
                      animate={{ scale: 1 }} 
                      transition={{ type: 'spring', damping: 10 }}
                      className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-6"
                    >
                      <CheckCircle2 className="w-16 h-16" />
                    </motion.div>
                    <h2 className="text-4xl font-black text-emerald-700">Fantastic!</h2>
                    <p className="text-2xl font-black text-emerald-600 mt-2">+{feedback.pointsEarned} Points</p>
                   </>
                ) : (
                  <>
                    <motion.div 
                      initial={{ scale: 0 }} 
                      animate={{ scale: 1 }} 
                      className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center text-red-600 mb-6"
                    >
                      <XCircle className="w-16 h-16" />
                    </motion.div>
                    <h2 className="text-4xl font-black text-red-700">Oops, Wrong!</h2>
                    <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-1">Correct Answer</p>
                      <p className="text-xl font-black text-slate-800 italic">
                         {questionData.options[feedback?.correctAnswer]}
                      </p>
                    </div>
                  </>
                )}
                
                {feedback?.explanation && (
                  <p className="mt-8 text-slate-500 text-lg font-medium italic max-w-md mx-auto">
                    "{feedback.explanation}"
                  </p>
                )}

                <p className="mt-12 text-slate-400 font-bold uppercase tracking-[0.2em] text-sm animate-pulse">
                   Waiting for next question...
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mini Leaderboard overlay (bottom) */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-40 hidden md:block">
         <div className="bg-slate-900/90 backdrop-blur-md p-4 rounded-3xl border border-white/10 shadow-2xl flex items-center gap-6 overflow-hidden">
            <div className="flex items-center gap-2 text-white/50 shrink-0">
               <Trophy className="w-4 h-4" />
               <span className="text-[10px] font-black uppercase tracking-widest">Live Standings</span>
            </div>
            <div className="flex gap-4 flex-grow overflow-x-auto no-scrollbar">
               {leaderboard.slice(0, 5).map((p, i) => (
                 <div key={i} className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/5 whitespace-nowrap ${p.userId === user.id ? 'bg-blue-600/50' : 'bg-white/5'}`}>
                    <span className="text-xs font-black text-white/30">{i+1}</span>
                    <span className="text-sm font-bold text-white/90">{p.name}</span>
                    <span className="text-sm font-black text-white">{p.score}</span>
                 </div>
               ))}
            </div>
         </div>
      </div>
    </div>
  );
};

const OptionButton = ({ index, text, onClick, isSelected, isDisabled }) => {
  const colors = [
    'hover:border-red-400 hover:bg-red-50 text-red-700',
    'hover:border-blue-400 hover:bg-blue-50 text-blue-700',
    'hover:border-orange-400 hover:bg-orange-50 text-orange-700',
    'hover:border-emerald-400 hover:bg-emerald-50 text-emerald-700'
  ];
  
  const selectedStyle = 'bg-white border-4 border-blue-600 shadow-2xl shadow-blue-200 -translate-y-2';
  
  return (
    <motion.button
      whileHover={isDisabled ? {} : { scale: 1.02, y: -4 }}
      whileTap={isDisabled ? {} : { scale: 0.98 }}
      onClick={onClick}
      disabled={isDisabled}
      className={`p-6 md:p-8 rounded-[2.5rem] bg-white border border-slate-100 text-left transition-all ${
        isSelected ? selectedStyle : colors[index % 4]
      } ${isDisabled && !isSelected ? 'opacity-40 grayscale-[0.5]' : ''} group relative overflow-hidden min-h-[100px] flex items-center gap-4`}
    >
       <span className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl shadow-sm shrink-0 ${
         isSelected ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors'
       }`}>
         {String.fromCharCode(65 + index)}
       </span>
       <span className="text-lg md:text-xl font-bold font-sans">{text}</span>
    </motion.button>
  );
};

export default QuizPlayer;
