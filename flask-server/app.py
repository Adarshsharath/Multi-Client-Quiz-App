import eventlet
eventlet.monkey_patch()

from flask import Flask, request, jsonify, session
from flask_socketio import emit, join_room, leave_room
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, decode_token
from extensions import db, socketio, jwt, bcrypt, cors
import os
import random
import string
from datetime import datetime, timedelta

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///quiz_platform.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET', 'quiz_platform_super_secret_jwt_key_2024')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)

# Initialize Extensions
db.init_app(app)
socketio.init_app(app)
jwt.init_app(app)
bcrypt.init_app(app)
cors.init_app(app)

from models import User, Quiz, Question, QuizHistory, Room, RoomPlayer, Submission

# --- Helpers ---
def generate_room_code():
    chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    return ''.join(random.choice(chars) for _ in range(6))

def build_leaderboard(players):
    sorted_players = sorted(players, key=lambda p: p.score, reverse=True)
    return [
        {
            "userId": p.user_id,
            "name": p.name,
            "score": p.score,
            "rank": i + 1,
            "correctAnswers": p.correct_answers,
            "streak": p.streak
        }
        for i, p in enumerate(sorted_players)
    ]

# --- Auth Routes ---
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not name or not email or not password:
        return jsonify({"success": False, "message": "All fields are required"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"success": False, "message": "Email already registered"}), 400

    hashed_pw = bcrypt.generate_password_hash(password).decode('utf-8')
    user = User(name=name, email=email, password=hashed_pw)
    db.session.add(user)
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    return jsonify({
        "success": True,
        "message": "Registration successful!",
        "token": token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "totalScore": user.total_score,
            "quizzesPlayed": user.quizzes_played
        }
    }), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')

    user = User.query.filter_by(email=email).first()
    if not user or not bcrypt.check_password_hash(user.password, password):
        return jsonify({"success": False, "message": "Invalid email or password"}), 401

    token = create_access_token(identity=str(user.id))
    return jsonify({
        "success": True,
        "message": "Login successful!",
        "token": token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "totalScore": user.total_score,
            "quizzesPlayed": user.quizzes_played
        }
    }), 200

@app.route('/api/auth/me', methods=['GET'])
@jwt_required()
def get_me():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404
    
    history = []
    for h in user.quiz_history:
        quiz = Quiz.query.get(h.quiz_id)
        history.append({
            "quizId": h.quiz_id,
            "title": quiz.title if quiz else "Deleted Quiz",
            "score": h.score,
            "rank": h.rank,
            "playedAt": h.played_at.isoformat()
        })

    return jsonify({
        "success": True,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "totalScore": user.total_score,
            "quizzesPlayed": user.quizzes_played,
            "quizHistory": history
        }
    }), 200

# --- Quiz Routes ---
@app.route('/api/quizzes', methods=['GET'])
def get_quizzes():
    quizzes = Quiz.query.filter_by(is_public=True).all()
    return jsonify({
        "success": True,
        "quizzes": [{
            "id": q.id,
            "title": q.title,
            "description": q.description,
            "hostName": q.host.name,
            "questionCount": len(q.questions)
        } for q in quizzes]
    }), 200

@app.route('/api/quizzes/my', methods=['GET'])
@jwt_required()
def get_my_quizzes():
    user_id = get_jwt_identity()
    quizzes = Quiz.query.filter_by(host_id=int(user_id)).all()
    return jsonify({
        "success": True,
        "quizzes": [{
            "id": q.id,
            "title": q.title,
            "description": q.description,
            "questionCount": len(q.questions)
        } for q in quizzes]
    }), 200

@app.route('/api/quizzes/<int:quiz_id>', methods=['DELETE'])
@jwt_required()
def delete_quiz(quiz_id):
    user_id = get_jwt_identity()
    quiz = Quiz.query.get(quiz_id)
    if not quiz:
        return jsonify({"success": False, "message": "Quiz not found"}), 404
    if quiz.host_id != int(user_id):
        return jsonify({"success": False, "message": "Unauthorized"}), 403
    
    db.session.delete(quiz)
    db.session.commit()
    return jsonify({"success": True, "message": "Quiz deleted"}), 200

@app.route('/api/quizzes/<int:quiz_id>', methods=['GET'])
def get_quiz(quiz_id):
    q = Quiz.query.get(quiz_id)
    if not q:
        return jsonify({"success": False, "message": "Quiz not found"}), 404
    
    return jsonify({
        "id": q.id,
        "title": q.title,
        "description": q.description,
        "questions": [{
            "question": question.question_text,
            "options": [question.option_a, question.option_b, question.option_c, question.option_d],
            "correctAnswer": question.correct_answer,
            "explanation": question.explanation,
            "timeLimit": question.time_limit,
            "points": question.points
        } for question in q.questions]
    }), 200

