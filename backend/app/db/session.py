from app.config import DATABASE_URL
from sqlalchemy import create_engine,inspect

engine = create_engine(DATABASE_URL,pool_pre_ping=True)
inspector = inspect(engine)