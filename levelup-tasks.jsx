import { useState, useEffect, useRef, useCallback } from "react";

// ─── Fonts ───────────────────────────────────────────────────────────────────
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600;700;900&family=Rajdhani:wght@300;400;500;600;700&family=Share+Tech+Mono&display=swap";
document.head.appendChild(fontLink);

// ─── Constants ───────────────────────────────────────────────────────────────
const XP_PER_LEVEL = 100;
const PRIORITY_XP = { Low: 10, Medium: 20, High: 40 };
const PRIORITY_COLORS = { Low: "#00ff88", Medium: "#00b4ff", High: "#ff4d6d" };
const RANK_TITLES = [
  { level: 1, title: "E-RANK", subtitle: "Beginner" },
  { level: 5, title: "D-RANK", subtitle: "Warrior" },
  { level: 10, title: "C-RANK", subtitle: "Elite" },
  { level: 15, title: "B-RANK", subtitle: "Hunter" },
  { level: 20, title: "A-RANK", subtitle: "Shadow Monarch" },
  { level: 30, title: "S-RANK", subtitle: "Sovereign" },
];
const SCREENS = ["splash", "login", "dashboard", "tasks", "addTask", "analytics", "notes", "profile"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getRank(level) {
  let rank = RANK_TITLES[0];
  for (const r of RANK_TITLES) if (level >= r.level) rank = r;
  return rank;
}
function getLevelFromXP(xp) { return Math.floor(xp / XP_PER_LEVEL) + 1; }
function getXPInLevel(xp) { return xp % XP_PER_LEVEL; }
function formatDate(d) {
  if (!d) return "";
  const dt = new Date(d);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function todayStr() { return new Date().toISOString().split("T")[0]; }
function uid() { return Math.random().toString(36).slice(2, 10); }

// ─── Local Storage ────────────────────────────────────────────────────────────
function loadState() {
  try {
    const s = localStorage.getItem("levelup_state");
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}
function saveState(state) {
  try { localStorage.setItem("levelup_state", JSON.stringify(state)); } catch {}
}

const DEFAULT_STATE = {
  user: { name: "Hunter", email: "hunter@system.io", xp: 0 },
  tasks: [],
  notes: [],
  notifications: [],
};

// ─── Global CSS ───────────────────────────────────────────────────────────────
const GlobalStyle = () => (
  <style>{`
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #040d1a;
      --bg2: #060f20;
      --glass: rgba(6,20,50,0.55);
      --glass2: rgba(0,180,255,0.06);
      --border: rgba(0,180,255,0.18);
      --border2: rgba(0,255,136,0.18);
      --neon-blue: #00b4ff;
      --neon-green: #00ff88;
      --neon-red: #ff4d6d;
      --neon-gold: #ffd700;
      --text: #e0f0ff;
      --text2: #7ab0cc;
      --shadow-blue: 0 0 20px rgba(0,180,255,0.3);
      --shadow-green: 0 0 20px rgba(0,255,136,0.3);
      --font-display: 'Orbitron', monospace;
      --font-body: 'Rajdhani', sans-serif;
      --font-mono: 'Share Tech Mono', monospace;
      --r: 16px;
      --r-sm: 10px;
    }
    html, body, #root { width: 100%; height: 100%; overflow: hidden; background: var(--bg); }
    body { font-family: var(--font-body); color: var(--text); -webkit-font-smoothing: antialiased; }
    ::-webkit-scrollbar { width: 3px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: var(--neon-blue); border-radius: 2px; }

    @keyframes fadeIn { from { opacity:0; transform:translateY(16px);} to { opacity:1; transform:none;} }
    @keyframes slideUp { from { opacity:0; transform:translateY(40px);} to { opacity:1; transform:none;} }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
    @keyframes glow { 0%,100%{box-shadow: 0 0 10px var(--neon-blue);} 50%{box-shadow: 0 0 30px var(--neon-blue), 0 0 60px rgba(0,180,255,0.3);} }
    @keyframes scanline { from{transform:translateY(-100%)} to{transform:translateY(100vh)} }
    @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes barFill { from{width:0%} to{width:var(--w)} }
    @keyframes ripple { 0%{transform:scale(0);opacity:1} 100%{transform:scale(4);opacity:0} }
    @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
    @keyframes chartBar { from{height:0;opacity:0} to{height:var(--h);opacity:1} }
    @keyframes numberCount { from{opacity:0;transform:scale(0.7)} to{opacity:1;transform:scale(1)} }
    @keyframes swipeHint { 0%,100%{transform:translateX(0)} 50%{transform:translateX(-8px)} }
    @keyframes notifSlide { from{transform:translateX(120%);opacity:0} to{transform:translateX(0);opacity:1} }
    @keyframes notifOut { from{transform:translateX(0);opacity:1} to{transform:translateX(120%);opacity:0} }
    @keyframes xpGain { 0%{transform:translateY(0);opacity:1} 100%{transform:translateY(-60px);opacity:0} }
    @keyframes levelUp { 0%{transform:scale(0.5);opacity:0} 50%{transform:scale(1.2)} 100%{transform:scale(1);opacity:1} }
    @keyframes borderGlow {
      0%,100%{border-color:rgba(0,180,255,0.18)}
      50%{border-color:rgba(0,180,255,0.6)}
    }

    .screen { position:absolute; inset:0; overflow:hidden; display:flex; flex-direction:column; animation: fadeIn 0.4s ease; }
    .scroll { flex:1; overflow-y:auto; overflow-x:hidden; padding-bottom:80px; }
    .glass { background:var(--glass); border:1px solid var(--border); border-radius:var(--r); backdrop-filter:blur(12px); }
    .glass-green { background:rgba(0,255,136,0.05); border:1px solid var(--border2); }
    .neon-text-blue { color:var(--neon-blue); text-shadow: 0 0 10px var(--neon-blue); }
    .neon-text-green { color:var(--neon-green); text-shadow: 0 0 10px var(--neon-green); }
    .neon-text-gold { color:var(--neon-gold); text-shadow: 0 0 10px var(--neon-gold); }
    .btn { display:flex; align-items:center; justify-content:center; gap:8px; padding:12px 24px; border-radius:50px; border:none; cursor:pointer; font-family:var(--font-display); font-size:13px; font-weight:600; letter-spacing:1px; text-transform:uppercase; transition:all 0.2s; position:relative; overflow:hidden; }
    .btn::after { content:''; position:absolute; inset:0; background:rgba(255,255,255,0.1); border-radius:inherit; transform:scale(0); opacity:0; }
    .btn:active::after { animation:ripple 0.4s ease; }
    .btn-primary { background:linear-gradient(135deg,rgba(0,180,255,0.3),rgba(0,255,136,0.15)); border:1px solid var(--neon-blue); color:var(--neon-blue); animation:glow 3s infinite; }
    .btn-primary:hover { background:linear-gradient(135deg,rgba(0,180,255,0.5),rgba(0,255,136,0.25)); transform:translateY(-1px); }
    .btn-green { background:linear-gradient(135deg,rgba(0,255,136,0.2),rgba(0,180,255,0.1)); border:1px solid var(--neon-green); color:var(--neon-green); }
    .btn-red { background:rgba(255,77,109,0.15); border:1px solid var(--neon-red); color:var(--neon-red); }
    .btn-ghost { background:transparent; border:1px solid var(--border); color:var(--text2); }
    .input { width:100%; padding:12px 16px; background:rgba(0,20,50,0.6); border:1px solid var(--border); border-radius:var(--r-sm); color:var(--text); font-family:var(--font-body); font-size:16px; outline:none; transition:border 0.2s; }
    .input:focus { border-color:var(--neon-blue); box-shadow:0 0 10px rgba(0,180,255,0.2); }
    .input::placeholder { color:var(--text2); opacity:0.6; }
    .tag { padding:3px 10px; border-radius:20px; font-size:11px; font-family:var(--font-mono); letter-spacing:1px; text-transform:uppercase; }
    .divider { height:1px; background:linear-gradient(90deg,transparent,var(--border),transparent); margin:16px 0; }
    .badge { display:inline-flex; align-items:center; padding:2px 10px; border-radius:20px; font-size:10px; font-family:var(--font-mono); letter-spacing:1.5px; text-transform:uppercase; }

    /* Bottom Nav */
    .bottom-nav { position:absolute; bottom:0; left:0; right:0; height:70px; background:rgba(4,13,26,0.9); border-top:1px solid var(--border); backdrop-filter:blur(20px); display:flex; align-items:center; justify-content:space-around; padding:0 8px; z-index:100; }
    .nav-item { display:flex; flex-direction:column; align-items:center; gap:4px; padding:8px 12px; border-radius:12px; cursor:pointer; transition:all 0.2s; flex:1; }
    .nav-item.active { background:rgba(0,180,255,0.1); }
    .nav-icon { font-size:20px; transition:transform 0.2s; }
    .nav-item.active .nav-icon { transform:scale(1.2); filter:drop-shadow(0 0 6px var(--neon-blue)); }
    .nav-label { font-size:9px; font-family:var(--font-display); letter-spacing:0.5px; color:var(--text2); text-transform:uppercase; }
    .nav-item.active .nav-label { color:var(--neon-blue); }

    /* XP Bar */
    .xp-bar-track { height:8px; background:rgba(255,255,255,0.06); border-radius:4px; overflow:hidden; position:relative; }
    .xp-bar-fill { height:100%; border-radius:4px; background:linear-gradient(90deg,var(--neon-blue),var(--neon-green)); transition:width 0.8s cubic-bezier(0.34,1.56,0.64,1); box-shadow:0 0 10px var(--neon-blue); position:relative; }
    .xp-bar-fill::after { content:''; position:absolute; right:0; top:-2px; bottom:-2px; width:4px; background:white; border-radius:2px; box-shadow:0 0 8px white; }

    /* Task Card */
    .task-card { position:relative; overflow:hidden; border-radius:var(--r); margin-bottom:12px; transition:transform 0.2s; }
    .task-card:active { transform:scale(0.98); }
    .task-card-inner { background:var(--glass); border:1px solid var(--border); border-radius:var(--r); padding:14px 16px; display:flex; align-items:center; gap:12px; transition:all 0.3s; position:relative; z-index:1; }
    .task-card.completed .task-card-inner { opacity:0.5; }
    .task-card-bg-delete { position:absolute; inset:0; border-radius:var(--r); background:linear-gradient(90deg,transparent,rgba(255,77,109,0.3)); display:flex; align-items:center; justify-content:flex-end; padding-right:20px; }
    .task-card-bg-complete { position:absolute; inset:0; border-radius:var(--r); background:linear-gradient(90deg,rgba(0,255,136,0.3),transparent); display:flex; align-items:center; padding-left:20px; }

    /* Priority indicator */
    .priority-dot { width:10px; height:10px; border-radius:50%; flex-shrink:0; box-shadow:0 0 6px currentColor; }

    /* Scan line effect */
    .scanline { position:absolute; left:0; right:0; height:2px; background:linear-gradient(90deg,transparent,rgba(0,180,255,0.3),transparent); animation:scanline 4s linear infinite; pointer-events:none; z-index:999; }

    /* Notification Toast */
    .toast { position:absolute; top:20px; right:16px; left:16px; z-index:1000; padding:14px 16px; border-radius:var(--r); border:1px solid var(--neon-blue); background:rgba(4,13,26,0.95); backdrop-filter:blur(20px); animation:notifSlide 0.4s ease; }
    .toast.exit { animation:notifOut 0.4s ease forwards; }

    /* XP Popup */
    .xp-popup { position:absolute; top:40%; left:50%; transform:translateX(-50%); font-family:var(--font-display); font-size:24px; color:var(--neon-gold); text-shadow:0 0 20px var(--neon-gold); animation:xpGain 1.5s ease forwards; pointer-events:none; z-index:999; white-space:nowrap; }

    /* Level Up */
    .levelup-overlay { position:absolute; inset:0; z-index:999; background:rgba(0,0,0,0.85); display:flex; align-items:center; justify-content:center; flex-direction:column; gap:16px; animation:fadeIn 0.3s ease; }
    .levelup-badge { animation:levelUp 0.6s cubic-bezier(0.34,1.56,0.64,1); font-family:var(--font-display); text-align:center; }

    /* Chart bars */
    .chart-bar { border-radius:4px 4px 0 0; transition:height 0.6s cubic-bezier(0.34,1.56,0.64,1); }

    /* Splash */
    .splash-ring { position:absolute; border-radius:50%; border:1px solid rgba(0,180,255,0.2); animation:spin 8s linear infinite; }

    /* Select */
    select.input { appearance:none; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%2300b4ff' stroke-width='1.5' fill='none'/%3E%3C/svg%3E"); background-repeat:no-repeat; background-position:right 14px center; padding-right:36px; cursor:pointer; }
    select.input option { background:#040d1a; }

    /* Textarea */
    textarea.input { resize:none; min-height:120px; line-height:1.6; }

    /* Toggle */
    .toggle-group { display:flex; gap:8px; }
    .toggle-btn { flex:1; padding:10px; border-radius:var(--r-sm); border:1px solid var(--border); background:transparent; color:var(--text2); font-family:var(--font-body); font-size:14px; cursor:pointer; transition:all 0.2s; text-align:center; }
    .toggle-btn.active { border-color:var(--neon-blue); color:var(--neon-blue); background:rgba(0,180,255,0.1); }

    /* Shimmer loading */
    @keyframes shimmer { from{background-position:-400px 0} to{background-position:400px 0} }
    .shimmer { background:linear-gradient(90deg,rgba(255,255,255,0.02) 0%,rgba(0,180,255,0.08) 50%,rgba(255,255,255,0.02) 100%); background-size:400px 100%; animation:shimmer 2s infinite; }

    /* Stat card hover */
    .stat-card { transition:transform 0.2s, box-shadow 0.2s; cursor:default; }
    .stat-card:hover { transform:translateY(-2px); box-shadow:var(--shadow-blue); }
  `}</style>
);

// ─── Notification Toast ────────────────────────────────────────────────────────
function Toast({ msg, onClose }) {
  const [exiting, setExiting] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => { setExiting(true); setTimeout(onClose, 400); }, 3000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className={`toast ${exiting ? "exit" : ""}`} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
      <span style={{ fontSize: 18 }}>⚡</span>
      <div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 11, color: "var(--neon-blue)", letterSpacing: 1, marginBottom: 3 }}>SYSTEM ALERT</div>
        <div style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text)" }}>{msg}</div>
      </div>
    </div>
  );
}