# Placeholder for creating quiz - keeping it simple for now
@app.route('/api/quizzes', methods=['POST'])
@jwt_required()
def create_quiz():
    data = request.json
    user_id = get_jwt_identity()
    
    quiz = Quiz(
        title=data.get('title'),
        description=data.get('description', ''),
        host_id=int(user_id)
    )
    db.session.add(quiz)
    
    for q_data in data.get('questions', []):
        question = Question(
            quiz=quiz,
            question_text=q_data.get('question'),
            option_a=q_data.get('options')[0],
            option_b=q_data.get('options')[1],
            option_c=q_data.get('options')[2],
            option_d=q_data.get('options')[3],
            correct_answer=q_data.get('correctAnswer'),
            explanation=q_data.get('explanation', ''),
            time_limit=q_data.get('timeLimit', 15),
            points=q_data.get('points', 100)
        )
        db.session.add(question)
    
    db.session.commit()
    return jsonify({"success": True, "quizId": quiz.id}), 201

# --- SocketIO Handlers ---
from flask_jwt_extended import decode_token

@socketio.on('connect')
def handle_connect(auth=None):
    print(f"Client connected with auth: {auth}")
    if auth and 'token' in auth and auth['token']:
        try:
            token = auth['token']
            # Fix: ensure token is a string
            if isinstance(token, bytes):
                token = token.decode('utf-8')
            decoded = decode_token(token)
            user_id = decoded['sub']
            from flask import session
            session['user_id'] = user_id
            print(f"Socket authenticated for user {user_id}")
        except Exception as e:
            print(f"Socket auth failed: {e}")
    else:
        print("Socket connected without auth (guest)")

@socketio.on('createRoom')
def handle_create_room(data):
    quiz_id = data.get('quizId')
    from flask import session
    user_id = session.get('user_id', 1) # Fallback for now
    
    room_code = generate_room_code()
    room = Room(room_code=room_code, host_id=user_id, quiz_id=quiz_id, status='waiting')
    db.session.add(room)
    db.session.commit()
    
    join_room(room_code)
    return {"success": True, "roomCode": room_code, "roomId": room.id}

@socketio.on('joinRoom')
def handle_join_room(data):
    room_code = data.get('roomCode').upper()
    player_name = data.get('playerName')
    
    room = Room.query.filter_by(room_code=room_code).first()
    if not room:
        return {"success": False, "message": "Room not found"}
    
    from flask import session
    user_id = session.get('user_id')
    
    # Check if player already in room (by name or user_id)
    player = None
    if user_id:
        player = RoomPlayer.query.filter_by(room_id=room.id, user_id=user_id).first()
    else:
        player = RoomPlayer.query.filter_by(room_id=room.id, name=player_name).first()
        
    if player:
        player.socket_id = request.sid
        player.name = player_name
    else:
        player = RoomPlayer(room_id=room.id, name=player_name, socket_id=request.sid, user_id=user_id)
        db.session.add(player)
    
    db.session.commit()
    
    join_room(room_code)
    
    emit('playerJoined', {
        'players': [{"name": p.name, "score": p.score} for p in room.players],
        'newPlayer': player_name
    }, to=room_code)
    
    quiz = Quiz.query.get(room.quiz_id)
    current_question = None
    if room.status == 'active' and room.current_question_index >= 0:
        if 0 <= room.current_question_index < len(quiz.questions):
            q = quiz.questions[room.current_question_index]
            
            elapsed = 0
            if room.question_start_time:
                elapsed = (datetime.utcnow() - room.question_start_time).total_seconds()
            
            current_question = {
                "questionIndex": room.current_question_index,
                "totalQuestions": len(quiz.questions),
                "question": q.question_text,
                "options": [q.option_a, q.option_b, q.option_c, q.option_d],
                "timeLimit": q.time_limit,
                "timeLeft": max(0, q.time_limit - elapsed),
                "points": q.points
            }

    return {
        "success": True,
        "roomCode": room_code,
        "quiz": {"title": quiz.title, "description": quiz.description, "questionCount": len(quiz.questions)},
        "players": [{"name": p.name, "score": p.score} for p in room.players],
        "status": room.status,
        "currentQuestion": current_question
    }

@socketio.on('nextQuestion')
def handle_next_question(data):
    room_code = data.get('roomCode').upper()
    advance_question(room_code)
    return {"success": True}

@socketio.on('startQuiz')
def handle_start_quiz(data):
    room_code = data.get('roomCode').upper()
    room = Room.query.filter_by(room_code=room_code).first()
    
    if not room: return {"success": False}
    
    room.status = 'active'
    room.current_question_index = 0
    room.question_start_time = datetime.utcnow()
    db.session.commit()
    
    quiz = Quiz.query.get(room.quiz_id)
    question = quiz.questions[0]
    
    emit('newQuestion', {
        "questionIndex": 0,
        "totalQuestions": len(quiz.questions),
        "question": question.question_text,
        "options": [question.option_a, question.option_b, question.option_c, question.option_d],
        "timeLimit": question.time_limit,
        "points": question.points
    }, to=room_code)
    
    return {"success": True}

