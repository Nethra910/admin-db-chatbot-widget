import sqlite3
from langgraph.checkpoint.sqlite import SqliteSaver
from app.agent.edges import workflow

conn = sqlite3.connect(
    "chat_memory.db",
    check_same_thread=False
)
checkpointer = SqliteSaver(conn)

app_graph = workflow.compile(checkpointer=checkpointer)


