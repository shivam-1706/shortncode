import React, { useEffect, useState, useRef } from "react";

// Shortncode Dashboard - Single-file React component
// Tailwind CSS assumed available in the environment.
// Drop this into a Vite/CRA project as src/App.jsx (or adapt to your setup).

export default function ShortncodeDashboard() {
  // --- Persistent state using localStorage ---
  const useLocalState = (key, initial) => {
    const [state, setState] = useState(() => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : initial;
      } catch (e) {
        console.error("localState parse error", e);
        return initial;
      }
    });
    useEffect(() => {
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch (e) {
        console.error("localState save error", e);
      }
    }, [key, state]);
    return [state, setState];
  };

  // TODOS
  const [todos, setTodos] = useLocalState("sc_todos", []);
  const [newTodo, setNewTodo] = useState("");

  // QUICK NOTES / JOURNAL
  const [notes, setNotes] = useLocalState("sc_notes", "");

  // HABITS (name -> {count, lastDone})
  const [habits, setHabits] = useLocalState("sc_habits", [
    { id: 1, name: "Meditate 10m", doneToday: false, streak: 0 },
    { id: 2, name: "Exercise", doneToday: false, streak: 0 }
  ]);

  // POMODORO / FOCUS TIMER
  const [mode, setMode] = useLocalState("sc_mode", "work"); // work / short / long
  const [durations] = useState({ work: 25 * 60, short: 5 * 60, long: 15 * 60 });
  const [secondsLeft, setSecondsLeft] = useLocalState("sc_seconds", durations.work);
  const [isRunning, setIsRunning] = useLocalState("sc_running", false);
  const timerRef = useRef(null);

  // STATS
  const [sessions, setSessions] = useLocalState("sc_sessions", { total: 0, today: 0 });

  // THEME
  const [dark, setDark] = useLocalState("sc_theme_dark", false);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSecondsLeft(s => {
          if (s <= 1) {
            // finished
            clearInterval(timerRef.current);
            setIsRunning(false);
            handleSessionComplete();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning]);

  useEffect(() => {
    // when mode changes, reset seconds
    setSecondsLeft(durations[mode]);
    setIsRunning(false);
  }, [mode]);

  function handleSessionComplete() {
    // add to sessions
    setSessions(s => ({ ...s, total: s.total + 1 }));
    // auto-switch: if work -> short, else if short -> work
    if (mode === "work") setMode("short");
    else setMode("work");
    // small desktop notification if allowed
    if (window.Notification && Notification.permission === "granted") {
      new Notification("Shortncode: Session complete", { body: "Good job—take a break or start the next session." });
    }
  }

  // permission helper
  const askNotification = async () => {
    if (window.Notification) await Notification.requestPermission();
  };

  // TODO handling
  function addTodo() {
    if (!newTodo.trim()) return;
    const t = { id: Date.now(), text: newTodo.trim(), done: false };
    setTodos([t, ...todos]);
    setNewTodo("");
  }
  function toggleTodo(id) {
    setTodos(todos.map(t => (t.id === id ? { ...t, done: !t.done } : t)));
  }
  function deleteTodo(id) {
    setTodos(todos.filter(t => t.id !== id));
  }

  // HABITS
  function toggleHabit(id) {
    setHabits(habits.map(h => {
      if (h.id !== id) return h;
      const doneToday = !h.doneToday;
      return { ...h, doneToday, streak: doneToday ? h.streak + 1 : 0 };
    }));
  }
  function addHabit(name) {
    const id = Date.now();
    setHabits([{ id, name, doneToday: false, streak: 0 }, ...habits]);
  }

  // SIMPLE STATS: percent of todos done
  const todoStats = (() => {
    if (!todos.length) return 0;
    const done = todos.filter(t => t.done).length;
    return Math.round((done / todos.length) * 100);
  })();

  // Helpers for display
  function fmtSeconds(s) {
    const mm = Math.floor(s / 60).toString().padStart(2, "0");
    const ss = (s % 60).toString().padStart(2, "0");
    return `${mm}:${ss}`;
  }

  // QUICK ACTIONS: add sample tasks
  function quickPopulate() {
    setTodos([
      { id: Date.now() + 1, text: "Read 10 pages of a book", done: false },
      { id: Date.now() + 2, text: "Practice coding - 1 hour (DSA)", done: false },
      { id: Date.now() + 3, text: "Gym / Bodyweight workout", done: false }
    ]);
  }

  return (
    <div className={`${dark ? "bg-gray-900 text-gray-100" : "bg-white text-gray-900"} min-h-screen p-6`}> 
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">shortncode — your focus & action dashboard</h1>
            <p className="text-sm opacity-80">A lean personal OS: focus timer, todo list, quick notes, habits.</p>
          </div>
          <div className="flex gap-3 items-center">
            <button onClick={() => setDark(d => !d)} className="px-3 py-1 rounded border">{dark ? "Light" : "Dark"}</button>
            <button onClick={askNotification} className="px-3 py-1 rounded border">Enable notifications</button>
            <button onClick={quickPopulate} className="px-3 py-1 rounded bg-green-500 text-white">Quick Start</button>
          </div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left column: Pomodoro + Motivator */}
          <section className="md:col-span-1 space-y-4">
            <div className="p-4 rounded-xl shadow">
              <h2 className="font-semibold">Focus Timer</h2>
              <div className="mt-3 text-center">
                <div className="text-5xl font-mono">{fmtSeconds(secondsLeft)}</div>
                <div className="mt-3 flex justify-center gap-2">
                  <button className={`px-3 py-1 rounded ${mode==="work"?"bg-blue-600 text-white":"border"}`} onClick={()=>setMode('work')}>Work</button>
                  <button className={`px-3 py-1 rounded ${mode==="short"?"bg-blue-600 text-white":"border"}`} onClick={()=>setMode('short')}>Short</button>
                  <button className={`px-3 py-1 rounded ${mode==="long"?"bg-blue-600 text-white":"border"}`} onClick={()=>setMode('long')}>Long</button>
                </div>
                <div className="mt-4 flex justify-center gap-3">
                  <button onClick={()=>setIsRunning(r=>!r)} className="px-4 py-2 rounded border">{isRunning?"Pause":"Start"}</button>
                  <button onClick={()=>{setIsRunning(false); setSecondsLeft(durations[mode]);}} className="px-4 py-2 rounded border">Reset</button>
                </div>
                <div className="mt-3 text-sm opacity-80">Sessions completed: {sessions.total}</div>
              </div>
            </div>

            <div className="p-4 rounded-xl shadow">
              <h2 className="font-semibold">Motivator</h2>
              <Motivator />
            </div>

            <div className="p-4 rounded-xl shadow">
              <h2 className="font-semibold">Habits</h2>
              <div className="mt-3 space-y-2">
                {habits.map(h => (
                  <div key={h.id} className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{h.name}</div>
                      <div className="text-xs opacity-70">Streak: {h.streak}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={()=>toggleHabit(h.id)} className={`px-3 py-1 rounded ${h.doneToday?"bg-green-500 text-white":"border"}`}>{h.doneToday?"Done":"Mark"}</button>
                    </div>
                  </div>
                ))}
                <AddHabit onAdd={(name)=>addHabit(name)} />
              </div>
            </div>
          </section>

          {/* Middle column: Todos */}
          <section className="md:col-span-1 space-y-4">
            <div className="p-4 rounded-xl shadow">
              <h2 className="font-semibold">To‑Do List — progress {todoStats}%</h2>
              <div className="mt-3">
                <div className="flex gap-2">
                  <input value={newTodo} onChange={e=>setNewTodo(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addTodo()} className="flex-1 px-3 py-2 border rounded" placeholder="Add task and press Enter" />
                  <button onClick={addTodo} className="px-3 py-2 rounded bg-blue-600 text-white">Add</button>
                </div>
                <div className="mt-3 space-y-2">
                  {todos.map(t=> (
                    <div key={t.id} className="flex items-center justify-between border p-2 rounded">
                      <div className="flex items-center gap-3">
                        <input type="checkbox" checked={t.done} onChange={()=>toggleTodo(t.id)} />
                        <div className={`${t.done? 'line-through opacity-70' : ''}`}>{t.text}</div>
                      </div>
                      <div>
                        <button onClick={()=>deleteTodo(t.id)} className="px-2 py-1 rounded border">Delete</button>
                      </div>
                    </div>
                  ))}
                  {todos.length===0 && <div className="text-sm opacity-70">No tasks yet — try Quick Start</div>}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl shadow">
              <h2 className="font-semibold">Daily Planner</h2>
              <p className="text-sm opacity-70 mt-2">Simple checklist for today.</p>
              <DailyPlanner todos={todos} setTodos={setTodos} />
            </div>
          </section>

          {/* Right column: Notes & Settings */}
          <section className="md:col-span-1 space-y-4">
            <div className="p-4 rounded-xl shadow">
              <h2 className="font-semibold">Quick Journal</h2>
              <textarea value={notes} onChange={e=>setNotes(e.target.value)} className="w-full h-40 mt-3 p-2 border rounded" placeholder="What are you focusing on? Write 3 things you're grateful for..." />
              <div className="mt-2 text-sm opacity-70">Saved automatically.</div>
            </div>

            <div className="p-4 rounded-xl shadow">
              <h2 className="font-semibold">Progress & Tips</h2>
              <div className="mt-3 text-sm">
                <p>Todo progress: {todoStats}% complete.</p>
                <p>Sessions completed: {sessions.total}.</p>
                <ol className="list-decimal ml-5 mt-2 text-sm opacity-80">
                  <li>Start the timer for focused work — 25 minutes.</li>
                  <li>When done, take a short break and mark habits.</li>
                  <li>Keep the dashboard open as your "focus hub".</li>
                </ol>
              </div>
            </div>

            <div className="p-4 rounded-xl shadow">
              <h2 className="font-semibold">Export / Reset</h2>
              <div className="mt-3 flex flex-col gap-2">
                <button onClick={()=>{navigator.clipboard.writeText(JSON.stringify({todos,notes,habits,sessions})); alert('Copied JSON to clipboard')}} className="px-3 py-2 rounded border">Copy JSON backup</button>
                <button onClick={()=>{localStorage.clear(); location.reload()}} className="px-3 py-2 rounded border text-red-600">Reset everything</button>
              </div>
            </div>
          </section>
        </main>

        <footer className="mt-8 text-sm opacity-70 text-center">Built for learning — shortncode.online</footer>
      </div>
    </div>
  );
}

