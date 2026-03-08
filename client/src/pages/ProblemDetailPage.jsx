import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import api from "../api/axios";
import { createSocket } from "../api/socket";
import { getAccessToken } from "../api/tokenStore";

const templates = {
  js: "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\nconsole.log(input);",
  py: "import sys\ninput_data = sys.stdin.read().strip()\nprint(input_data)",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    string s;\n    getline(cin, s);\n    cout << s;\n    return 0;\n}",
};

function statusClasses(status) {
  if (status === "completed") return "bg-emerald-100 text-emerald-700 border-emerald-200";
  if (status === "running") return "bg-amber-100 text-amber-700 border-amber-200";
  if (status === "queued") return "bg-sky-100 text-sky-700 border-sky-200";
  if (status === "failed") return "bg-rose-100 text-rose-700 border-rose-200";
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function StatusBadge({ status }) {
  return <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${statusClasses(status)}`}>{status || "idle"}</span>;
}

export default function ProblemDetailPage() {
  const { id } = useParams();
  const socketRef = useRef(null);
  const activeRunIdRef = useRef(null);
  const activeSubmissionIdRef = useRef(null);
  const [problem, setProblem] = useState(null);
  const [language, setLanguage] = useState("js");
  const [code, setCode] = useState(templates.js);
  const [stdin, setStdin] = useState("");
  const [busy, setBusy] = useState(false);
  const [runId, setRunId] = useState(null);
  const [submissionId, setSubmissionId] = useState(null);
  const [runResult, setRunResult] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [socketOnline, setSocketOnline] = useState(false);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api.get(`/problems/${id}`).then((res) => setProblem(res.data));
  }, [id]);

  useEffect(() => {
    setCode(templates[language]);
  }, [language]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return undefined;

    const socket = createSocket(token);
    socketRef.current = socket;
    socket.on("connect", () => setSocketOnline(true));
    socket.on("disconnect", () => setSocketOnline(false));

    socket.on("run:updated", (payload) => {
      if (!payload || !payload._id) return;
      setEvents((prev) => [`Run ${payload._id.slice(-6)} -> ${payload.status}`, ...prev].slice(0, 8));
      setRunResult((prev) => {
        if (!prev || prev._id === payload._id) return payload;
        return prev;
      });
      if (payload._id === activeRunIdRef.current && (payload.status === "completed" || payload.status === "failed")) {
        setBusy(false);
      }
    });

    socket.on("submission:updated", (payload) => {
      if (!payload || !payload._id) return;
      setEvents((prev) => [`Submission ${payload._id.slice(-6)} -> ${payload.status}`, ...prev].slice(0, 8));
      setSubmissionResult((prev) => {
        if (!prev || prev._id === payload._id) return payload;
        return prev;
      });
      if (payload._id === activeSubmissionIdRef.current && (payload.status === "completed" || payload.status === "failed")) {
        setBusy(false);
      }
    });

    return () => {
      setSocketOnline(false);
      socket.disconnect();
    };
  }, []);

  const editorLang = useMemo(() => (language === "py" ? "python" : language === "cpp" ? "cpp" : "javascript"), [language]);

  const onRun = async () => {
    setBusy(true);
    setRunResult({ status: "queued" });
    setEvents((prev) => ["Run requested", ...prev].slice(0, 8));
    try {
      const res = await api.post("/run", { language, code, stdin });
      setRunId(res.data.runId);
      activeRunIdRef.current = res.data.runId;
      const initial = await api.get(`/run/${res.data.runId}`);
      setRunResult(initial.data);
      if (initial.data.status === "completed" || initial.data.status === "failed") {
        setBusy(false);
      }
    } catch (_error) {
      setBusy(false);
    }
  };

  const onSubmit = async () => {
    setBusy(true);
    setSubmissionResult({ status: "queued" });
    setEvents((prev) => ["Submission requested", ...prev].slice(0, 8));
    try {
      const res = await api.post(`/submit/${id}`, { language, code });
      setSubmissionId(res.data.submissionId);
      activeSubmissionIdRef.current = res.data.submissionId;
      const initial = await api.get(`/submissions/${res.data.submissionId}`);
      setSubmissionResult(initial.data);
      if (initial.data.status === "completed" || initial.data.status === "failed") {
        setBusy(false);
      }
    } catch (_error) {
      setBusy(false);
    }
  };

  if (!problem) return <div className="p-6">Loading...</div>;

  return (
    <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 lg:grid-cols-2">
      <section className="panel">
        <h1 className="text-2xl font-semibold">{problem.title}</h1>
        <p className="mt-2 text-sm">{problem.difficulty} | {(problem.tags || []).join(", ")}</p>
        <pre className="mt-4 whitespace-pre-wrap text-sm text-slate-700">{problem.statement}</pre>
        <h3 className="mt-4 font-semibold">Samples</h3>
        {(problem.samples || []).map((s, idx) => (
          <div key={idx} className="mt-2 rounded border p-2 text-sm">
            <div><b>Input:</b> {s.input}</div>
            <div><b>Output:</b> {s.output}</div>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="panel space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded border p-2">
              <option value="js">JavaScript</option>
              <option value="py">Python</option>
              <option value="cpp">C++</option>
            </select>
            <button disabled={busy} onClick={onRun} className="rounded bg-brand-500 px-3 py-2 text-white disabled:opacity-50">RUN</button>
            <button disabled={busy} onClick={onSubmit} className="rounded bg-emerald-600 px-3 py-2 text-white disabled:opacity-50">SUBMIT</button>
            <span className={`ml-auto rounded-full px-2 py-1 text-xs font-semibold ${socketOnline ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
              {socketOnline ? "Realtime Connected" : "Realtime Offline"}
            </span>
          </div>
          <Editor height="360px" language={editorLang} value={code} onChange={(v) => setCode(v || "")} options={{ minimap: { enabled: false } }} />
          <textarea className="w-full rounded border p-2" rows={4} placeholder="Custom stdin" value={stdin} onChange={(e) => setStdin(e.target.value)} />
        </div>

        <div className="panel">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Run Output</h3>
            <StatusBadge status={runResult?.status} />
          </div>
          <p className="text-xs text-slate-500">Run ID: {runId || "-"}</p>
          <pre className="mt-2 max-h-40 overflow-auto rounded bg-slate-900 p-2 text-xs text-green-300">{runResult?.stdout || ""}</pre>
          <pre className="mt-2 max-h-32 overflow-auto rounded bg-slate-900 p-2 text-xs text-red-300">{runResult?.stderr || ""}</pre>
        </div>

        <div className="panel">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Submission Result</h3>
            <StatusBadge status={submissionResult?.status} />
          </div>
          <p className="text-xs text-slate-500">Submission ID: {submissionId || "-"}</p>
          <p className="text-sm">Verdict: {submissionResult?.verdict || "-"}</p>
          <p className="text-sm">Passed: {submissionResult?.passedCount ?? "-"} / {submissionResult?.totalCount ?? "-"}</p>
          <p className="text-sm text-red-700">{submissionResult?.errorSummary || ""}</p>
        </div>

        <div className="panel">
          <h3 className="font-semibold">Live Activity</h3>
          <div className="mt-2 space-y-1 text-xs text-slate-600">
            {events.length === 0 && <p>No events yet.</p>}
            {events.map((evt, idx) => (
              <p key={`${evt}-${idx}`} className="rounded bg-slate-50 px-2 py-1">{evt}</p>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
