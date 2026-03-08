import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const defaultForm = {
  title: "",
  statement: "",
  difficulty: "Easy",
  tagsText: "",
  sampleInput: "",
  sampleOutput: "",
  hiddenInput: "",
  hiddenOutput: "",
};

export default function AdminProblemPage() {
  const { id } = useParams();
  const editMode = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editMode) return;
    api.get(`/problems/${id}`).then((res) => {
      const p = res.data;
      setForm({
        title: p.title,
        statement: p.statement,
        difficulty: p.difficulty,
        tagsText: (p.tags || []).join(","),
        sampleInput: p.samples?.[0]?.input || "",
        sampleOutput: p.samples?.[0]?.output || "",
        hiddenInput: "",
        hiddenOutput: "",
      });
    });
  }, [editMode, id]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const payload = {
      title: form.title,
      statement: form.statement,
      difficulty: form.difficulty,
      tags: form.tagsText.split(",").map((x) => x.trim()).filter(Boolean),
      samples: [{ input: form.sampleInput, output: form.sampleOutput }],
      hiddenTests: [{ input: form.hiddenInput || form.sampleInput, output: form.hiddenOutput || form.sampleOutput }],
    };

    try {
      if (editMode) await api.put(`/problems/${id}`, payload);
      else await api.post("/problems", payload);
      navigate("/problems");
    } catch (err) {
      setError(err.response?.data?.message || "Save failed");
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <form onSubmit={submit} className="panel space-y-3">
        <h1 className="text-xl font-semibold">{editMode ? "Edit" : "Create"} Problem</h1>
        <input className="w-full rounded border p-2" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea className="w-full rounded border p-2" rows={6} placeholder="Statement" value={form.statement} onChange={(e) => setForm({ ...form, statement: e.target.value })} />
        <select className="rounded border p-2" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
          <option>Easy</option>
          <option>Medium</option>
          <option>Hard</option>
        </select>
        <input className="w-full rounded border p-2" placeholder="Tags comma-separated" value={form.tagsText} onChange={(e) => setForm({ ...form, tagsText: e.target.value })} />
        <textarea className="w-full rounded border p-2" rows={2} placeholder="Sample input" value={form.sampleInput} onChange={(e) => setForm({ ...form, sampleInput: e.target.value })} />
        <textarea className="w-full rounded border p-2" rows={2} placeholder="Sample output" value={form.sampleOutput} onChange={(e) => setForm({ ...form, sampleOutput: e.target.value })} />
        <textarea className="w-full rounded border p-2" rows={2} placeholder="Hidden input" value={form.hiddenInput} onChange={(e) => setForm({ ...form, hiddenInput: e.target.value })} />
        <textarea className="w-full rounded border p-2" rows={2} placeholder="Hidden output" value={form.hiddenOutput} onChange={(e) => setForm({ ...form, hiddenOutput: e.target.value })} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="rounded bg-brand-500 px-4 py-2 text-white">Save</button>
      </form>
    </div>
  );
}
