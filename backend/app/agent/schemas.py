from typing import Literal
from pydantic import BaseModel, Field

class RouteDecision(BaseModel):
    intent: Literal["database", "chat"] = Field(
        description="Choose 'database' if the user asks for data, counts, or records; otherwise 'chat'."
    )

class SQLOutput(BaseModel):
    reasoning: str = Field(description="Brief logic for the SQL query")
    sql: str = Field(description="Valid read-only SELECT query")

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    thread_id: str

class ApprovalRequest(BaseModel):
    thread_id: str
    approved: bool