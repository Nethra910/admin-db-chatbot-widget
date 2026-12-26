import axios from "axios";

const isDev = import.meta.env.DEV;
const backendUrl = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/$/, "");
const apiKey = import.meta.env.VITE_ADMIN_API_KEY || "";

// Locally: use "/api" so vite.config.js proxy forwards requests and injects X-API-Key.
// Production (Render): call VITE_BACKEND_URL directly and attach X-API-Key header.
const api = axios.create({
  baseURL: isDev ? "/api" : backendUrl,
  headers: {
    "Content-Type": "application/json",
    ...(!isDev && apiKey ? { "X-API-Key": apiKey } : {}),
  },
});

export async function getHistory(threadId) {
  const { data } = await api.get(`/history/${encodeURIComponent(threadId)}`);
  return data;
}

export async function deleteThread(threadId) {
  try {
    await api.delete(`/threads/${encodeURIComponent(threadId)}`);
  } catch (error) {
    // Already deleted (for example in another tab) counts as success.
    if (error.response?.data?.detail !== "Thread not found.") throw error;
  }
}

export async function listThreads(limit = 20) {
  const { data } = await api.get("/threads", { params: { limit } });
  return data;
}

// POSTs to a streaming endpoint and resolves with the final result.
async function postStream(path, body, { signal, onEvent }) {
  let response;
  try {
    response = await api.post(path, body, {
      adapter: "fetch", // the default XHR adapter cannot stream
      responseType: "stream",
      signal,
    });
  } catch (error) {
    // An error body arrives as a stream too: turn it back into JSON.
    if (error.response?.data instanceof ReadableStream) {
      const data = await new Response(error.response.data)
        .json()
        .catch(() => null);
      if (data?.detail?.message) data.detail = data.detail.message;
      error.response.data = data;
    }
    throw error;
  }

  const reader = response.data.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) throw new Error("The connection closed early.");
      buffer += value;
      const parts = buffer.split("\n\n");
      buffer = parts.pop(); // an event can be split across two chunks

      for (const part of parts) {
        if (!part.startsWith("data: ")) continue;
        const event = JSON.parse(part.slice(6));
        if (event.type === "done")
          return { status: "done", answer: event.answer };
        if (event.type === "approval_required") {
          return { status: "approval_required", details: event.details };
        }
        if (event.type === "error") throw new Error(event.message);
        onEvent(event); // "token" or "tool"
      }
    }
  } catch (error) {
    error.delivered = true; // the server had already accepted the request
    throw error;
  } finally {
    reader.cancel().catch(() => {});
  }
}

export const sendMessage = (message, threadId, options) =>
  postStream("/chat/stream", { message, thread_id: threadId }, options);

export const chatApproval = (approved, threadId, options) =>
  postStream(
    "/chat/approve/stream",
    { thread_id: threadId, approved },
    options,
  );
