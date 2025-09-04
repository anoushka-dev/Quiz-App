import React, {
  useEffect,
  useState,
  createContext,
  useContext,
} from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
} from "react-router-dom";
import "./index.css";

/* -------------------------------
   Helpers
--------------------------------*/
const decodeHTMLEntities = (str) => {
  const txt = document.createElement("textarea");
  txt.innerHTML = str || "";
  return txt.value;
};
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const LOCAL_QUESTIONS = [
  { id: "local-1", question: "Which method is used to update state in a React function component?", correct: "setState hook (useState)", options: ["this.setState()","setState hook (useState)","updateState()","forceUpdate()"], difficulty: "easy" },
  { id: "local-2", question: "What does CSS stand for?", correct: "Cascading Style Sheets", options: ["Computer Style Sheets","Creative Styling Syntax","Cascading Style Sheets","Coded Style System"], difficulty: "easy" },
  { id: "local-3", question: "Which HTTP status code means 'Not Found'?", correct: "404", options: ["301","401","404","500"], difficulty: "easy" },
  { id: "local-4", question: "Inside which HTML element do we put the JavaScript?", correct: "<script>", options: ["<javascript>","<script>","<js>","<code>"], difficulty: "medium" },
  { id: "local-5", question: "Which array method returns a new array with elements that pass a test?", correct: "filter", options: ["forEach","filter","reduce","map"], difficulty: "medium" },
  { id: "local-6", question: "What does the '===' operator check in JavaScript?", correct: "Strict equality (value and type)", options: ["Value only","Type only","Strict equality (value and type)","Reference equality"], difficulty: "medium" },
  { id: "local-7", question: "In CSS Flexbox, which property defines the alignment on the cross axis?", correct: "align-items", options: ["justify-content","align-items","flex-direction","gap"], difficulty: "hard" },
  { id: "local-8", question: "Which React hook is ideal for synchronizing side effects like data fetching?", correct: "useEffect", options: ["useMemo","useEffect","useReducer","useCallback"], difficulty: "hard" },
  { id: "local-9", question: "Which HTML attribute is used for accessibility to label elements for assistive tech?", correct: "aria-label", options: ["alt-text","role","aria-label","assist"], difficulty: "hard" },
  { id: "local-10", question: "What does the DOM stand for?", correct: "Document Object Model", options: ["Document Optional Module","Data Object Map","Document Object Model","Display Object Manager"], difficulty: "easy" },
];

/* -------------------------------
   Context
--------------------------------*/
const QuizContext = createContext(null);
const useQuiz = () => useContext(QuizContext);

function QuizProvider({ children }) {
  const [settings, setSettings] = useState({ source: "local", amount: 5, difficulty: "any" });
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [status, setStatus] = useState("idle"); // idle | ready | finished
  const [error, setError] = useState(null);

  const value = {
    settings,
    setSettings,
    questions,
    setQuestions,
    index,
    setIndex,
    answers,
    setAnswers,
    status,
    setStatus,
    error,
    setError,
  };

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
}