// ─── XP Popup ─────────────────────────────────────────────────────────────────
function XPPopup({ xp, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 1500); return () => clearTimeout(t); }, []);
  return <div className="xp-popup">+{xp} XP</div>;
}

// ─── Level Up Overlay ─────────────────────────────────────────────────────────
function LevelUpOverlay({ level, onClose }) {
  const rank = getRank(level);
  return (
    <div className="levelup-overlay" onClick={onClose}>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        {[200, 300, 400].map((s, i) => (
          <div key={i} className="splash-ring" style={{ width: s, height: s, top: "50%", left: "50%", marginTop: -s / 2, marginLeft: -s / 2, animationDelay: `${i * 0.3}s`, opacity: 0.3 }} />
        ))}
      </div>
      <div className="levelup-badge">
        <div style={{ fontFamily: "var(--font-display)", fontSize: 13, color: "var(--neon-blue)", letterSpacing: 4, marginBottom: 8 }}>LEVEL UP</div>
        <div style={{ fontSize: 80, lineHeight: 1 }}>⬆️</div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 48, color: "var(--neon-gold)", textShadow: "0 0 30px var(--neon-gold)", marginTop: 8 }}>
          {level}
        </div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 18, color: "var(--neon-blue)", marginTop: 4 }}>{rank.title}</div>
        <div style={{ fontFamily: "var(--font-body)", fontSize: 16, color: "var(--text2)", marginTop: 4 }}>{rank.subtitle}</div>
        <div style={{ marginTop: 24, fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text2)", letterSpacing: 2 }}>TAP TO CONTINUE</div>
      </div>
    </div>
  );
}

