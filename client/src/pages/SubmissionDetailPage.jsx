import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";

export default function SubmissionDetailPage() {
  const { id } = useParams();
  const [submission, setSubmission] = useState(null);

  useEffect(() => {
    api.get(`/submissions/${id}`).then((res) => setSubmission(res.data));
  }, [id]);

  if (!submission) return <div className="p-6">Loading...</div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="panel space-y-2">
        <h1 className="text-xl font-semibold">Submission Detail</h1>
        <p>Problem: {submission.problemId?.title}</p>
        <p>Language: {submission.language}</p>
        <p>Status: {submission.status}</p>
        <p>Verdict: {submission.verdict}</p>
        <p>Passed: {submission.passedCount}/{submission.totalCount}</p>
        <p className="text-red-700">{submission.errorSummary}</p>
      </div>
    </div>
  );
}
