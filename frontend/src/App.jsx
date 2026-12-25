import { useLayoutEffect, useState } from "react";
import Chat from "./components/Chat.jsx";
import Sidebar from "./components/Sidebar.jsx";

const newThread = () => ({ id: crypto.randomUUID(), isNew: true });

function initialDark() {
  try {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
  } catch {
    // storage blocked: fall back to the system setting
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export default function App() {
  const [dark, setDark] = useState(initialDark);
  const [thread, setThread] = useState(newThread);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // bump to reload the sidebar

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  function toggleTheme() {
    setDark(!dark);
    try {
      localStorage.setItem("theme", dark ? "light" : "dark");
    } catch {
      // the choice just won't be remembered
    }
  }

  function handleDeleted(id) {
    if (id === thread.id) setThread(newThread()); // the open chat is gone
    setRefreshKey((n) => n + 1);
  }
  return (
    <div className="flex h-dvh overflow-hidden bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100 antialiased">
      <Sidebar
        activeId={thread.id}
        disabled={busy}
        refreshKey={refreshKey}
        onSelect={(id) => setThread({ id, isNew: false })}
        onNew={() => setThread(newThread())}
        onDeleted={handleDeleted}
      />
      {/* key: each thread starts with fresh state */}
      <Chat
        key={thread.id}
        threadId={thread.id}
        isNew={thread.isNew}
        dark={dark}
        onToggleTheme={toggleTheme}
        onBusyChange={setBusy}
        onSaved={() => setRefreshKey((n) => n + 1)}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
