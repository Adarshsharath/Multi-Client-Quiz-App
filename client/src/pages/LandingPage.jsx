import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Play, PlusCircle, Award, Users, ArrowRight } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="relative min-h-[calc(100-4rem)] overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full -z-10 pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-100/50 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-100/50 rounded-full blur-[120px]" />
      </div>

      {/* Hero Section */}
      <section className="container mx-auto px-4 pt-20 pb-16">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="px-4 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm font-bold border border-blue-100 inline-block mb-6">
              Real-time Multiplayer Experience
            </span>
            <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-8">
              Quiz with friends, <br />
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent italic">
                Dominate the Board!
              </span>
            </h1>
            <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Create custom quizzes, launch live rooms, and compete in real-time. 
              The ultimate platform for teachers, trainers, and knowledge seekers.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to="/quiz/create"
                  className="w-full sm:w-auto px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-xl shadow-blue-200 flex items-center gap-2 hover:bg-blue-700 transition-all"
                >
                  <PlusCircle className="w-5 h-5" />
                  Create a Quiz
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to="/join"
                  className="w-full sm:w-auto px-8 py-4 bg-white text-slate-800 rounded-2xl font-bold border border-slate-200 shadow-lg shadow-slate-100 flex items-center gap-2 hover:bg-slate-50 transition-all"
                >
                  <Play className="w-5 h-5 text-blue-600" />
                  Join a Game
                </Link>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <FeatureCard 
            icon={<Users className="w-10 h-10 text-blue-600" />}
            title="Multiplayer Rooms"
            description="Built on WebSockets for instant synchronization. Join via unique 6-digit codes."
            delay={0.2}
          />
          <FeatureCard 
            icon={<Award className="w-10 h-10 text-purple-600" />}
            title="Live Leaderboard"
            description="Animated rankings that update as soon as you submit your answer. Feel the heat!"
            delay={0.3}
          />
          <FeatureCard 
            icon={<Play className="w-10 h-10 text-pink-600" />}
            title="Interactive Host"
            description="Hosts control the flow—start, pause, or skip questions with ease from the dashboard."
            delay={0.4}
          />
        </div>
      </section>

      {/* Footer / CTA banner */}
      <section className="container mx-auto px-4 py-16">
        <div className="bg-gradient-to-r from-blue-600 to-purple-700 rounded-[2.5rem] p-10 md:p-16 text-center text-white relative overflow-hidden shadow-2xl shadow-blue-200">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl" />
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to challenge your network?</h2>
            <Link to="/register" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-700 rounded-2xl font-bold hover:bg-blue-50 transition-colors">
              Get Started for Free <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

const FeatureCard = ({ icon, title, description, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay }}
    className="p-8 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-100/50 hover:shadow-blue-100 transition-all flex flex-col gap-4 text-center md:text-left"
  >
    <div className="bg-slate-50 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto md:mx-0 shadow-inner">
      {icon}
    </div>
    <h3 className="text-xl font-bold text-slate-800 mt-2">{title}</h3>
    <p className="text-slate-600 leading-relaxed">{description}</p>
  </motion.div>
);

export default LandingPage;
