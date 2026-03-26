// routes/quiz.js - Quiz CRUD routes
const express = require('express');
const router = express.Router();
const {
  createQuiz,
  getMyQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
} = require('../controllers/quizController');
const { protect } = require('../middleware/auth');

router.use(protect); // All quiz routes are protected

router.post('/', createQuiz);
router.get('/my', getMyQuizzes);
router.get('/:id', getQuizById);
router.put('/:id', updateQuiz);
router.delete('/:id', deleteQuiz);

module.exports = router;
