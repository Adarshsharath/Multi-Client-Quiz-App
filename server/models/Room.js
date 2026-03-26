// models/Room.js - Live quiz room schema
const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  socketId: String,
  score: { type: Number, default: 0 },
  rank: { type: Number, default: 0 },
  answeredCurrentQuestion: { type: Boolean, default: false },
  correctAnswers: { type: Number, default: 0 },
  streak: { type: Number, default: 0 },
});

const submissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  questionIndex: Number,
  selectedAnswer: Number, // 0-3
  isCorrect: Boolean,
  timeTaken: Number, // seconds
  pointsEarned: { type: Number, default: 0 },
});

const roomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hostSocketId: String,
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    players: [playerSchema],
    currentQuestionIndex: {
      type: Number,
      default: -1, // -1 means quiz hasn't started
    },
    status: {
      type: String,
      enum: ['waiting', 'active', 'paused', 'ended'],
      default: 'waiting',
    },
    submissions: [submissionSchema],
    questionStartTime: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Room', roomSchema);
