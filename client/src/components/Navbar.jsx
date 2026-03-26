import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, LayoutDashboard, BrainCircuit } from 'lucide-react';
import { motion } from 'framer-motion';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-blue-100/50 px-4 md:px-8 py-3 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2 group">
        <motion.div
          whileHover={{ rotate: 15 }}
          className="bg-blue-600 p-1.5 rounded-lg shadow-lg shadow-blue-200"
        >
          <BrainCircuit className="text-white w-6 h-6" />
        </motion.div>
        <span className="text-xl font-bold bg-gradient-to-r from-blue-700 to-purple-700 bg-clip-text text-transparent">
          QuizFlow
        </span>
      </Link>

      <div className="flex items-center gap-4">
        {user ? (
          <>
            <Link 
              to="/dashboard" 
              className="hidden md:flex items-center gap-2 text-slate-600 hover:text-blue-600 font-medium transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </Link>
            
            <div className="h-8 w-[1px] bg-slate-200 hidden md:block"></div>

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-slate-700">{user.name}</p>
                <p className="text-xs text-slate-500">{user.totalScore} pts</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/dashboard')}
                className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-md shadow-blue-100"
              >
                {user.name.charAt(0).toUpperCase()}
              </motion.button>
              
              <button 
                onClick={logout}
                className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link 
              to="/login" 
              className="px-4 py-2 text-slate-600 font-medium hover:text-blue-600 transition-colors"
            >
              Login
            </Link>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link 
                to="/register" 
                className="px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all"
              >
                Get Started
              </Link>
            </motion.div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
