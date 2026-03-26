// socket/socketHandler.js - Core real-time WebSocket event handling
// Demonstrates: WebSocket communication, broadcasting, client concurrency, TCP persistent connections, room-based events

const Room = require('../models/Room');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Helper: generate unique 6-char room code
const generateRoomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
};

// Helper: compute sorted leaderboard from players array
const buildLeaderboard = (players) => {
  return [...players]
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({
      userId: p.userId,
      name: p.name,
      score: p.score,
      rank: i + 1,
      correctAnswers: p.correctAnswers,
      streak: p.streak,
    }));
};

// Map of roomCode -> timer handle (to clear timers on disconnect)
const questionTimers = {};

const socketHandler = (io) => {
  // Middleware: Authenticate socket connections via JWT
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`🔌 Client connected: ${socket.id} (User: ${socket.userId})`);

    // ─────────────────────────────────────────────
    // EVENT: createRoom
    // Host creates a quiz room. Server generates unique code.
    // ─────────────────────────────────────────────
    socket.on('createRoom', async ({ quizId }, callback) => {
      try {
        const quiz = await Quiz.findById(quizId);
        if (!quiz) return callback({ success: false, message: 'Quiz not found.' });

        // Generate unique room code
        let roomCode;
        let exists = true;
        while (exists) {
          roomCode = generateRoomCode();
          exists = await Room.findOne({ roomCode: roomCode ? roomCode.toUpperCase() : "" });
        }

        const room = await Room.create({
          roomCode,
          hostId: socket.userId,
          hostSocketId: socket.id,
          quizId,
          players: [],
          status: 'waiting',
        });

        // Join the socket room (room-based broadcasting)
        socket.join(roomCode);
        socket.roomCode = roomCode;
        socket.isHost = true;

        console.log(`🏠 Room created: ${roomCode} by host ${socket.userId}`);
        callback({ success: true, roomCode, roomId: room._id });
      } catch (err) {
        console.error('createRoom error:', err);
        callback({ success: false, message: 'Failed to create room.' });
      }
    });

    // ─────────────────────────────────────────────
    // EVENT: joinRoom
    // Player joins a room using the 6-char code.
    // ─────────────────────────────────────────────
    socket.on('joinRoom', async ({ roomCode, playerName }, callback) => {
      try {
        const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
        if (!room) return callback({ success: false, message: 'Room not found.' });
        
        // Allow joining if status is waiting OR if player is already in room (reconnection/navigation)
        const existingPlayer = room.players.find((p) => p.userId?.toString() === socket.userId);
        
        if (room.status !== 'waiting' && !existingPlayer) {
          return callback({ success: false, message: 'Quiz already started.' });
        }

        if (!existingPlayer) {
          room.players.push({
            userId: socket.userId,
            name: playerName,
            socketId: socket.id,
            score: 0,
            answeredCurrentQuestion: false,
          });
          await room.save();
        } else {
          // Reconnect: update socket ID
          existingPlayer.socketId = socket.id;
          await room.save();
        }

        socket.join(roomCode.toUpperCase());
        socket.roomCode = roomCode.toUpperCase();
        socket.isHost = false;

        // Fetch quiz info
        const quiz = await Quiz.findById(room.quizId).select('title description questions');

        // Prepare current question if active
        let currentQuestion = null;
        if (room.status === 'active' && room.currentQuestionIndex >= 0) {
          const q = quiz.questions[room.currentQuestionIndex];
          const now = new Date();
          const elapsed = Math.floor((now - new Date(room.questionStartTime)) / 1000);
          const timeLimit = q.timeLimit || 15;
          
          currentQuestion = {
            questionIndex: room.currentQuestionIndex,
            totalQuestions: quiz.questions.length,
            question: q.question,
            options: q.options,
            timeLimit: timeLimit,
            timeLeft: Math.max(0, timeLimit - elapsed),
            points: q.points || 100,
            imageUrl: q.imageUrl || '',
          };
        }

        // Notify host: player joined
        io.to(roomCode.toUpperCase()).emit('playerJoined', {
          players: room.players.map((p) => ({ userId: p.userId, name: p.name, score: p.score })),
          newPlayer: playerName,
        });

        console.log(`👤 Player ${playerName} joined room ${roomCode}`);
        callback({
          success: true,
          roomCode: roomCode.toUpperCase(),
          quiz: { title: quiz.title, description: quiz.description, questionCount: quiz.questions.length },
          players: room.players.map((p) => ({ name: p.name, score: p.score })),
          currentQuestion,
          status: room.status,
        });
      } catch (err) {
        console.error('joinRoom error:', err);
        callback({ success: false, message: 'Failed to join room.' });
      }
    });

    // ─────────────────────────────────────────────
    // EVENT: startQuiz
    // Host starts the quiz. Broadcasts first question to all room members.
    // ─────────────────────────────────────────────
    socket.on('startQuiz', async ({ roomCode }, callback) => {
      try {
        const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
        if (!room) return callback({ success: false, message: 'Room not found.' });
        if (room.hostId.toString() !== socket.userId) {
          return callback({ success: false, message: 'Only host can start the quiz.' });
        }

        const quiz = await Quiz.findById(room.quizId);

        room.status = 'active';
        room.currentQuestionIndex = 0;
        // Reset answered flags
        room.players.forEach((p) => (p.answeredCurrentQuestion = false));
        room.questionStartTime = new Date();
        await room.save();

        const currentQ = quiz.questions[0];

        // Broadcast first question to ALL clients in room (key networking demo!)
        io.to(roomCode.toUpperCase()).emit('newQuestion', {
          questionIndex: 0,
          totalQuestions: quiz.questions.length,
          question: currentQ.question,
          options: currentQ.options,
          timeLimit: currentQ.timeLimit || 15,
          points: currentQ.points || 100,
          imageUrl: currentQ.imageUrl || '',
        });

        console.log(`🚀 Quiz started in room ${roomCode}`);

        // Auto-advance after time limit (server-side timer)
        scheduleNextQuestion(io, roomCode.toUpperCase(), quiz, 0);

        callback({ success: true });
      } catch (err) {
        console.error('startQuiz error:', err);
        callback({ success: false, message: 'Failed to start quiz.' });
      }
    });

    // ─────────────────────────────────────────────
    // EVENT: submitAnswer
    // Player submits an answer. Server validates, scores, broadcasts stats.
    // ─────────────────────────────────────────────
    socket.on('submitAnswer', async ({ roomCode, questionIndex, selectedAnswer, timeTaken }, callback) => {
      try {
        const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
        if (!room) return callback({ success: false, message: 'Room not active.' });

        const quiz = await Quiz.findById(room.quizId);
        const question = quiz.questions[questionIndex];
        const player = room.players.find((p) => p.userId?.toString() === socket.userId);

        if (!player) return callback({ success: false, message: 'Player not found.' });
        if (player.answeredCurrentQuestion) return callback({ success: false, message: 'Already answered.' });

        // Validate answer
        const isCorrect = selectedAnswer === question.correctAnswer;
        let pointsEarned = 0;

        if (isCorrect) {
          // Speed bonus: more points for faster answers
          const speedBonus = Math.max(0, Math.floor((question.timeLimit - timeTaken) / question.timeLimit * 50));
          pointsEarned = (question.points || 100) + speedBonus;
          player.score += pointsEarned;
          player.correctAnswers = (player.correctAnswers || 0) + 1;
          player.streak = (player.streak || 0) + 1;
        } else {
          player.streak = 0;
        }

        player.answeredCurrentQuestion = true;

        // Record submission
        room.submissions.push({
          userId: socket.userId,
          questionIndex,
          selectedAnswer,
          isCorrect,
          timeTaken,
          pointsEarned,
        });

        await room.save();

        // Compute answer stats for current question (for host display)
        const questionSubmissions = room.submissions.filter((s) => s.questionIndex === questionIndex);
        const answerCounts = [0, 0, 0, 0];
        questionSubmissions.forEach((s) => {
          if (s.selectedAnswer >= 0 && s.selectedAnswer <= 3) answerCounts[s.selectedAnswer]++;
        });

        // Broadcast answer stats to ALL in room (host sees the bar chart)
        io.to(roomCode.toUpperCase()).emit('answerStats', {
          questionIndex,
          answerCounts,
          totalAnswered: questionSubmissions.length,
          totalPlayers: room.players.length,
          correctAnswer: question.correctAnswer,
        });

        // Broadcast updated leaderboard
        const leaderboard = buildLeaderboard(room.players);
        io.to(roomCode.toUpperCase()).emit('updateLeaderboard', { leaderboard });

        callback({
          success: true,
          isCorrect,
          correctAnswer: question.correctAnswer,
          pointsEarned,
          explanation: question.explanation,
          newScore: player.score,
        });

        // If all players answered, advance immediately
        const allAnswered = room.players.every((p) => p.answeredCurrentQuestion);
        if (allAnswered) {
          clearTimeout(questionTimers[roomCode]);
          setTimeout(() => advanceQuestion(io, roomCode, quiz, questionIndex), 3000);
        }
      } catch (err) {
        console.error('submitAnswer error:', err);
        callback({ success: false, message: 'Failed to submit answer.' });
      }
    });

    // ─────────────────────────────────────────────
    // EVENT: nextQuestion (manual host advance)
    // ─────────────────────────────────────────────
    socket.on('nextQuestion', async ({ roomCode }, callback) => {
      try {
        const room = await Room.findOne({ roomCode });
        if (!room) return callback({ success: false, message: 'Room not found.' });
        if (room.hostId.toString() !== socket.userId) {
          return callback({ success: false, message: 'Only host can advance questions.' });
        }

        const quiz = await Quiz.findById(room.quizId);
        clearTimeout(questionTimers[roomCode]);
        await advanceQuestion(io, roomCode, quiz, room.currentQuestionIndex);
        callback({ success: true });
      } catch (err) {
        callback({ success: false, message: 'Failed to advance question.' });
      }
    });

    // ─────────────────────────────────────────────
    // EVENT: kickPlayer
    // Host removes a player from the room.
    // ─────────────────────────────────────────────
    socket.on('kickPlayer', async ({ roomCode, targetUserId }, callback) => {
      try {
        const room = await Room.findOne({ roomCode });
        if (!room || room.hostId.toString() !== socket.userId) {
          return callback({ success: false, message: 'Unauthorized.' });
        }

        const kicked = room.players.find((p) => p.userId?.toString() === targetUserId);
        if (kicked) {
          // Notify the kicked player
          io.to(kicked.socketId).emit('kicked', { message: 'You were removed by the host.' });
          room.players = room.players.filter((p) => p.userId?.toString() !== targetUserId);
          await room.save();

          io.to(roomCode.toUpperCase()).emit('playerJoined', {
            players: room.players.map((p) => ({ userId: p.userId, name: p.name, score: p.score })),
          });
        }

        callback({ success: true });
      } catch (err) {
        callback({ success: false, message: 'Failed to kick player.' });
      }
    });

    // ─────────────────────────────────────────────
    // EVENT: endQuiz (host manually ends)
    // ─────────────────────────────────────────────
    socket.on('endQuiz', async ({ roomCode }, callback) => {
      try {
        const room = await Room.findOne({ roomCode });
        if (!room || room.hostId.toString() !== socket.userId) {
          return callback({ success: false, message: 'Unauthorized.' });
        }
        clearTimeout(questionTimers[roomCode]);
        await endQuiz(io, room);
        callback({ success: true });
      } catch (err) {
        callback({ success: false, message: 'Failed to end quiz.' });
      }
    });

    // ─────────────────────────────────────────────
    // Handle disconnect
    // ─────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected: ${socket.id}`);
    });
  });
};

