// models/Quiz.js - Quiz schema with embedded questions
const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
  },
  options: {
    type: [String],
    required: true,
    validate: [(arr) => arr.length === 4, 'Must have exactly 4 options'],
  },
  correctAnswer: {
    type: Number, // Index 0-3 of the correct option
    required: true,
    min: 0,
    max: 3,
  },
  explanation: {
    type: String,
    default: '',
  },
  imageUrl: {
    type: String,
    default: '',
  },
  timeLimit: {
    type: Number,
    default: 15, // seconds
  },
  points: {
    type: Number,
    default: 100,
  },
});

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    questions: [questionSchema],
    isPublic: {
      type: Boolean,
      default: false,
    },
    totalPlays: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);
