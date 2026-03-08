import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axios";

export default function ProblemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [totalPages, setTotalPages] = useState(1);

  const page = Number(searchParams.get("page") || 1);
  const q = searchParams.get("q") || "";
  const difficulty = searchParams.get("difficulty") || "";

  useEffect(() => {
    const load = async () => {
      const params = { page, limit: 10 };
      if (q) params.q = q;
      if (difficulty) params.difficulty = difficulty;
      const res = await api.get("/search/problems", { params });
      setItems(res.data.items);
      setTotalPages(Math.max(1, res.data.totalPages));
    };
    load();
  }, [page, q, difficulty]);

  useEffect(() => {
    const loadSuggest = async () => {
      if (!q || q.length < 2) {
        setSuggestions([]);
        return;
      }
      const res = await api.get("/search/suggest", { params: { prefix: q } });
      setSuggestions(res.data.suggestions || []);
    };
    loadSuggest();
  }, [q]);

  const update = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, String(v));
    });
    if (!changes.page) next.set("page", "1");
    setSearchParams(next);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="panel mb-4 grid gap-3 md:grid-cols-3">
        <input
          className="rounded border p-2"
          placeholder="Search problems"
          value={q}
          onChange={(e) => update({ q: e.target.value })}
        />
        <select className="rounded border p-2" value={difficulty} onChange={(e) => update({ difficulty: e.target.value })}>
          <option value="">All Difficulty</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>
        <div className="text-sm text-slate-500">Suggestions: {suggestions.join(", ") || "-"}</div>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <Link key={item.id || item._id} to={`/problems/${item.id || item._id}`} className="panel block hover:border-brand-500">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{item.title}</h3>
              <span className="text-sm">{item.difficulty}</span>
            </div>
            <div className="mt-2 text-sm text-slate-600">{(item.tags || []).join(", ")}</div>
          </Link>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <button disabled={page <= 1} className="rounded border px-3 py-1 disabled:opacity-50" onClick={() => update({ page: page - 1 })}>
          Prev
        </button>
        <span className="px-2 py-1 text-sm">{page} / {totalPages}</span>
        <button disabled={page >= totalPages} className="rounded border px-3 py-1 disabled:opacity-50" onClick={() => update({ page: page + 1 })}>
          Next
        </button>
      </div>
    </div>
  );
}
