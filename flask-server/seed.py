import eventlet
eventlet.monkey_patch()

from app import app, db, User, Quiz, Question, bcrypt
from datetime import datetime

def seed_database():
    with app.app_context():
        # Drop and recreate tables (Clear existing data)
        db.drop_all()
        db.create_all()

        print("Creating seed data...")

        # 1. Create a Host User
        hashed_pw = bcrypt.generate_password_hash('password123').decode('utf-8')
        host = User(
            name='Alice Host',
            email='alice@example.com',
            password=hashed_pw
        )
        db.session.add(host)
        
        # 2. Create a Player User
        player = User(
            name='Bob Player',
            email='bob@example.com',
            password=hashed_pw
        )
        db.session.add(player)
        db.session.commit()

        # 3. Create a Quiz
        quiz1 = Quiz(
            title='General Knowledge Quiz',
            description='Test your knowledge on various topics.',
            host_id=host.id,
            is_public=True
        )
        db.session.add(quiz1)
        db.session.commit()

        # 4. Add Questions to Quiz 1
        q1 = Question(
            quiz_id=quiz1.id,
            question_text='What is the capital of France?',
            option_a='London',
            option_b='Berlin',
            option_c='Paris',
            option_d='Madrid',
            correct_answer=2, # index for 'Paris'
            explanation='Paris is the capital and most populous city of France.',
            time_limit=15,
            points=100
        )
        q2 = Question(
            quiz_id=quiz1.id,
            question_text='Which planet is known as the Red Planet?',
            option_a='Earth',
            option_b='Mars',
            option_c='Jupiter',
            option_d='Saturn',
            correct_answer=1, # index for 'Mars'
            explanation='Mars appears red due to iron oxide on its surface.',
            time_limit=15,
            points=100
        )
        db.session.add_all([q1, q2])

        # 5. Create another Quiz
        quiz2 = Quiz(
            title='React & Web Development',
            description='A quick quiz about modern web frameworks.',
            host_id=host.id,
            is_public=True
        )
        db.session.add(quiz2)
        db.session.commit()

        q3 = Question(
            quiz_id=quiz2.id,
            question_text='What does JSX stand for?',
            option_a='JavaScript Extra',
            option_b='JavaScript XML',
            option_c='JavaScript Extension',
            option_d='None of the above',
            correct_answer=1,
            explanation='JSX stands for JavaScript XML.',
            time_limit=20,
            points=150
        )
        db.session.add(q3)
        
        db.session.commit()
        print("Database seeded successfully!")

if __name__ == '__main__':
    seed_database()