// --- Small helper components ---
function Motivator() {
  const quotes = [
    "Work deep. Ship often.",
    "Progress > perfection.",
    "Focus is the new intelligence.",
    "Do the hard thing first."
  ];
  const [i, setI] = useState(0);
  useEffect(()=>{ const t = setInterval(()=>setI(i=> (i+1)%quotes.length), 6000); return ()=>clearInterval(t)},[]);
  return (
    <div className="text-center">
      <div className="italic">"{quotes[i]}"</div>
      <button onClick={()=>setI((i+1)%quotes.length)} className="mt-3 px-3 py-1 rounded border">Next</button>
    </div>
  );
}

function AddHabit({onAdd}){
  const [v,setV] = useState("");
  return (
    <div className="flex gap-2">
      <input value={v} onChange={e=>setV(e.target.value)} className="flex-1 px-2 py-1 border rounded" placeholder="New habit" />
      <button onClick={()=>{ if(v.trim()){ onAdd(v.trim()); setV(""); }}} className="px-2 py-1 rounded border">Add</button>
    </div>
  )
}

function DailyPlanner({todos, setTodos}){
  const todayKey = `sc_today_${new Date().toDateString()}`;
  const [todayList, setTodayList] = useState(()=>{
    try{
      const raw = localStorage.getItem(todayKey); return raw? JSON.parse(raw):[];
    }catch(e){return []}
  });
  useEffect(()=>{ localStorage.setItem(todayKey, JSON.stringify(todayList)) }, [todayList]);

  function addToToday(text){ if(!text) return; setTodayList([{id:Date.now(),text,done:false}, ...todayList]) }
  function toggle(id){ setTodayList(todayList.map(t=> t.id===id?{...t,done: !t.done}:t)) }
  function attachToTodos(item){ setTodos([{id:Date.now(),text:item.text,done:false}, ...todos]); }

  return (
    <div>
      <div className="flex gap-2">
        <input placeholder="Add today's task" onKeyDown={e=> e.key==='Enter' && addToToday(e.target.value) && (e.target.value='')} className="flex-1 px-2 py-1 border rounded" />
      </div>
      <div className="mt-3 space-y-2">
        {todayList.map(t=> (
          <div key={t.id} className="flex items-center justify-between border p-2 rounded">
            <div className="flex items-center gap-3">
              <input type="checkbox" checked={t.done} onChange={()=>toggle(t.id)} />
              <div className={`${t.done? 'line-through opacity-70' : ''}`}>{t.text}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={()=>attachToTodos(t)} className="px-2 py-1 rounded border">To Todos</button>
            </div>
          </div>
        ))}
        {todayList.length===0 && <div className="text-sm opacity-70">No items for today.</div>}
      </div>
    </div>
  )
}
