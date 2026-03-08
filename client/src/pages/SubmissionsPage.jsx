import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function SubmissionsPage() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api.get("/submissions/me", { params: { page: 1, limit: 25 } }).then((res) => setItems(res.data.items || []));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">My Submissions</h1>
      <div className="space-y-2">
        {items.map((item) => (
          <Link className="panel block" key={item._id} to={`/submissions/${item._id}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>{item.problemId?.title || "Problem"}</span>
              <span>{item.language}</span>
              <span>{item.verdict}</span>
              <span>{item.passedCount}/{item.totalCount}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