// ─── Splash Screen ────────────────────────────────────────────────────────────
function SplashScreen({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const steps = ["INITIALIZING SYSTEM...", "LOADING HUNTER DATA...", "CALIBRATING XP ENGINE...", "SYSTEM ACTIVATED"];
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(p => {
        const next = p + 1.2;
        if (next >= 100) { clearInterval(interval); setTimeout(onDone, 600); return 100; }
        setStep(Math.floor(next / 25));
        return next;
      });
    }, 30);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="screen" style={{ background: "var(--bg)", alignItems: "center", justifyContent: "center", gap: 32 }}>
      <div className="scanline" />
      <div style={{ position: "relative", width: 180, height: 180 }}>
        {[160, 130, 100].map((s, i) => (
          <div key={i} className="splash-ring" style={{ width: s, height: s, top: (180 - s) / 2, left: (180 - s) / 2, animationDuration: `${6 + i * 2}s`, animationDirection: i % 2 ? "reverse" : "normal" }} />
        ))}
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 36, color: "var(--neon-blue)", textShadow: "0 0 30px var(--neon-blue)", animation: "float 3s ease-in-out infinite" }}>⚡</div>
        </div>
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: "var(--neon-blue)", letterSpacing: 3, textShadow: "0 0 20px var(--neon-blue)" }}>LEVELUP TASKS</div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 3, marginTop: 4 }}>HUNTER PRODUCTIVITY SYSTEM</div>
      </div>
      <div style={{ width: 240 }}>
        <div className="xp-bar-track">
          <div className="xp-bar-fill" style={{ width: `${progress}%` }} />
        </div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-blue)", textAlign: "center", marginTop: 8, letterSpacing: 1, animation: "pulse 1s infinite" }}>
          {steps[Math.min(step, steps.length - 1)]}
        </div>
      </div>
    </div>
  );
}

