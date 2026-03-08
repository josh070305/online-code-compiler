import { Link } from "react-router-dom";

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="panel text-center">
        <h1 className="text-3xl font-bold text-brand-700">Online Code Compiler</h1>
        <p className="mt-4 text-slate-600">Practice coding problems with secure sandboxed execution and submissions.</p>
        <Link to="/problems" className="mt-6 inline-block rounded bg-brand-500 px-4 py-2 text-white">
          Start Solving
        </Link>
      </div>
    </div>
  );
}
