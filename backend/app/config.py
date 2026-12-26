import os 
from dotenv import load_dotenv
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL")
ALLOWED_TABLES=os.getenv("ALLOWED_TABLES")
ADMIN_API_KEY = os.getenv("ADMIN_API_KEY")
ALLOWED_ORIGINS=os.getenv("ALLOWED_ORIGINS")