// ─── Login Screen ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  return (
    <div className="screen" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(0,180,255,0.08) 0%, var(--bg) 60%)", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div className="scanline" />
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 900, color: "var(--neon-blue)", textShadow: "0 0 20px var(--neon-blue)", letterSpacing: 2 }}>⚡ LEVELUP</div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text2)", letterSpacing: 3, marginTop: 4 }}>{isLogin ? "SYSTEM LOGIN" : "REGISTER HUNTER"}</div>
      </div>
      <div className="glass" style={{ width: "100%", maxWidth: 360, padding: 28 }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
          {["LOGIN", "REGISTER"].map((t, i) => (
            <button key={t} className={`toggle-btn ${isLogin === (i === 0) ? "active" : ""}`} onClick={() => setIsLogin(i === 0)}>{t}</button>
          ))}
        </div>
        {!isLogin && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--neon-blue)", letterSpacing: 1, marginBottom: 6 }}>HUNTER NAME</div>
            <input className="input" placeholder="Enter your name" value={name} onChange={e => setName(e.target.value)} />
          </div>
        )}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--neon-blue)", letterSpacing: 1, marginBottom: 6 }}>EMAIL</div>
          <input className="input" type="email" placeholder="hunter@system.io" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--neon-blue)", letterSpacing: 1, marginBottom: 6 }}>PASSWORD</div>
          <input className="input" type="password" placeholder="••••••••" />
        </div>
        <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => onLogin({ name: name || "Hunter", email: email || "hunter@system.io" })}>
          {isLogin ? "ENTER SYSTEM" : "AWAKEN HUNTER"}
        </button>
        <div style={{ textAlign: "center", marginTop: 16, fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 1 }}>
          DEMO: TAP BUTTON TO CONTINUE
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard Screen ─────────────────────────────────────────────────────────
function DashboardScreen({ state, onNavigate }) {
  const { user, tasks } = state;
  const level = getLevelFromXP(user.xp);
  const xpInLevel = getXPInLevel(user.xp);
  const rank = getRank(level);
  const todayTasks = tasks.filter(t => t.dueDate === todayStr());
  const completedToday = todayTasks.filter(t => t.status === "completed").length;
  const allCompleted = tasks.filter(t => t.status === "completed").length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "GOOD MORNING" : hour < 17 ? "GOOD AFTERNOON" : "GOOD EVENING";

  // Weekly data
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ds = d.toISOString().split("T")[0];
    const dayTasks = tasks.filter(t => t.completedAt === ds);
    return { label: DAYS[d.getDay()], count: dayTasks.length, isToday: i === 6 };
  });
  const maxCount = Math.max(...weekDays.map(d => d.count), 1);

  return (
    <div className="screen" style={{ background: "radial-gradient(ellipse at 50% -20%, rgba(0,180,255,0.1) 0%, var(--bg) 50%)" }}>
      <div className="scroll" style={{ padding: "0 16px" }}>
        {/* Header */}
        <div style={{ paddingTop: 52, paddingBottom: 8 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--neon-blue)", letterSpacing: 3, animation: "pulse 2s infinite" }}>{greeting}, HUNTER</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "var(--text)", marginTop: 4 }}>{user.name}</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 2, marginTop: 2 }}>SYSTEM ACTIVATED ◆ ALL SYSTEMS NOMINAL</div>
        </div>

        {/* Level Card */}
        <div className="glass" style={{ padding: 20, marginTop: 16, background: "linear-gradient(135deg, rgba(0,20,60,0.8), rgba(0,40,80,0.6))", borderColor: "rgba(0,180,255,0.35)", position: "relative", overflow: "hidden", animation: "borderGlow 3s infinite" }}>
          <div style={{ position: "absolute", top: -20, right: -20, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,180,255,0.15) 0%, transparent 70%)" }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 2 }}>CURRENT RANK</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 32, fontWeight: 900, color: "var(--neon-blue)", textShadow: "0 0 20px var(--neon-blue)", lineHeight: 1, marginTop: 4 }}>LEVEL {level}</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 13, color: "var(--neon-gold)", letterSpacing: 2, marginTop: 4 }}>{rank.title} · {rank.subtitle}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 28, color: "var(--neon-gold)", textShadow: "0 0 15px var(--neon-gold)" }}>⭐</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-gold)", letterSpacing: 1, marginTop: 4 }}>{user.xp} TOTAL XP</div>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 1 }}>XP PROGRESS</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-blue)" }}>{xpInLevel} / {XP_PER_LEVEL}</div>
            </div>
            <div className="xp-bar-track">
              <div className="xp-bar-fill" style={{ width: `${(xpInLevel / XP_PER_LEVEL) * 100}%` }} />
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 16 }}>
          {[
            { icon: "✅", label: "TODAY", value: completedToday, sub: `/ ${todayTasks.length} tasks`, color: "var(--neon-green)" },
            { icon: "🏆", label: "TOTAL", value: allCompleted, sub: "completed", color: "var(--neon-blue)" },
          ].map((s, i) => (
            <div key={i} className="glass stat-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 22 }}>{s.icon}</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 28, color: s.color, textShadow: `0 0 15px ${s.color}`, marginTop: 8, animation: "numberCount 0.5s ease" }}>{s.value}</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text2)", letterSpacing: 1, marginTop: 2 }}>{s.label} {s.sub}</div>
            </div>
          ))}
        </div>

        {/* Weekly Chart */}
        <div className="glass" style={{ padding: 20, marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 12, color: "var(--text)", letterSpacing: 1 }}>WEEKLY ACTIVITY</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-blue)" }}>LAST 7 DAYS</div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
            {weekDays.map((d, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: "100%", justifyContent: "flex-end" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: d.count > 0 ? "var(--neon-blue)" : "var(--text2)" }}>{d.count || ""}</div>
                <div className="chart-bar" style={{
                  width: "100%",
                  height: `${Math.max((d.count / maxCount) * 60, d.count > 0 ? 6 : 2)}px`,
                  background: d.isToday
                    ? "linear-gradient(180deg, var(--neon-green), var(--neon-blue))"
                    : d.count > 0 ? "rgba(0,180,255,0.4)" : "rgba(255,255,255,0.06)",
                  boxShadow: d.isToday ? "0 0 8px var(--neon-green)" : "none",
                  animationDelay: `${i * 0.08}s`
                }} />
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: d.isToday ? "var(--neon-green)" : "var(--text2)" }}>{d.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Tasks */}
        <div style={{ marginTop: 16, marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 12, color: "var(--text)", letterSpacing: 1 }}>PENDING QUESTS</div>
            <button onClick={() => onNavigate("tasks")} style={{ background: "none", border: "none", color: "var(--neon-blue)", fontFamily: "var(--font-mono)", fontSize: 10, cursor: "pointer", letterSpacing: 1 }}>VIEW ALL →</button>
          </div>
          {tasks.filter(t => t.status !== "completed").slice(0, 3).map(t => (
            <div key={t.id} className="glass" style={{ padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 10 }}>
              <div className="priority-dot" style={{ color: PRIORITY_COLORS[t.priority], backgroundColor: PRIORITY_COLORS[t.priority] }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "var(--font-body)", fontSize: 14, fontWeight: 600 }}>{t.title}</div>
                {t.dueDate && <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", marginTop: 2 }}>DUE {formatDate(t.dueDate).toUpperCase()}</div>}
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-gold)" }}>+{PRIORITY_XP[t.priority]} XP</div>
            </div>
          ))}
          {tasks.filter(t => t.status !== "completed").length === 0 && (
            <div className="glass" style={{ padding: 24, textAlign: "center", color: "var(--text2)", fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: 1 }}>
              NO PENDING QUESTS ◆ ADD TASKS TO LEVEL UP
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Task Card ────────────────────────────────────────────────────────────────
function TaskCard({ task, onComplete, onDelete, onEdit }) {
  const [swipeX, setSwipeX] = useState(0);
  const startX = useRef(null);
  const cardRef = useRef(null);
  const THRESHOLD = 60;

  const handleTouchStart = e => { startX.current = e.touches[0].clientX; };
  const handleTouchMove = e => {
    if (startX.current === null) return;
    const dx = e.touches[0].clientX - startX.current;
    setSwipeX(Math.max(-THRESHOLD * 1.5, Math.min(THRESHOLD * 1.5, dx)));
  };
  const handleTouchEnd = () => {
    if (swipeX < -THRESHOLD) { onDelete(task.id); }
    else if (swipeX > THRESHOLD && task.status !== "completed") { onComplete(task.id); }
    setSwipeX(0);
    startX.current = null;
  };

  const color = PRIORITY_COLORS[task.priority];
  const completed = task.status === "completed";
  return (
    <div className={`task-card ${completed ? "completed" : ""}`} ref={cardRef}
      onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
      {swipeX > 10 && <div className="task-card-bg-complete"><span style={{ color: "var(--neon-green)", fontSize: 20 }}>✓</span></div>}
      {swipeX < -10 && <div className="task-card-bg-delete"><span style={{ color: "var(--neon-red)", fontSize: 18 }}>🗑</span></div>}
      <div className="task-card-inner" style={{ transform: `translateX(${swipeX * 0.5}px)`, borderLeftColor: color, borderLeftWidth: 3 }}>
        <button onClick={() => !completed && onComplete(task.id)} style={{
          width: 26, height: 26, borderRadius: "50%", border: `2px solid ${color}`, background: completed ? color : "transparent",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s",
          boxShadow: completed ? `0 0 8px ${color}` : "none"
        }}>
          {completed && <span style={{ color: "#000", fontSize: 12, fontWeight: 900 }}>✓</span>}
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 600, textDecoration: completed ? "line-through" : "none", color: completed ? "var(--text2)" : "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
            <span className="badge" style={{ background: `${color}22`, borderColor: color, border: `1px solid ${color}22`, color, fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: 1 }}>{task.priority}</span>
            {task.dueDate && <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)" }}>📅 {formatDate(task.dueDate)}</span>}
            {task.tags?.map(tag => (
              <span key={tag} className="tag" style={{ background: "rgba(0,180,255,0.1)", color: "var(--neon-blue)", fontSize: 9 }}>#{tag}</span>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-gold)" }}>+{PRIORITY_XP[task.priority]}</div>
          <button onClick={() => onEdit(task)} style={{ background: "none", border: "none", color: "var(--text2)", cursor: "pointer", fontSize: 16 }}>✎</button>
        </div>
      </div>
    </div>
  );
}

// ─── Tasks Screen ─────────────────────────────────────────────────────────────
function TasksScreen({ state, onAddTask, onCompleteTask, onDeleteTask, onEditTask }) {
  const [filter, setFilter] = useState("all");
  const { tasks } = state;
  const filtered = tasks.filter(t => {
    if (filter === "active") return t.status !== "completed";
    if (filter === "completed") return t.status === "completed";
    return true;
  });
  const counts = { all: tasks.length, active: tasks.filter(t => t.status !== "completed").length, completed: tasks.filter(t => t.status === "completed").length };
  return (
    <div className="screen">
      <div style={{ padding: "52px 16px 12px" }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, letterSpacing: 1 }}>QUEST LOG</div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 2, marginTop: 2 }}>{tasks.length} QUESTS REGISTERED</div>
      </div>
      <div style={{ padding: "0 16px 12px", display: "flex", gap: 8 }}>
        {["all", "active", "completed"].map(f => (
          <button key={f} className={`toggle-btn ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)} style={{ flex: 1, fontSize: 11 }}>
            {f.toUpperCase()} ({counts[f]})
          </button>
        ))}
      </div>
      <div className="scroll" style={{ padding: "0 16px" }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: 48 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text2)", letterSpacing: 1 }}>NO QUESTS FOUND</div>
          </div>
        ) : (
          filtered.map(t => <TaskCard key={t.id} task={t} onComplete={onCompleteTask} onDelete={onDeleteTask} onEdit={onEditTask} />)
        )}
        <div style={{ height: 16 }} />
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text2)", textAlign: "center", letterSpacing: 1, opacity: 0.5 }}>
          ← SWIPE RIGHT TO COMPLETE · SWIPE LEFT TO DELETE →
        </div>
      </div>
      <button className="btn btn-primary" onClick={onAddTask} style={{
        position: "absolute", bottom: 90, right: 20, width: 56, height: 56, borderRadius: "50%", padding: 0, fontSize: 24, boxShadow: "0 0 20px var(--neon-blue), 0 4px 20px rgba(0,0,0,0.4)"
      }}>+</button>
    </div>
  );
}

// ─── Add/Edit Task Screen ─────────────────────────────────────────────────────
function AddTaskScreen({ task, onSave, onCancel }) {
  const [title, setTitle] = useState(task?.title || "");
  const [desc, setDesc] = useState(task?.description || "");
  const [priority, setPriority] = useState(task?.priority || "Medium");
  const [dueDate, setDueDate] = useState(task?.dueDate || "");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState(task?.tags || []);

  const addTag = () => {
    const t = tagInput.trim().replace(/[^a-zA-Z0-9_]/g, "");
    if (t && !tags.includes(t)) { setTags([...tags, t]); setTagInput(""); }
  };

  const save = () => {
    if (!title.trim()) return;
    onSave({ id: task?.id || uid(), title: title.trim(), description: desc, priority, dueDate, tags, status: task?.status || "pending", xpReward: PRIORITY_XP[priority], createdAt: task?.createdAt || new Date().toISOString(), completedAt: task?.completedAt });
  };

  return (
    <div className="screen" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(0,255,136,0.06) 0%, var(--bg) 50%)" }}>
      <div style={{ padding: "52px 16px 12px", display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={onCancel} className="btn btn-ghost" style={{ padding: "8px 14px", fontSize: 12 }}>← BACK</button>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, letterSpacing: 1 }}>{task ? "EDIT QUEST" : "NEW QUEST"}</div>
        </div>
      </div>
      <div className="scroll" style={{ padding: "0 16px" }}>
        <div className="glass" style={{ padding: 20 }}>
          <Label>QUEST TITLE *</Label>
          <input className="input" placeholder="Enter task title..." value={title} onChange={e => setTitle(e.target.value)} style={{ marginBottom: 16 }} />

          <Label>DESCRIPTION</Label>
          <textarea className="input" placeholder="Quest details..." value={desc} onChange={e => setDesc(e.target.value)} style={{ marginBottom: 16 }} />

          <Label>DIFFICULTY / PRIORITY</Label>
          <div className="toggle-group" style={{ marginBottom: 16 }}>
            {["Low", "Medium", "High"].map(p => (
              <button key={p} className={`toggle-btn ${priority === p ? "active" : ""}`} onClick={() => setPriority(p)} style={{ borderColor: priority === p ? PRIORITY_COLORS[p] : undefined, color: priority === p ? PRIORITY_COLORS[p] : undefined }}>
                {p} (+{PRIORITY_XP[p]} XP)
              </button>
            ))}
          </div>

          <Label>DUE DATE</Label>
          <input className="input" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={{ marginBottom: 16, colorScheme: "dark" }} />

          <Label>TAGS</Label>
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <input className="input" placeholder="Add tag..." value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addTag()} style={{ flex: 1 }} />
            <button className="btn btn-ghost" style={{ padding: "10px 14px", flexShrink: 0 }} onClick={addTag}>ADD</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {tags.map(t => (
              <span key={t} className="tag" style={{ background: "rgba(0,180,255,0.1)", color: "var(--neon-blue)", cursor: "pointer" }} onClick={() => setTags(tags.filter(x => x !== t))}>
                #{t} ×
              </span>
            ))}
          </div>

          <div className="divider" />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, padding: "10px 14px", background: "rgba(255,215,0,0.08)", borderRadius: 10, border: "1px solid rgba(255,215,0,0.2)" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text2)", letterSpacing: 1 }}>XP REWARD</span>
            <span style={{ fontFamily: "var(--font-display)", fontSize: 18, color: "var(--neon-gold)", textShadow: "0 0 10px var(--neon-gold)" }}>+{PRIORITY_XP[priority]} XP</span>
          </div>

          <button className="btn btn-green" style={{ width: "100%" }} onClick={save}>{task ? "UPDATE QUEST" : "CREATE QUEST"}</button>
        </div>
      </div>
    </div>
  );
}
function Label({ children }) {
  return <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-blue)", letterSpacing: 1.5, marginBottom: 6, marginTop: 4 }}>{children}</div>;
}

// ─── Analytics Screen ─────────────────────────────────────────────────────────
function AnalyticsScreen({ state }) {
  const { tasks, user } = state;
  const level = getLevelFromXP(user.xp);
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === "completed").length;
  const score = total > 0 ? Math.round((completed / total) * 100) : 0;
  const byPriority = ["High", "Medium", "Low"].map(p => ({
    label: p, total: tasks.filter(t => t.priority === p).length,
    done: tasks.filter(t => t.priority === p && t.status === "completed").length,
    color: PRIORITY_COLORS[p]
  }));
  const weekData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ds = d.toISOString().split("T")[0];
    return { label: DAYS[d.getDay()], count: tasks.filter(t => t.completedAt === ds).length, isToday: i === 6 };
  });
  const maxW = Math.max(...weekData.map(d => d.count), 1);

  return (
    <div className="screen">
      <div style={{ padding: "52px 16px 12px" }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, letterSpacing: 1 }}>ANALYTICS</div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 2, marginTop: 2 }}>HUNTER PERFORMANCE DATA</div>
      </div>
      <div className="scroll" style={{ padding: "0 16px" }}>
        {/* Score */}
        <div className="glass" style={{ padding: 24, textAlign: "center", marginBottom: 16, background: "linear-gradient(135deg,rgba(0,40,80,0.6),rgba(0,20,50,0.8))" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 2, marginBottom: 8 }}>PRODUCTIVITY SCORE</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 64, fontWeight: 900, color: score >= 70 ? "var(--neon-green)" : score >= 40 ? "var(--neon-blue)" : "var(--neon-red)", textShadow: `0 0 30px currentColor`, lineHeight: 1 }}>{score}</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 16, color: "var(--text2)", marginTop: 4 }}>/ 100</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: score >= 70 ? "var(--neon-green)" : "var(--text2)", marginTop: 8, letterSpacing: 1 }}>
            {score >= 80 ? "OUTSTANDING HUNTER" : score >= 60 ? "SOLID PERFORMANCE" : score >= 40 ? "KEEP PUSHING" : "AWAKEN YOUR POWER"}
          </div>
          <div style={{ marginTop: 16 }}>
            <div className="xp-bar-track" style={{ height: 6 }}>
              <div className="xp-bar-fill" style={{ width: `${score}%`, background: score >= 70 ? "linear-gradient(90deg,var(--neon-blue),var(--neon-green))" : "linear-gradient(90deg,var(--neon-blue),var(--neon-red))" }} />
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
          {[
            { v: total, l: "TOTAL", c: "var(--neon-blue)" },
            { v: completed, l: "DONE", c: "var(--neon-green)" },
            { v: level, l: "LEVEL", c: "var(--neon-gold)" },
          ].map((s, i) => (
            <div key={i} className="glass" style={{ padding: "14px 10px", textAlign: "center" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 26, color: s.c, textShadow: `0 0 10px ${s.c}` }}>{s.v}</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text2)", letterSpacing: 1, marginTop: 4 }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* By Priority */}
        <div className="glass" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 12, letterSpacing: 1, marginBottom: 16 }}>QUEST BREAKDOWN</div>
          {byPriority.map(p => (
            <div key={p.label} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontFamily: "var(--font-body)", fontSize: 13, color: p.color }}>{p.label}</span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text2)" }}>{p.done} / {p.total}</span>
              </div>
              <div className="xp-bar-track" style={{ height: 6 }}>
                <div style={{ height: "100%", borderRadius: 3, background: p.color, width: `${p.total > 0 ? (p.done / p.total) * 100 : 0}%`, transition: "width 0.8s ease", boxShadow: `0 0 8px ${p.color}` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Weekly Chart */}
        <div className="glass" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 12, letterSpacing: 1, marginBottom: 20 }}>DAILY COMPLETIONS</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 100 }}>
            {weekData.map((d, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: d.isToday ? "var(--neon-green)" : "var(--text2)" }}>{d.count || ""}</div>
                <div style={{
                  width: "100%", borderRadius: "4px 4px 0 0",
                  height: `${Math.max(d.count / maxW * 70, d.count > 0 ? 8 : 2)}px`,
                  background: d.isToday ? "linear-gradient(180deg, var(--neon-green), var(--neon-blue))" : "rgba(0,180,255,0.3)",
                  transition: `height 0.6s cubic-bezier(0.34,1.56,0.64,1) ${i * 0.08}s`,
                  boxShadow: d.isToday ? "0 0 8px var(--neon-green)" : "none"
                }} />
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: d.isToday ? "var(--neon-green)" : "var(--text2)" }}>{d.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* XP Total */}
        <div className="glass glass-green" style={{ padding: 20, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 2 }}>TOTAL XP EARNED</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 28, color: "var(--neon-gold)", textShadow: "0 0 15px var(--neon-gold)", marginTop: 4 }}>{user.xp} XP</div>
          </div>
          <div style={{ fontSize: 36 }}>⚡</div>
        </div>
      </div>
    </div>
  );
}

// ─── Notes Screen ─────────────────────────────────────────────────────────────
function NotesScreen({ state, onSave }) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState("");
  const [selDate, setSelDate] = useState(todayStr());
  const { notes } = state;
  const note = notes.find(n => n.date === selDate);
  const sorted = [...notes].sort((a, b) => b.date.localeCompare(a.date));

  const save = () => {
    onSave({ id: note?.id || uid(), date: selDate, content });
    setEditing(false);
  };
  const startEdit = () => { setContent(note?.content || ""); setEditing(true); };

  return (
    <div className="screen">
      <div style={{ padding: "52px 16px 12px" }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, letterSpacing: 1 }}>BATTLE JOURNAL</div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 2, marginTop: 2 }}>DAILY LOG SYSTEM</div>
      </div>
      <div className="scroll" style={{ padding: "0 16px" }}>
        {!editing ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <input className="input" type="date" value={selDate} onChange={e => setSelDate(e.target.value)} style={{ flex: 1, colorScheme: "dark" }} />
              <button className="btn btn-green" style={{ padding: "12px 16px", whiteSpace: "nowrap", fontSize: 11 }} onClick={startEdit}>{note ? "EDIT" : "+ NEW"}</button>
            </div>
            {note ? (
              <div className="glass" style={{ padding: 20, marginBottom: 16 }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-blue)", letterSpacing: 1, marginBottom: 12 }}>
                  📅 {formatDate(note.date).toUpperCase()}
                </div>
                <div style={{ fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.7, color: "var(--text)", whiteSpace: "pre-wrap" }}>{note.content}</div>
              </div>
            ) : (
              <div className="glass" style={{ padding: 32, textAlign: "center", marginBottom: 16 }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>📝</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text2)", letterSpacing: 1 }}>NO LOG FOR THIS DATE</div>
                <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text2)", marginTop: 6 }}>Tap + NEW to start writing</div>
              </div>
            )}
            <div style={{ fontFamily: "var(--font-display)", fontSize: 11, letterSpacing: 1, marginBottom: 12, marginTop: 8 }}>RECENT LOGS</div>
            {sorted.slice(0, 5).map(n => (
              <div key={n.id} className="glass" style={{ padding: "14px 16px", marginBottom: 10, cursor: "pointer" }} onClick={() => setSelDate(n.date)}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-blue)", letterSpacing: 1, marginBottom: 6 }}>📅 {formatDate(n.date).toUpperCase()}</div>
                <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--text2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.content}</div>
              </div>
            ))}
          </>
        ) : (
          <div className="glass" style={{ padding: 20 }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-blue)", letterSpacing: 1, marginBottom: 12 }}>
              WRITING LOG FOR {formatDate(selDate).toUpperCase()}
            </div>
            <textarea className="input" placeholder="Write your thoughts, achievements, strategies..." value={content} onChange={e => setContent(e.target.value)} style={{ minHeight: 200, marginBottom: 16 }} autoFocus />
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setEditing(false)}>CANCEL</button>
              <button className="btn btn-green" style={{ flex: 1 }} onClick={save}>SAVE LOG</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Profile Screen ───────────────────────────────────────────────────────────
function ProfileScreen({ state, onReset }) {
  const { user, tasks } = state;
  const level = getLevelFromXP(user.xp);
  const rank = getRank(level);
  const nextRank = RANK_TITLES.find(r => r.level > level);
  const completed = tasks.filter(t => t.status === "completed").length;

  return (
    <div className="screen">
      <div style={{ padding: "52px 16px 12px" }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, letterSpacing: 1 }}>HUNTER PROFILE</div>
      </div>
      <div className="scroll" style={{ padding: "0 16px" }}>
        {/* Profile Hero */}
        <div className="glass" style={{ padding: 28, textAlign: "center", marginBottom: 16, background: "linear-gradient(135deg,rgba(0,40,100,0.7),rgba(0,20,50,0.8))", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -30, left: "50%", marginLeft: -60, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,180,255,0.2) 0%, transparent 70%)" }} />
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: "linear-gradient(135deg,var(--neon-blue),var(--neon-green))", margin: "0 auto 16px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, boxShadow: "0 0 20px var(--neon-blue)" }}>
            ⚡
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "var(--text)" }}>{user.name}</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text2)", marginTop: 4 }}>{user.email}</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 12 }}>
            <span className="badge" style={{ background: "rgba(0,180,255,0.1)", border: "1px solid var(--neon-blue)", color: "var(--neon-blue)", fontFamily: "var(--font-display)", fontSize: 11, padding: "4px 14px" }}>{rank.title}</span>
            <span className="badge" style={{ background: "rgba(255,215,0,0.1)", border: "1px solid var(--neon-gold)", color: "var(--neon-gold)", fontFamily: "var(--font-display)", fontSize: 11, padding: "4px 14px" }}>LVL {level}</span>
          </div>
        </div>

        {/* XP Card */}
        <div className="glass" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 11, letterSpacing: 1 }}>XP STATUS</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--neon-gold)" }}>{user.xp} TOTAL XP</div>
          </div>
          <div className="xp-bar-track" style={{ height: 10, marginBottom: 8 }}>
            <div className="xp-bar-fill" style={{ width: `${(getXPInLevel(user.xp) / XP_PER_LEVEL) * 100}%` }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)" }}>Level {level}</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-blue)" }}>{getXPInLevel(user.xp)} / {XP_PER_LEVEL} XP</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)" }}>Level {level + 1}</div>
          </div>
          {nextRank && (
            <div style={{ marginTop: 12, padding: "10px 14px", background: "rgba(0,180,255,0.06)", borderRadius: 10, fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text2)", letterSpacing: 1 }}>
              NEXT RANK: <span style={{ color: "var(--neon-blue)" }}>{nextRank.title}</span> AT LEVEL <span style={{ color: "var(--neon-blue)" }}>{nextRank.level}</span>
            </div>
          )}
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
          {[
            { v: tasks.length, l: "Total Quests", i: "📋" },
            { v: completed, l: "Completed", i: "✅" },
            { v: user.xp, l: "Total XP", i: "⚡" },
            { v: level, l: "Current Level", i: "🏆" },
          ].map((s, i) => (
            <div key={i} className="glass stat-card" style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ fontSize: 22 }}>{s.i}</div>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 20, color: "var(--neon-blue)" }}>{s.v}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text2)", letterSpacing: 1, marginTop: 2 }}>{s.l}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Rank Table */}
        <div className="glass" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 11, letterSpacing: 1, marginBottom: 14 }}>RANK PROGRESSION</div>
          {RANK_TITLES.map(r => {
            const unlocked = level >= r.level;
            return (
              <div key={r.level} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <div style={{ width: 30, height: 30, borderRadius: "50%", background: unlocked ? "linear-gradient(135deg,var(--neon-blue),var(--neon-green))" : "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, boxShadow: unlocked ? "0 0 8px var(--neon-blue)" : "none" }}>{unlocked ? "★" : "○"}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "var(--font-display)", fontSize: 12, color: unlocked ? "var(--neon-blue)" : "var(--text2)" }}>{r.title}</div>
                  <div style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text2)" }}>{r.subtitle}</div>
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: unlocked ? "var(--neon-green)" : "var(--text2)" }}>LVL {r.level}</div>
              </div>
            );
          })}
        </div>

        <button className="btn btn-red" style={{ width: "100%", marginBottom: 8 }} onClick={onReset}>RESET SYSTEM DATA</button>
      </div>
    </div>
  );
}

// ─── Bottom Nav ───────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: "dashboard", icon: "🏠", label: "Home" },
  { id: "tasks", icon: "⚔️", label: "Quests" },
  { id: "analytics", icon: "📊", label: "Stats" },
  { id: "notes", icon: "📓", label: "Journal" },
  { id: "profile", icon: "👤", label: "Profile" },
];
function BottomNav({ screen, onNavigate }) {
  return (
    <div className="bottom-nav">
      {NAV_ITEMS.map(n => (
        <div key={n.id} className={`nav-item ${screen === n.id ? "active" : ""}`} onClick={() => onNavigate(n.id)}>
          <div className="nav-icon">{n.icon}</div>
          <div className="nav-label">{n.label}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("splash");
  const [prevScreen, setPrevScreen] = useState(null);
  const [state, setState] = useState(() => loadState() || { ...DEFAULT_STATE });
  const [editTask, setEditTask] = useState(null);
  const [toast, setToast] = useState(null);
  const [xpPopup, setXpPopup] = useState(null);
  const [levelUpData, setLevelUpData] = useState(null);

  useEffect(() => { saveState(state); }, [state]);

  const showToast = msg => { setToast(msg); };

  const navigate = (s) => {
    setPrevScreen(screen);
    setScreen(s);
  };

  const handleLogin = (userData) => {
    setState(prev => ({ ...prev, user: { ...prev.user, ...userData } }));
    navigate("dashboard");
  };

  const handleAddTask = (task) => {
    setState(prev => {
      const exists = prev.tasks.find(t => t.id === task.id);
      return { ...prev, tasks: exists ? prev.tasks.map(t => t.id === task.id ? task : t) : [...prev.tasks, task] };
    });
    navigate("tasks");
    showToast(editTask ? "Quest updated!" : `New quest "${task.title}" added! Complete it for +${task.xpReward} XP`);
    setEditTask(null);
  };

  const handleCompleteTask = (taskId) => {
    setState(prev => {
      const task = prev.tasks.find(t => t.id === taskId);
      if (!task || task.status === "completed") return prev;
      const newXP = prev.user.xp + task.xpReward;
      const oldLevel = getLevelFromXP(prev.user.xp);
      const newLevel = getLevelFromXP(newXP);
      if (newLevel > oldLevel) setTimeout(() => setLevelUpData(newLevel), 500);
      setXpPopup(task.xpReward);
      showToast(`Quest complete! +${task.xpReward} XP earned.`);
      return {
        ...prev,
        user: { ...prev.user, xp: newXP },
        tasks: prev.tasks.map(t => t.id === taskId ? { ...t, status: "completed", completedAt: todayStr() } : t)
      };
    });
  };

  const handleDeleteTask = (taskId) => {
    setState(prev => ({ ...prev, tasks: prev.tasks.filter(t => t.id !== taskId) }));
    showToast("Quest removed.");
  };

  const handleEditTask = (task) => { setEditTask(task); navigate("addTask"); };
  const handleSaveNote = (note) => {
    setState(prev => {
      const exists = prev.notes.find(n => n.id === note.id);
      return { ...prev, notes: exists ? prev.notes.map(n => n.id === note.id ? note : n) : [...prev.notes, note] };
    });
    showToast("Journal entry saved.");
  };
  const handleReset = () => { setState({ ...DEFAULT_STATE }); navigate("dashboard"); showToast("System reset complete."); };

  const MAIN_SCREENS = ["dashboard", "tasks", "analytics", "notes", "profile"];
  const showNav = MAIN_SCREENS.includes(screen);

  return (
    <div style={{ position: "fixed", inset: 0, background: "var(--bg)", overflow: "hidden", maxWidth: 430, margin: "0 auto", boxShadow: "0 0 60px rgba(0,0,0,0.8)" }}>
      <GlobalStyle />

      {screen === "splash" && <SplashScreen onDone={() => navigate("login")} />}
      {screen === "login" && <LoginScreen onLogin={handleLogin} />}
      {screen === "dashboard" && <DashboardScreen state={state} onNavigate={navigate} />}
      {screen === "tasks" && <TasksScreen state={state} onAddTask={() => { setEditTask(null); navigate("addTask"); }} onCompleteTask={handleCompleteTask} onDeleteTask={handleDeleteTask} onEditTask={handleEditTask} />}
      {screen === "addTask" && <AddTaskScreen task={editTask} onSave={handleAddTask} onCancel={() => navigate(prevScreen || "tasks")} />}
      {screen === "analytics" && <AnalyticsScreen state={state} />}
      {screen === "notes" && <NotesScreen state={state} onSave={handleSaveNote} />}
      {screen === "profile" && <ProfileScreen state={state} onReset={handleReset} />}

      {showNav && <BottomNav screen={screen} onNavigate={navigate} />}
      {toast && <Toast msg={toast} onClose={() => setToast(null)} />}
      {xpPopup && <XPPopup xp={xpPopup} onDone={() => setXpPopup(null)} />}
      {levelUpData && <LevelUpOverlay level={levelUpData} onClose={() => setLevelUpData(null)} />}
    </div>
  );
}
