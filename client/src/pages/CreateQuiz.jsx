import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Trash2, Save, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const CreateQuiz = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState([
    { question: '', options: ['', '', '', ''], correctAnswer: 0, timeLimit: 15, points: 100 }
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const addQuestion = () => {
    setQuestions([
      ...questions,
      { question: '', options: ['', '', '', ''], correctAnswer: 0, timeLimit: 15, points: 100 }
    ]);
  };

  const removeQuestion = (index) => {
    if (questions.length === 1) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestion = (index, field, value) => {
    const newQuestions = [...questions];
    newQuestions[index][field] = value;
    setQuestions(newQuestions);
  };

  const updateOption = (qIdx, oIdx, value) => {
    const newQuestions = [...questions];
    newQuestions[qIdx].options[oIdx] = value;
    setQuestions(newQuestions);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return toast.error('Please enter a quiz title');
    
    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].question.trim()) return toast.error(`Question ${i + 1} text is missing`);
      if (questions[i].options.some(opt => !opt.trim())) return toast.error(`Question ${i + 1} has empty options`);
    }

    setIsSubmitting(true);
    try {
      await api.post('/quizzes', { title, description, questions });
      toast.success('Quiz created successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create quiz');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50/50 pb-20">
      <div className="container mx-auto px-4 max-w-4xl py-10">
        <button 
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-8 group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold">Back to Dashboard</span>
        </button>

        <form onSubmit={handleSubmit} className="space-y-10">
          <section className="bg-white p-8 md:p-10 rounded-[2.5rem] shadow-xl shadow-blue-100/30 border border-slate-100">
            <h1 className="text-3xl font-black text-slate-800 mb-8">Create New Quiz</h1>
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 ml-1">Quiz Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. World Geography Challenge"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-bold text-lg"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 ml-1">Description (Optional)</label>
                <textarea
                  placeholder="Tell players what this quiz is about..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                />
              </div>
            </div>
          </section>

          <div className="space-y-8">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-3 ml-2">
              <CheckCircle2 className="text-emerald-500 w-6 h-6" />
              Questions ({questions.length})
            </h2>

            <AnimatePresence initial={false}>
              {questions.map((q, qIdx) => (
                <motion.div
                  key={qIdx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-blue-100/20 border border-slate-100 relative group"
                >
                  <div className="flex justify-between items-center mb-6">
                    <span className="bg-blue-600 text-white w-10 h-10 rounded-xl flex items-center justify-center font-black">
                      {qIdx + 1}
                    </span>
                    <button 
                      type="button"
                      onClick={() => removeQuestion(qIdx)}
                      className="text-slate-300 hover:text-red-500 transition-colors p-2"
                      title="Remove question"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-600 ml-1 uppercase tracking-wider">Question Text</label>
                      <input
                        type="text"
                        required
                        placeholder="What is the capital of France?"
                        value={q.question}
                        onChange={(e) => updateQuestion(qIdx, 'question', e.target.value)}
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-bold"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} className="space-y-1">
                          <div 
                            className={`flex items-center gap-3 p-1 rounded-2xl border transition-all ${
                              q.correctAnswer === oIdx 
                                ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-500/10' 
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => updateQuestion(qIdx, 'correctAnswer', oIdx)}
                              className={`w-10 h-10 rounded-xl font-bold transition-all shadow-sm ${
                                q.correctAnswer === oIdx 
                                  ? 'bg-blue-600 text-white' 
                                  : 'bg-white text-slate-400 hover:bg-blue-100/50 hover:text-blue-600'
                              }`}
                            >
                              {String.fromCharCode(65 + oIdx)}
                            </button>
                            <input
                              type="text"
                              required
                              placeholder={`Option ${oIdx + 1}`}
                              value={opt}
                              onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                              className="flex-grow bg-transparent border-none focus:ring-0 p-3 font-semibold text-slate-700"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-4 pt-4 border-t border-slate-100">
                      <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="text-xs font-bold text-slate-500 uppercase">Time (s)</span>
                        <input
                          type="number"
                          min="5"
                          max="60"
                          value={q.timeLimit}
                          onChange={(e) => updateQuestion(qIdx, 'timeLimit', parseInt(e.target.value))}
                          className="w-12 bg-transparent border-none focus:ring-0 font-bold p-0 text-blue-600"
                        />
                      </div>
                      <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="text-xs font-bold text-slate-500 uppercase">Points</span>
                        <select
                          value={q.points}
                          onChange={(e) => updateQuestion(qIdx, 'points', parseInt(e.target.value))}
                          className="bg-transparent border-none focus:ring-0 font-bold p-0 text-blue-600 cursor-pointer"
                        >
                          <option value={100}>100 pts</option>
                          <option value={200}>200 pts</option>
                          <option value={500}>500 pts</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={addQuestion}
              className="w-full py-6 border-4 border-dashed border-slate-200 rounded-[2.5rem] flex items-center justify-center gap-3 text-slate-400 hover:text-blue-600 hover:border-blue-200 transition-all font-bold hover:bg-slate-50/50"
            >
              <PlusCircle className="w-6 h-6" />
              Add Another Question
            </motion.button>
          </div>

          <div className="sticky bottom-8 left-0 right-0 z-40 px-4">
            <motion.button
              type="submit"
              whileHover={{ y: -5, shadow: '0 20px 40px rgba(79, 70, 229, 0.3)' }}
              whileTap={{ scale: 0.98 }}
              disabled={isSubmitting}
              className="w-full max-w-lg mx-auto py-5 bg-blue-600 text-white rounded-[2rem] font-black text-xl shadow-2xl shadow-blue-200 flex items-center justify-center gap-3 transition-all disabled:opacity-70 flex px-8"
            >
              {isSubmitting ? (
                <div className="w-7 h-7 border-4 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="w-6 h-6" />
                  Save and Publish Quiz
                </>
              )}
            </motion.button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateQuiz;
