from fastapi import FastAPI

app = FastAPI(
    title="Database Admin Chatbot",
    description="API for the Database Admin Chatbot",
    version="0.1.0",
)

@app.get("/health")
def health_check():
    return {"status": "ok"}