// ─────────────────────────────────────────────
// Helper: Schedule auto-advance after time limit
// ─────────────────────────────────────────────
const scheduleNextQuestion = (io, roomCode, quiz, currentIndex) => {
  const timeLimit = (quiz.questions[currentIndex]?.timeLimit || 15) * 1000;

  questionTimers[roomCode] = setTimeout(async () => {
    // Show correct answer first (3 second reveal)
    const currentQ = quiz.questions[currentIndex];
    io.to(roomCode.toUpperCase()).emit('revealAnswer', {
      questionIndex: currentIndex,
      correctAnswer: currentQ.correctAnswer,
      explanation: currentQ.explanation,
    });

    setTimeout(() => advanceQuestion(io, roomCode, quiz, currentIndex), 3000);
  }, timeLimit);
};

// ─────────────────────────────────────────────
// Helper: Advance to next question or end quiz
// ─────────────────────────────────────────────
const advanceQuestion = async (io, roomCode, quiz, currentIndex) => {
  const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
  if (!room || room.status !== 'active') return;

  const nextIndex = currentIndex + 1;

  if (nextIndex >= quiz.questions.length) {
    // Quiz finished
    await endQuiz(io, room);
    return;
  }

  // Reset answered flags for next question
  room.players.forEach((p) => (p.answeredCurrentQuestion = false));
  room.currentQuestionIndex = nextIndex;
  room.questionStartTime = new Date();
  await room.save();

  const nextQ = quiz.questions[nextIndex];

  // Broadcast next question to all players simultaneously
  io.to(roomCode.toUpperCase()).emit('newQuestion', {
    questionIndex: nextIndex,
    totalQuestions: quiz.questions.length,
    question: nextQ.question,
    options: nextQ.options,
    timeLimit: nextQ.timeLimit || 15,
    points: nextQ.points || 100,
    imageUrl: nextQ.imageUrl || '',
  });

  scheduleNextQuestion(io, roomCode, quiz, nextIndex);
};

// ─────────────────────────────────────────────
// Helper: End quiz, save stats, broadcast final results
// ─────────────────────────────────────────────
const endQuiz = async (io, room) => {
  room.status = 'ended';
  await room.save();

  const leaderboard = buildLeaderboard(room.players);

  // Update user stats in DB
  await Promise.all(
    room.players.map(async (player) => {
      const rank = leaderboard.find((l) => l.userId?.toString() === player.userId?.toString())?.rank;
      await User.findByIdAndUpdate(player.userId, {
        $inc: { totalScore: player.score, quizzesPlayed: 1 },
        $push: {
          quizHistory: {
            quizId: room.quizId,
            score: player.score,
            rank: rank || 0,
            playedAt: new Date(),
          },
        },
      });
    })
  );

  // Broadcast final results to all clients in room
  io.to(room.roomCode).emit('quizEnded', {
    leaderboard,
    message: '🎉 Quiz Complete!',
  });

  delete questionTimers[room.roomCode];
  console.log(`🏁 Quiz ended in room ${room.roomCode}`);
};

module.exports = socketHandler;
