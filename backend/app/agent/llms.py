from langchain_groq import ChatGroq
from app.config import GROQ_MODEL
from app.agent.schemas import RouteDecision
from app.agent.tools import DB_TOOLS
llm = ChatGroq(
    model = GROQ_MODEL,
    temperature=0
)

sql_agent_llm = llm.bind_tools(DB_TOOLS)

router_llm = llm.with_structured_output(RouteDecision,method="function_calling")