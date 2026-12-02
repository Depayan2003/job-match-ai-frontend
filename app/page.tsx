
"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";

interface Job {
  job_id: string;
  title: string;
  company: string;
  location: string;
  date_posted: string;
  link: string;
  cross_encoder_score: number;
}


export default function Home() {
  const { user, logout } = useAuth();

  const [query, setQuery] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const [titleFilter, setTitleFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");

  const [loadedCount, setLoadedCount] = useState(10);
  const batchSize = 10;
  const maxResults = 50;

  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [savingJobId, setSavingJobId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem("access_token");

    if (!token) return;

    async function fetchSavedJobs() {
      try {
        const response = await fetch("http://127.0.0.1:8000/jobs/saved", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) return;

        const data = await response.json();

        setSavedJobIds(
          data.jobs.map((job: { job_id: string }) => job.job_id)
        );
      } catch {
        console.error("Unable to fetch saved jobs.");
      }
    }

    fetchSavedJobs();
  }, [user]);
  async function searchJobs() {
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setSaveMessage("");
    setJobs([]);
    setSearched(true);
    setLoadedCount(10);

    setTitleFilter("");
    setCompanyFilter("");
    setLocationFilter("");

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/search?q=${encodeURIComponent(query)}&top_k=10`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch jobs.");
      }

      const data = await response.json();
      setJobs(data.jobs);
    } catch {
      setError(
        "Unable to fetch jobs. Please check whether the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadMoreJobs() {
    if (loadingMore || loadedCount >= maxResults) return;

    setLoadingMore(true);
    setError("");

    const nextCount = Math.min(loadedCount + batchSize, maxResults);

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/search?q=${encodeURIComponent(query)}&top_k=${nextCount}`
      );

      if (!response.ok) {
        throw new Error("Failed to load more jobs.");
      }

      const data = await response.json();

      // Only append the newly requested portion
      const newJobs = data.jobs.slice(loadedCount, nextCount);

      setJobs((previousJobs) => {
        const existingIds = new Set(
          previousJobs.map((job) => job.job_id)
        );

        const uniqueNewJobs = newJobs.filter(
          (job: Job) => !existingIds.has(job.job_id)
        );

        return [...previousJobs, ...uniqueNewJobs];
      });

      setLoadedCount(nextCount);
    } catch {
      setError("Unable to load more jobs. Please try again.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function saveJob(job: Job) {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setSaveMessage("Please login to save jobs.");
      return;
    }

    setSavingJobId(job.job_id);
    setSaveMessage("");

    try {
      const response = await fetch("http://127.0.0.1:8000/jobs/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          job_id: job.job_id,
          title: job.title,
          company: job.company,
          location: job.location,
          date_posted: job.date_posted,
          link: job.link,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to save job.");
      }

      setSavedJobIds((previous) =>
        previous.includes(job.job_id)
          ? previous
          : [...previous, job.job_id]
      );

      setSaveMessage("Job saved successfully!");
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : "Unable to save job."
      );
    } finally {
      setSavingJobId(null);
    }
  }

  const titleOptions = useMemo(
    () => [...new Set(jobs.map((job) => job.title).filter(Boolean))].sort(),
    [jobs]
  );

  const companyOptions = useMemo(
    () => [...new Set(jobs.map((job) => job.company).filter(Boolean))].sort(),
    [jobs]
  );

  const locationOptions = useMemo(
    () => [...new Set(jobs.map((job) => job.location).filter(Boolean))].sort(),
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      return (
        (!titleFilter || job.title === titleFilter) &&
        (!companyFilter || job.company === companyFilter) &&
        (!locationFilter || job.location === locationFilter)
      );
    });
  }, [jobs, titleFilter, companyFilter, locationFilter]);

  const clearFilters = () => {
    setTitleFilter("");
    setCompanyFilter("");
    setLocationFilter("");
  };

  const hasFilters = titleFilter || companyFilter || locationFilter;

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      {/* Navbar */}
      <nav className="border-b border-gray-800 px-4 sm:px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-bold text-blue-400">
            JobMatch AI
          </h1>

          <div className="flex items-center gap-4">

            {user ? (
              <>
                <span className="hidden sm:block text-sm text-gray-300">
                  Hi, {user.name}
                </span>

                <a
                  href="/saved"
                  className="rounded-lg border border-gray-700 px-4 py-2 text-sm hover:bg-gray-800 transition"
                >
                  Saved Jobs
                </a>

                <button
                  onClick={logout}
                  className="rounded-lg border border-gray-700 px-4 py-2 text-sm hover:bg-gray-800 transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <a
                href="/login"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500 transition"
              >
                Login
              </a>
            )}

          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Find your next{" "}
            <span className="text-blue-400">opportunity.</span>
          </h2>

          <p className="mt-4 text-gray-400 text-sm sm:text-base">
            Discover jobs ranked using hybrid retrieval and AI reranking.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchJobs()}
              placeholder="e.g. Java Spring Boot backend developer"
              className="flex-1 rounded-xl border border-gray-700 bg-gray-900 px-4 py-3 outline-none focus:border-blue-500"
            />

            <button
              onClick={searchJobs}
              disabled={loading}
              className="rounded-xl bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? "Searching..." : "Search Jobs"}
            </button>
          </div>
        </div>

        {/* Filters */}
        {jobs.length > 0 && (
          <div className="mt-10 rounded-2xl border border-gray-800 bg-gray-900/50 p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h3 className="font-semibold text-lg">Filter Results</h3>

              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="text-sm text-blue-400 hover:text-blue-300"
                >
                  Clear Filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <select
                value={titleFilter}
                onChange={(e) => setTitleFilter(e.target.value)}
                className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-sm"
              >
                <option value="">All Job Titles</option>
                {titleOptions.map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
              </select>

              <select
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-sm"
              >
                <option value="">All Companies</option>
                {companyOptions.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>

              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-3 text-sm"
              >
                <option value="">All Locations</option>
                {locationOptions.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Save Message */}
        {saveMessage && (
          <div className="mt-6 text-center">
            <p
              className={`text-sm ${saveMessage.toLowerCase().includes("unable") ||
                saveMessage.toLowerCase().includes("login")
                ? "text-red-400"
                : "text-green-400"
                }`}
            >
              {saveMessage}
            </p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="mt-12 text-center text-gray-400">
            Searching and ranking jobs...
          </div>
        )}

        {/* Errors */}
        {error && (
          <div className="mt-6 text-center text-red-400">
            {error}
          </div>
        )}

        {/* Search Results */}
        {searched && !loading && (
          <div className="mt-12">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-xl font-semibold">
                Search Results
              </h3>

              {jobs.length > 0 && (
                <p className="text-sm text-gray-400">
                  Showing {filteredJobs.length} of {jobs.length} loaded results
                </p>
              )}
            </div>

            {filteredJobs.length > 0 ? (
              <div className="space-y-4">
                {filteredJobs.map((job, index) => (
                  <div
                    key={job.job_id || index}
                    className="rounded-2xl border border-gray-800 bg-gray-900 p-4 sm:p-6 hover:border-gray-700 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h4 className="text-lg sm:text-xl font-semibold">
                          {job.title}
                        </h4>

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
                        {/* Save Job */}
                        <button
                          onClick={() => saveJob(job)}
                          disabled={
                            savingJobId === job.job_id ||
                            (Boolean(user) && savedJobIds.includes(job.job_id))
                          }
                          className="w-full sm:w-auto text-center rounded-lg border border-blue-500 px-5 py-3 sm:py-2 text-blue-400 hover:bg-blue-500/10 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {savingJobId === job.job_id
                            ? "Saving..."
                            : user && savedJobIds.includes(job.job_id)
                              ? "Saved"
                              : "Save Job"}
                        </button>

                        {/* View Job */}
                        <a
                          href={job.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto text-center rounded-lg bg-blue-600 px-5 py-3 sm:py-2 font-medium hover:bg-blue-500 transition"
                        >
                          View Job
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-400">
                {jobs.length > 0
                  ? "No jobs match the selected filters."
                  : "No jobs found for this query."}
              </div>
            )}

            {/* Load More */}
            {jobs.length > 0 && loadedCount < maxResults && (
              <div className="mt-8 flex justify-center">
                <button
                  onClick={loadMoreJobs}
                  disabled={loadingMore}
                  className="rounded-xl border border-gray-700 bg-gray-900 px-8 py-3 font-semibold hover:bg-gray-800 disabled:opacity-50"
                >
                  {loadingMore ? "Loading..." : "Load More Results"}
                </button>
              </div>
            )}

            {/* Maximum Results */}
            {loadedCount >= maxResults && jobs.length > 0 && (
              <p className="mt-8 text-center text-sm text-gray-500">
                Maximum of {maxResults} results loaded for this search.
              </p>
            )}
          </div>
        )}

        {!searched && (
          <div className="mt-16 text-center text-gray-500">
            Enter a job title, skills, or technologies to get started.
          </div>
        )}
      </section>

      <footer className="border-t border-gray-800 px-4 py-6 text-center text-sm text-gray-500">
        JobMatch AI · Intelligent Job Retrieval
      </footer>
    </main>
  );
}