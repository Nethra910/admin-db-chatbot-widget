import json
import secrets
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from fastapi.security import APIKeyHeader
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command

from app.agent.graph import app_graph, checkpointer
from app.agent.schemas import ApprovalRequest, ChatRequest
from app.config import ADMIN_API_KEY

router = APIRouter()
key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def require_admin(key: str | None = Depends(key_header)):
    if not key or not secrets.compare_digest(key.encode(), ADMIN_API_KEY.encode()):
        raise HTTPException(401, "Admin API key required.")


def make_config(thread_id: str) -> dict:
    return {"configurable": {"thread_id": thread_id}, "recursion_limit": 25}


def is_waiting(config: dict) -> bool:
    return any(task.interrupts for task in app_graph.get_state(config).tasks)


def pending_approval(config: dict):
    for task in app_graph.get_state(config).tasks:
        if task.interrupts:
            return task.interrupts[0].value
    return None


def close_open_tool_calls(config: dict):
    """A stopped run can leave a tool call with no reply, which the model API rejects."""
    messages = app_graph.get_state(config).values.get("messages", [])
    if messages and getattr(messages[-1], "tool_calls", None):
        replies = [
            ToolMessage(content="Cancelled by the user.", tool_call_id=c["id"], name=c["name"])
            for c in messages[-1].tool_calls
        ]
        app_graph.update_state(config, {"messages": replies}, as_node="approval")


def run_graph(payload, config: dict) -> dict:
    try:
        result = app_graph.invoke(payload, config)
    except Exception:
        raise HTTPException(502, "The assistant could not complete the request.")
    if "__interrupt__" in result:
        return {"status": "approval_required", "details": result["__interrupt__"][0].value}
    return {"status": "done", "answer": result["messages"][-1].content}


def sse(event: dict) -> str:
    return f"data: {json.dumps(event, default=str)}\n\n"


def event_stream(payload, config: dict):
    try:
        for mode, data in app_graph.stream(payload, config, stream_mode=["messages", "updates"]):
            if mode == "messages":
                chunk, meta = data
                if meta.get("langgraph_node") in ("chat_node", "sql_agent") and chunk.type != "tool":
                    if isinstance(chunk.content, str) and chunk.content:
                        yield sse({"type": "token", "text": chunk.content})
            else:
                update = data.get("sql_agent") or {}
                if any(getattr(m, "tool_calls", None) for m in update.get("messages", [])):
                    yield sse({"type": "tool", "label": "Querying the database…"})
        waiting = pending_approval(config)
        if waiting:
            yield sse({"type": "approval_required", "details": waiting})
        else:
            answer = app_graph.get_state(config).values["messages"][-1].content
            yield sse({"type": "done", "answer": answer})
    except Exception as e:
        print("Stream failed:", repr(e))
        yield sse({"type": "error", "message": "The assistant could not complete the request."})


def visible_messages(messages) -> list[dict]:
    """Only what the admin saw: questions and final answers, no tool traffic."""
    items = []
    for m in messages:
        if m.type == "human":
            items.append({"role": "user", "content": m.content})
        elif m.type == "ai" and m.content and not m.tool_calls:
            items.append({"role": "assistant", "content": m.content})
    return items


@router.post("/chat", dependencies=[Depends(require_admin)])
def chat_endpoint(req: ChatRequest):
    config = make_config(req.thread_id)
    if is_waiting(config):
        raise HTTPException(409, "Approve or reject the pending request first.")
    return run_graph({"messages": [HumanMessage(content=req.message)]}, config)


@router.post("/chat/approve", dependencies=[Depends(require_admin)])
def approve_endpoint(req: ApprovalRequest):
    config = make_config(req.thread_id)
    if not is_waiting(config):
        raise HTTPException(409, "Nothing is waiting for approval.")
    return run_graph(Command(resume=req.approved), config)


@router.post("/chat/stream", dependencies=[Depends(require_admin)])
def chat_stream(req: ChatRequest):
    config = make_config(req.thread_id)
    waiting = pending_approval(config)
    if waiting:
        raise HTTPException(409, {"message": "Approve or reject the pending request first.", "pending": waiting})
    close_open_tool_calls(config)
    payload = {"messages": [HumanMessage(content=req.message)]}
    return StreamingResponse(event_stream(payload, config), media_type="text/event-stream")


@router.post("/chat/approve/stream", dependencies=[Depends(require_admin)])
def approve_stream(req: ApprovalRequest):
    config = make_config(req.thread_id)
    if not pending_approval(config):
        raise HTTPException(409, {"message": "Nothing is waiting for approval.", "pending": None})
    return StreamingResponse(event_stream(Command(resume=req.approved), config), media_type="text/event-stream")


@router.get("/history/{thread_id}", dependencies=[Depends(require_admin)])
def get_history(thread_id: str):
    snapshot = app_graph.get_state(make_config(thread_id))
    messages = snapshot.values.get("messages", [])
    if not messages:
        raise HTTPException(404, "Thread not found.")
    pending = next((t.interrupts[0].value for t in snapshot.tasks if t.interrupts), None)
    return {"thread_id": thread_id, "messages": visible_messages(messages), "pending": pending}


@router.get("/threads", dependencies=[Depends(require_admin)])
def list_threads(limit: int = Query(20, ge=1, le=100)):
    with checkpointer.cursor(transaction=False) as cur:  # newest first
        cur.execute(
            "SELECT thread_id FROM checkpoints WHERE thread_id NOT LIKE 'eval-%' "
            "GROUP BY thread_id ORDER BY MAX(checkpoint_id) DESC LIMIT ?",
            (limit,),
        )
        ids = [row[0] for row in cur.fetchall()]

    threads = []
    for thread_id in ids:
        messages = app_graph.get_state(make_config(thread_id)).values.get("messages", [])
        first = next((m.content for m in messages if m.type == "human"), None)
        if first:
            threads.append({"id": thread_id, "title": first[:40]})
    return {"threads": threads}


@router.delete("/threads/{thread_id}", status_code=204, dependencies=[Depends(require_admin)])
def delete_thread(thread_id: str):
    if not checkpointer.get_tuple(make_config(thread_id)):
        raise HTTPException(404, "Thread not found.")
    checkpointer.delete_thread(thread_id)