@socketio.on('submitAnswer')
def handle_submit_answer(data):
    room_code = data.get('roomCode').upper()
    question_index = data.get('questionIndex')
    selected_answer = data.get('selectedAnswer')
    time_taken = data.get('timeTaken')
    
    room = Room.query.filter_by(room_code=room_code).first()
    if not room: return {"success": False, "message": "Room not active"}
    
    quiz = Quiz.query.get(room.quiz_id)
    question = quiz.questions[question_index]
    
    # In a real app, we'd get user_id from socket auth. For now, matching by requesting sid
    player = RoomPlayer.query.filter_by(room_id=room.id, socket_id=request.sid).first()
    if not player: return {"success": False, "message": "Player not found"}
    if player.answered_current_question: return {"success": False, "message": "Already answered"}
    
    is_correct = selected_answer == question.correct_answer
    points_earned = 0
    
    if is_correct:
        # Flat 10 points for correct answer as requested
        points_earned = 10
        player.score += points_earned
        player.correct_answers += 1
        player.streak += 1
    else:
        player.streak = 0
        
    player.answered_current_question = True
    
    submission = Submission(
        room_id=room.id,
        user_id=player.user_id,
        question_index=question_index,
        selected_answer=selected_answer,
        is_correct=is_correct,
        time_taken=time_taken,
        points_earned=points_earned
    )
    db.session.add(submission)
    db.session.commit()
    
    # Send leaderboard update (silent standings)
    leaderboard = build_leaderboard(room.players)
    emit('updateLeaderboard', {'leaderboard': leaderboard}, to=room_code)
    
    # Check if all answered - but DO NOT auto-advance or reveal to everyone yet
    # This allows every player to finish at their own pace.
        
    return {
        "success": True, 
        "isCorrect": is_correct, 
        "correctAnswer": question.correct_answer,
        "pointsEarned": points_earned,
        "explanation": question.explanation,
        "newScore": player.score
    }

@socketio.on('endQuiz')
def handle_end_quiz(data):
    room_code = data.get('roomCode').upper()
    room = Room.query.filter_by(room_code=room_code).first()
    if room:
        end_quiz(room)
    return {"success": True}

@socketio.on('kickPlayer')
def handle_kick_player(data):
    room_code = data.get('roomCode').upper()
    target_user_id = data.get('targetUserId')
    # Logic to kick player (disconnect socket or remove from room)
    # For now, just remove from DB
    player = RoomPlayer.query.filter_by(user_id=target_user_id).first()
    if player:
        db.session.delete(player)
        db.session.commit()
        emit('playerKicked', {'userId': target_user_id}, to=room_code)
    return {"success": True}

def advance_question(room_code):
    with app.app_context():
        room = Room.query.filter_by(room_code=room_code).first()
        if not room or room.status != 'active': return
        
        quiz = Quiz.query.get(room.quiz_id)
        next_index = room.current_question_index + 1
        
        if next_index >= len(quiz.questions):
            end_quiz(room)
            return
            
        for p in room.players:
            p.answered_current_question = False
        room.current_question_index = next_index
        room.question_start_time = datetime.utcnow()
        db.session.commit()
        
        next_q = quiz.questions[next_index]
        socketio.emit('newQuestion', {
            "questionIndex": next_index,
            "totalQuestions": len(quiz.questions),
            "question": next_q.question_text,
            "options": [next_q.option_a, next_q.option_b, next_q.option_c, next_q.option_d],
            "timeLimit": next_q.time_limit,
            "points": next_q.points
        }, to=room_code)

def end_quiz(room):
    room.status = 'ended'
    db.session.commit()
    
    leaderboard = build_leaderboard(room.players)
    socketio.emit('quizEnded', {
        'leaderboard': leaderboard,
        'message': '🎉 Quiz Complete!'
    }, to=room.room_code)

if __name__ == '__main__':
    import ssl
    import os
    import eventlet.green.ssl as eventlet_ssl

    BASE_DIR = os.path.dirname(os.path.abspath(__file__))

    with app.app_context():
        db.create_all()

    print("\n🚀 Quiz Platform Server Starting...")
    print("📍 URL: https://localhost:5000")
    print("✨ Socket.io: Enabled")
    print("🔒 SSL: Enabled")

    listener = eventlet.listen(('0.0.0.0', 5000))
    ssl_listener = eventlet_ssl.wrap_socket(
        listener,
        certfile=os.path.join(BASE_DIR, 'cert.pem'),
        keyfile=os.path.join(BASE_DIR, 'key.pem'),
        server_side=True
    )

    eventlet.wsgi.server(ssl_listener, app)