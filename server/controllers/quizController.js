// controllers/quizController.js - Quiz CRUD operations
const Joi = require('joi');
const Quiz = require('../models/Quiz');

const questionSchema = Joi.object({
  question: Joi.string().required(),
  options: Joi.array().items(Joi.string()).length(4).required(),
  correctAnswer: Joi.number().min(0).max(3).required(),
  explanation: Joi.string().allow('').optional(),
  imageUrl: Joi.string().allow('').optional(),
  timeLimit: Joi.number().min(5).max(60).default(15),
  points: Joi.number().default(100),
});

// @desc    Create a new quiz
// @route   POST /api/quiz
// @access  Private
const createQuiz = async (req, res) => {
  const schema = Joi.object({
    title: Joi.string().required(),
    description: Joi.string().allow('').optional(),
    questions: Joi.array().items(questionSchema).min(1).required(),
    isPublic: Joi.boolean().default(false),
  });

  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });

  try {
    const quiz = await Quiz.create({
      ...req.body,
      hostId: req.user._id,
    });

    res.status(201).json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create quiz.' });
  }
};

// @desc    Get all quizzes created by current user
// @route   GET /api/quiz/my
// @access  Private
const getMyQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ hostId: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, quizzes });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch quizzes.' });
  }
};

// @desc    Get single quiz by ID
// @route   GET /api/quiz/:id
// @access  Private
const getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('hostId', 'name email');
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });
    res.json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch quiz.' });
  }
};

// @desc    Update quiz
// @route   PUT /api/quiz/:id
// @access  Private
const updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, hostId: req.user._id });
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found or unauthorized.' });

    Object.assign(quiz, req.body);
    await quiz.save();

    res.json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update quiz.' });
  }
};

// @desc    Delete quiz
// @route   DELETE /api/quiz/:id
// @access  Private
const deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findOneAndDelete({ _id: req.params.id, hostId: req.user._id });
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found or unauthorized.' });
    res.json({ success: true, message: 'Quiz deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete quiz.' });
  }
};

module.exports = { createQuiz, getMyQuizzes, getQuizById, updateQuiz, deleteQuiz };
