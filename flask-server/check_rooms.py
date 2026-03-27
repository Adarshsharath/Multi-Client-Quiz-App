from app import app
from models import Room, User, Quiz
with app.app_context():
    print("Rooms:", [r.room_code for r in Room.query.all()])
    print("Quizzes:", [q.title for q in Quiz.query.all()])
    print("Users:", [u.name for u in User.query.all()])
