
"use client";

import Link from "next/link";
import { useAuth } from "../../context/AuthContext";
import { useEffect, useState } from "react";

interface SavedJob {
  job_id: string;
  title: string;
  company: string;
  location: string;
  date_posted: string;
  link: string;
}

interface SavedJobsResponse {
  total: number;
  jobs: SavedJob[];
}

export default function SavedJobsPage() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadJobs() {
      const token = localStorage.getItem("access_token");

      if (!user || !token) {
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch("http://127.0.0.1:8000/jobs/saved", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch saved jobs.");
        }

        const data: SavedJobsResponse = await response.json();

        if (!cancelled) {
          setJobs(data.jobs);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to fetch saved jobs."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadJobs();

    return () => {
      cancelled = true;
    };
  }, [user]);

  async function removeSavedJob(jobId: string) {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setError("Please login to manage saved jobs.");
      return;
    }

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/jobs/saved/${encodeURIComponent(jobId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to remove saved job.");
      }

      setJobs((previousJobs) =>
        previousJobs.filter((job) => job.job_id !== jobId)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove saved job."
      );
    }
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      {/* Navbar */}
      <nav className="border-b border-gray-800 px-4 sm:px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <Link
            href="/"
            className="text-xl sm:text-2xl font-bold text-blue-400"
          >
            JobMatch AI
          </Link>

          <Link
            href="/"
            className="rounded-lg border border-gray-700 px-4 py-2 text-sm hover:bg-gray-800 transition"
          >
            Home
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <h1 className="text-3xl font-bold">Saved Jobs</h1>

        <p className="mt-3 text-gray-400">
          Keep track of opportunities you want to apply for.
        </p>

        {!user && (
          <div className="mt-8 rounded-xl border border-gray-800 bg-gray-900 p-6 text-center">
            <p className="text-gray-400">
              Please login to view your saved jobs.
            </p>

            <Link
              href="/login"
              className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2 hover:bg-blue-500 transition"
            >
              Login
            </Link>
          </div>
        )}

        {user && loading && (
          <p className="mt-8 text-center text-gray-400">
            Loading saved jobs...
          </p>
        )}

        {error && (
          <p className="mt-8 text-center text-red-400">
            {error}
          </p>
        )}

        {user && !loading && !error && jobs.length === 0 && (
          <div className="mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center">
            <p className="text-gray-400">
              You haven&apos;t saved any jobs yet.
            </p>

            <Link
              href="/"
              className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-2 hover:bg-blue-500 transition"
            >
              Search Jobs
            </Link>
          </div>
        )}

        {user && !loading && !error && jobs.length > 0 && (
          <div className="mt-8 space-y-4">
            {jobs.map((job) => (
              <div
                key={job.job_id}
                className="rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg sm:text-xl font-semibold">
                      {job.title}
                    </h2>

                    <p className="mt-1 text-blue-400">
                      {job.company}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-400">
                      <span>
                        {job.location || "Location not specified"}
                      </span>

                      <span>
                        {job.date_posted
                          ? `Posted: ${job.date_posted}`
                          : "Date unavailable"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                    <a
                      href={job.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto text-center rounded-lg bg-blue-600 px-5 py-3 sm:py-2 font-medium hover:bg-blue-500 transition"
                    >
                      View Job
                    </a>

                    <button
                      onClick={() => removeSavedJob(job.job_id)}
                      className="w-full sm:w-auto rounded-lg border border-red-500 px-5 py-3 sm:py-2 text-red-400 hover:bg-red-500/10 transition"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 px-4 py-6 text-center text-sm text-gray-500">
        JobMatch AI · Saved Opportunities
      </footer>
    </main>
  );
}