import { useState } from "react";
import Chat from "./components/Chat.jsx";
import Sidebar from "./components/Sidebar.jsx";

const newThread = () => ({ id: crypto.randomUUID(), isNew: true });

export default function App() {
  const [thread, setThread] = useState(newThread);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // bump to reload the sidebar

  function handleDeleted(id) {
    if (id === thread.id) setThread(newThread()); // the open chat is gone
    setRefreshKey((n) => n + 1);
  }
  return (
    <div className="flex h-screen bg-slate-100 text-slate-900">
      <Sidebar
        activeId={thread.id}
        disabled={busy}
        refreshKey={refreshKey}
        onSelect={(id) => setThread({ id, isNew: false })}
        onNew={() => setThread(newThread())}
      />
      {/* key: each thread starts with fresh state */}
      <Chat
        key={thread.id}
        threadId={thread.id}
        isNew={thread.isNew}
        onBusyChange={setBusy}
        onSaved={() => setRefreshKey((n) => n + 1)}
      />
    </div>
  );
}
