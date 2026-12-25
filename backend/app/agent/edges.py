from langgraph.graph import END, START, StateGraph
from langgraph.types import RetryPolicy

from app.agent.nodes import tool_node,chat_node,after_agent,after_approval,intent_router,sql_agent_node,approval_node,route_intent 
from app.agent.state import AgentState


retry = RetryPolicy(max_attempts=3)
workflow = StateGraph(AgentState)


workflow.add_node("intent_router", intent_router, retry_policy=retry)
workflow.add_node("chat_node", chat_node, retry_policy=retry)
workflow.add_node("sql_agent", sql_agent_node, retry_policy=retry)
workflow.add_node("approval", approval_node)
workflow.add_node("tools", tool_node)

workflow.add_edge(START, "intent_router")
workflow.add_conditional_edges("intent_router", route_intent, ["sql_agent", "chat_node"])
workflow.add_edge("chat_node", END)
workflow.add_conditional_edges("sql_agent", after_agent, ["approval", END])
workflow.add_conditional_edges("approval", after_approval, ["tools", END])
workflow.add_edge("tools", "sql_agent")

