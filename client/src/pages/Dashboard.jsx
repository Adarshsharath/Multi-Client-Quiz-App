import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { PlusCircle, Play, History, Trophy, User as UserIcon, ArrowRight, BrainCircuit, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const res = await api.get('/quizzes/my');
        setQuizzes(res.data.quizzes);
      } catch (err) {
        console.error('Failed to fetch quizzes:', err);
        toast.error('Failed to load your quizzes');
      } finally {
        setLoading(false);
      }
    };

    fetchQuizzes();
  }, []);

  const handleDelete = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;
    
    try {
      await api.delete(`/quizzes/${id}`);
      setQuizzes(quizzes.filter(q => q.id !== id));
      toast.success('Quiz deleted');
    } catch (err) {
      toast.error('Failed to delete quiz');
    }
  };

  const handleCreateRoom = async (quizId) => {
    navigate(`/host/${quizId}`); // Host control will handle room creation
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50/50 pb-12">
      {/* Header / Stats Summary */}
      <section className="bg-white border-b border-slate-200 pt-8 pb-12">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-800">Hello, {user?.name}!</h1>
              <p className="text-slate-500 mt-1">Ready to create your next challenge?</p>
            </div>
            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/quiz/create')}
                className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 flex items-center gap-2 hover:bg-blue-700 transition-all"
              >
                <PlusCircle className="w-5 h-5" />
                New Quiz
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/join')}
                className="px-6 py-3 bg-white text-slate-700 rounded-2xl font-bold border border-slate-200 shadow-md flex items-center gap-2 hover:bg-slate-50 transition-all"
              >
                <Play className="w-5 h-5 text-blue-600" />
                Join Game
              </motion.button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-10">
            <StatCard icon={<BrainCircuit className="text-blue-600" />} label="Quizzes Created" value={quizzes.length} color="blue" />
            <StatCard icon={<Trophy className="text-purple-600" />} label="Total Score" value={user?.totalScore || 0} color="purple" />
            <StatCard icon={<History className="text-pink-600" />} label="Games Played" value={user?.quizzesPlayed || 0} color="pink" />
          </div>
        </div>
      </section>

      {/* Main Content Areas */}
      <main className="container mx-auto px-4 md:px-8 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quiz List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              Your Quizzes
              <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full font-bold">
                {quizzes.length}
              </span>
            </h2>
            <Link to="/quiz/create" className="text-sm font-bold text-blue-600 hover:underline">View All</Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-40 bg-slate-200 animate-pulse rounded-3xl" />
              ))}
            </div>
          ) : quizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {quizzes.map((quiz, idx) => (
                <motion.div
                  key={quiz.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group relative bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-100/50 hover:shadow-blue-100/40 transition-all overflow-hidden"
                >
                  <div className="flex flex-col h-full">
                    <div className="flex justify-between items-start mb-4">
                      <div className="bg-blue-50 w-12 h-12 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner">
                        <BrainCircuit className="w-6 h-6" />
                      </div>
                      <div className="flex gap-2">
                        <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-slate-50 rounded-xl transition-all"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={(e) => handleDelete(quiz.id, e)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-1 group-hover:text-blue-600 transition-colors">{quiz.title}</h3>
                    <p className="text-sm text-slate-500 mb-6 flex-grow">{quiz.questionCount || 0} Questions</p>
                    <button 
                      onClick={() => handleCreateRoom(quiz.id)}
                      className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-600 transition-all"
                    >
                      <Play className="w-4 h-4" /> Start Host
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
              <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <BrainCircuit className="w-10 h-10 text-slate-300" />
              </div>
              <h3 className="text-lg font-bold text-slate-700">No quizzes yet</h3>
              <p className="text-slate-500 mb-6">Create your first quiz to challenge your friends!</p>
              <Link to="/quiz/create" className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold">
                Create Now <PlusCircle className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <h2 className="text-xl font-extrabold text-slate-800">Recent Activity</h2>
          <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-xl shadow-slate-100/50">
            {user?.quizHistory && user.quizHistory.length > 0 ? (
              <div className="space-y-6">
                {user.quizHistory.slice(0, 5).map((history, idx) => (
                  <div key={idx} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 shrink-0">
                      #{history.rank}
                    </div>
                    <div className="flex-grow min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{history.quizId?.title || 'Unknown Quiz'}</p>
                      <p className="text-xs text-slate-500">{new Date(history.playedAt).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-black text-blue-600">+{history.score}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-slate-400 font-medium italic">No recent games played</p>
              </div>
            )}
            <button className="w-full mt-6 py-3 text-sm font-bold text-blue-600 hover:bg-blue-50 rounded-2xl transition-all border border-blue-100 flex items-center justify-center gap-2">
              View History <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-gradient-to-br from-blue-600 to-purple-700 rounded-[2.5rem] p-8 text-white shadow-xl shadow-blue-100 flex flex-col justify-between overflow-hidden relative">
            <div className="absolute -right-8 -bottom-8 opacity-10">
              <BrainCircuit className="w-40 h-40" />
            </div>
            <div className="relative z-10">
              <h3 className="text-lg font-bold mb-2">Upgrade to Pro</h3>
              <p className="text-xs text-blue-100/80 mb-6 leading-relaxed">Unlimited quizzes, detailed analytics, and custom themes for your rooms.</p>
              <button className="px-5 py-2.5 bg-white text-blue-700 rounded-xl text-sm font-black shadow-lg">Learn More</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

const StatCard = ({ icon, label, value, color }) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    pink: 'bg-pink-50 text-pink-600',
  };
  
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-md flex items-center gap-5">
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${colors[color]}`}>
        {icon}
      </div>
      <div>
        <p className="text-slate-500 font-bold text-xs uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-black text-slate-800">{value}</p>
      </div>
    </div>
  );
};

export default Dashboard;