/* -------------------------------
   API Fetch
--------------------------------*/
async function fetchOpenTDB({ amount = 5, difficulty = "any" }) {
  const params = new URLSearchParams({ amount: String(amount), type: "multiple" });
  if (difficulty !== "any") params.append("difficulty", difficulty);
  const url = `https://opentdb.com/api.php?${params.toString()}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.results.map((q, idx) => ({
    id: `api-${idx}`,
    question: decodeHTMLEntities(q.question),
    correct: decodeHTMLEntities(q.correct_answer),
    options: shuffle([q.correct_answer, ...q.incorrect_answers]).map(decodeHTMLEntities),
    difficulty: q.difficulty,
  }));
}

/* -------------------------------
   Layout
--------------------------------*/
function Shell({ children }) {
  return (
    <div className="shell">
      <header className="shell-header">
        <div className="shell-header-inner">
          <Link to="/" className="brand">QuizCraft</Link>
        </div>
      </header>
      <main className="main-container fade-in">{children}</main>
      <footer className="footer">React Quiz • Hooks • LocalStorage</footer>
    </div>
  );
}

/* -------------------------------
   Home (Setup)
--------------------------------*/
function Home() {
  const { settings, setSettings, setQuestions, setIndex, setAnswers, setStatus, setError } = useQuiz();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const startQuiz = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (settings.source === "local") {
        setQuestions(shuffle(LOCAL_QUESTIONS).slice(0, settings.amount));
      } else {
        setQuestions(await fetchOpenTDB(settings));
      }
      setIndex(0);
      setAnswers({});
      setStatus("ready");
      navigate("/quiz");
    } catch {
      setError("Failed to load questions.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page">
      <h1 className="page-title">React Quiz App</h1>
      <form onSubmit={startQuiz} className="card form-card">
        <label>
          Source:
          <select
            value={settings.source}
            onChange={(e) => setSettings({ ...settings, source: e.target.value })}
          >
            <option value="local">Local JSON</option>
            <option value="api">Open Trivia DB</option>
          </select>
        </label>
        <label>
          Difficulty:
          <select
            value={settings.difficulty}
            onChange={(e) => setSettings({ ...settings, difficulty: e.target.value })}
          >
            <option value="any">Any</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Loading…" : "Start Quiz"}
        </button>
      </form>
    </section>
  );
}

/* -------------------------------
   Quiz Screen
--------------------------------*/
function QuizScreen() {
  const { questions, index, setIndex, answers, setAnswers, setStatus } = useQuiz();
  const navigate = useNavigate();
  const q = questions[index];
  const total = questions.length;

  const selected = answers[q?.id];
  const onChoose = (opt) => setAnswers((prev) => ({ ...prev, [q.id]: opt }));

  const next = () => {
    if (!selected) return;
    if (index < total - 1) setIndex(index + 1);
    else {
      setStatus("finished");
      navigate("/results");
    }
  };

  const prev = () => index > 0 && setIndex(index - 1);

  return q ? (
    <section className="page fade-in">
      <ProgressBar current={index + 1} total={total} />
      {/* ✅ Timer-based question card */}
      <TimedQuestionCard question={q} selected={selected} onSelect={onChoose} />
      <div className="controls">
        <button onClick={prev} disabled={index === 0} className="btn">Previous</button>
        <button onClick={next} disabled={!selected} className="btn btn-primary">
          {index === total - 1 ? "Finish" : "Next"}
        </button>
      </div>
    </section>
  ) : null;
}

/* Progress Bar */
function ProgressBar({ current, total }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="progress-wrap">
      <div className="progress-meta">Question {current} of {total}</div>
      <div className="progress-bar"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

/* Timed Question Card */
function TimedQuestionCard({ question, selected, onSelect }) {
  const [timeLeft, setTimeLeft] = useState(30);

  useEffect(() => {
    setTimeLeft(30); // reset when new question loads
    const id = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [question.id]);

  // auto lock answer if time runs out
  useEffect(() => {
    if (timeLeft === 0 && !selected) {
      onSelect(null);
    }
  }, [timeLeft, selected, onSelect]);

  return (
    <div className="card question-card">
      <h2>{question.question}</h2>

      <div className={`timer ${timeLeft <= 10 ? "danger" : ""}`}>
        Time left: <strong>{timeLeft}s</strong>
      </div>

      <div className="options">
        {question.options.map((opt, i) => (
          <button
            key={i}
            className={`option ${selected === opt ? "selected" : ""}`}
            onClick={() => onSelect(opt)}
            disabled={!!selected}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------
   Results
--------------------------------*/
function ResultsScreen() {
  const { questions, answers, setQuestions, setAnswers, setIndex, setStatus } = useQuiz();
  const navigate = useNavigate();
  const total = questions.length;
  const score = questions.filter((q) => answers[q.id] === q.correct).length;

  const restart = () => {
    setQuestions([]);
    setAnswers({});
    setIndex(0);
    setStatus("idle");
    navigate("/");
  };

  return (
    <section className="page fade-in">
      <div className="card">
        <h2>You scored {score}/{total}</h2>
      </div>
      {questions.map((q, i) => {
        const user = answers[q.id];
        const correct = user === q.correct;
        return (
          <div key={q.id} className={`card ${correct ? "correct" : "incorrect"}`}>
            <h3>Q{i + 1}. {q.question}</h3>
            <p>
              Your answer:{" "}
              {user === null ? "No answer (Time up)" : user || "No answer"}
            </p>
            {!correct && <p>Correct: {q.correct}</p>}
          </div>
        );
      })}
      <button onClick={restart} className="btn btn-primary">Restart Quiz</button>
    </section>
  );
}

/* -------------------------------
   App Root
--------------------------------*/
export default function App() {
  return (
    <BrowserRouter>
      <QuizProvider>
        <Shell>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/quiz" element={<QuizScreen />} />
            <Route path="/results" element={<ResultsScreen />} />
          </Routes>
        </Shell>
      </QuizProvider>
    </BrowserRouter>
  );
}
