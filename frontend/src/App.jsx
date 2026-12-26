import { useEffect, useLayoutEffect, useState } from "react";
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

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const close = (e) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  function openThread(next) {
    setThread(next);
    setMenuOpen(false);
  }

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
    <div className="flex h-dvh overflow-hidden bg-white text-gray-900 dark:bg-[#0a0f18] dark:text-slate-50 antialiased">
      <div
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
        className={`fixed inset-0 z-20 bg-black/50 transition-opacity duration-200 ease-out motion-reduce:transition-none lg:hidden ${menuOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <Sidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeId={thread.id}
        disabled={busy}
        refreshKey={refreshKey}
        onSelect={(id) => openThread({ id, isNew: false })}
        onNew={() => openThread(newThread())}
        onDeleted={handleDeleted}
      />
      {/* key: each thread starts with fresh state */}
      <Chat
        key={thread.id}
        threadId={thread.id}
        isNew={thread.isNew}
        dark={dark}
        onToggleTheme={toggleTheme}
        onOpenMenu={() => setMenuOpen(true)}
        onBusyChange={setBusy}
        onSaved={() => setRefreshKey((n) => n + 1)}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
