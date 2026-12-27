"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import ShareJobButton from "../../components/jobs/ShareJobButton";
import { useAuth } from "../../lib/AuthContext";
import api, { API_BASE } from "../../lib/apiClient";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Briefcase,
  DollarSign,
  Clock,
  Users,
  CheckCircle,
  Star,
  Loader2,
  AlertCircle,
  Calendar,
  Globe,
  Zap,
  ArrowRight,
  ClipboardCheck,
  X,
} from "lucide-react";

export default function JobDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, role, isAuthenticated, loading: authLoading } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [applyModal, setApplyModal] = useState({ open: false, type: "success", message: "" });
  const [showApplyConfirmation, setShowApplyConfirmation] = useState(false);
  const [applicationSubmitting, setApplicationSubmitting] = useState(false);
  const [applicationStatusLoading, setApplicationStatusLoading] = useState(true);
  const [hasApplied, setHasApplied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [showRecruiterModal, setShowRecruiterModal] = useState(false);

  const isRecruiter = role === "recruiter";

  // Compute deadline state after job loads
  const isDeadlinePassed = job?.deadline ? new Date(job.deadline) < new Date() : false;
  const daysUntilDeadline = job?.deadline
    ? Math.ceil((new Date(job.deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;
  const isJobApproved = job?.status === "approved";
  const isJobClosed = job?.status === "closed" || isDeadlinePassed || !isJobApproved;
  const isOwner = job?.postedBy === user?.uid;
  const isAdmin = user?.role === "admin";

  // Auth guard — redirect to signin if not logged in
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push(`/signin?redirect=/jobs/${id}`);
    }
  }, [authLoading, isAuthenticated, id, router]);

  // Fetch job details
  useEffect(() => {
    if (!id) return;
    const fetchJob = async () => {
      try {
        const res = await api.get(`/api/jobs/${id}`);
        setJob(res.data.data || res.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  useEffect(() => {
    if (!id || !user?.uid || role !== "candidate") {
      setHasApplied(false);
      setApplicationStatusLoading(false);
      return;
    }

    let cancelled = false;
    setApplicationStatusLoading(true);
    api.get(`/api/jobs/${id}/application-status`)
      .then((res) => {
        if (!cancelled) setHasApplied(Boolean(res.data?.applied));
      })
      .catch(() => {
        // The apply endpoint also checks for duplicates, so a failed status
        // lookup does not make a repeated application possible.
      })
      .finally(() => {
        if (!cancelled) setApplicationStatusLoading(false);
      });

    return () => { cancelled = true; };
  }, [id, role, user?.uid]);

  useEffect(() => {
    if (!showApplyConfirmation && !applyModal.open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !applicationSubmitting) {
        setShowApplyConfirmation(false);
        setApplyModal({ open: false, type: "success", message: "" });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showApplyConfirmation, applyModal.open, applicationSubmitting]);

  const handleApply = () => {
    if (!isAuthenticated) { router.push("/signin"); return; }
    if (isRecruiter) { setShowRecruiterModal(true); return; }
    if (isAdmin) {
      setError("Admins cannot apply for jobs");
      return;
    }
    if (role !== "candidate") {
      setError("Only candidate accounts can apply for jobs");
      return;
    }
    if (hasApplied || applicationStatusLoading) return;

    setError(null);
    setShowApplyConfirmation(true);
  };

  const confirmApply = async () => {
    if (applicationSubmitting || hasApplied) return;
    setApplicationSubmitting(true);
    try {
      const res = await api.post(`/api/jobs/${id}/pre-apply-check`, { uid: user.uid });
      const data = res.data;
      if (data.allowed) {
        try {
          await api.post(`/api/jobs/${id}/apply`, {
            uid: user.uid,
            jobTitle: job?.title || "",
            company: job?.company || "",
            location: job?.location || "",
          });
          setHasApplied(true);
          setShowApplyConfirmation(false);
          setApplyModal({ open: true, type: "success", message: "Your application has been submitted successfully." });
        } catch (applyErr) {
          console.error("Apply failed:", applyErr);
          if (applyErr.response?.status === 409) {
            setHasApplied(true);
            setShowApplyConfirmation(false);
            setError("You have already applied for this job.");
          } else {
            setShowApplyConfirmation(false);
            setError("Could not submit application. Please retry.");
          }
        }
      } else {
        setShowApplyConfirmation(false);
        setApplyModal({ open: true, type: "unverified", message: data.message || "Please complete the skill test before applying." });
      }
    } catch {
      setShowApplyConfirmation(false);
      setError("Could not verify application eligibility. Please retry.");
    } finally {
      setApplicationSubmitting(false);
    }
  };

  const handleSave = async () => {
    if (!isAuthenticated) { router.push("/signin"); return; }
    try {
      const res = await api.post(`/api/jobs/${id}/save`, { uid: user.uid, email: user.email });
      if (res.status === 200 || res.data.success) {
        setSaved(true);
        setSaveMsg("Saved!");
        setTimeout(() => setSaveMsg(""), 2500);
      }
    } catch { /* ignore */ }
  };

  // Loading / auth states
  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-page">
      <Navbar />

      <main className="pt-8 pb-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">

          {/* Back */}
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors mb-8 group animate-slide-in-left"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Jobs
          </Link>

          {loading && (
            <div className="space-y-4 animate-pulse">
              <div className="h-10 bg-slate-100 rounded-2xl w-2/3" />
              <div className="h-6 bg-slate-100 rounded-xl w-1/3" />
              <div className="h-64 bg-slate-100 rounded-3xl mt-6" />
            </div>
          )}

          {error && !loading && (
            <div className="flex items-center gap-3 px-5 py-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 font-medium text-sm animate-fade-in">
              <AlertCircle className="w-5 h-5 shrink-0" /> {error}
            </div>
          )}

          {!loading && !error && job && (
            <div className="animate-content-enter">
              {/* Hero card */}
              <div className="bg-white rounded-3xl border border-slate-100 p-5 sm:p-8 premium-shadow mb-6">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-3 sm:flex sm:items-start sm:gap-6">
                  {/* Logo */}
                  <div className="col-start-1 row-start-1 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-slate-100 bg-slate-50">
                    {job.logo ? (
                      <span className="text-2xl">{job.logo}</span>
                    ) : (
                      <Building2 className="w-7 h-7 text-indigo-600" />
                    )}
                  </div>

                  {/* Title + meta */}
                  <div className="col-span-2 row-start-2 min-w-0 sm:col-auto sm:row-auto sm:flex-1">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
                      {job.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-500 text-sm font-medium">
                      <span className="flex items-center gap-1.5">
                        <Building2 className="w-4 h-4" /> {job.company}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" /> {job.location}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Briefcase className="w-4 h-4" /> {job.employmentType || job.type || "—"}
                      </span>
                      <span className="flex items-center gap-1.5 text-indigo-600 font-bold">
                        <DollarSign className="w-4 h-4" />
                        {job.salary || job.salaryRange || "Competitive"}
                      </span>
                    </div>

                    {/* Tags */}
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {(job.skills || job.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-[11px] font-bold uppercase tracking-wider rounded-lg"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Deadline warning badge */}
                    {job.deadline && !isJobClosed && daysUntilDeadline !== null && daysUntilDeadline <= 7 && (
                      <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-orange-50 border border-orange-200 rounded-full">
                        <Clock className="w-3.5 h-3.5 text-orange-500" />
                        <span className="text-xs font-bold text-orange-600">
                          {daysUntilDeadline <= 0 ? "Deadline today!" : `${daysUntilDeadline} days left to apply`}
                        </span>
                      </div>
                    )}
                    
                    {!isJobApproved && (
                       <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 rounded-full">
                         <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                         <span className="text-xs font-bold text-amber-600 uppercase tracking-tight">
                           Awaiting Admin Approval
                         </span>
                       </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="col-start-2 row-start-1 flex shrink-0 items-center justify-end gap-2 sm:col-auto sm:row-auto sm:ml-auto">
                    {isJobClosed && (
                      <button
                        disabled
                        className="px-6 py-3 bg-slate-100 text-slate-400 rounded-2xl font-bold text-sm cursor-not-allowed border border-slate-200"
                      >
                        {!isJobApproved ? "Pending Approval" : isDeadlinePassed ? "Deadline Passed" : "Applications Closed"}
                      </button>
                    )}
                    <ShareJobButton job={job} />
                    <button
                      onClick={handleSave}
                      className={`p-3 border rounded-2xl transition-colors btn-press hover-scale ${
                        saved
                          ? "border-amber-300 bg-amber-50 text-amber-500"
                          : "border-slate-200 hover:border-amber-300 hover:bg-amber-50 text-slate-400 hover:text-amber-500"
                      }`}
                      aria-label="Save job"
                    >
                      <Star className={`w-5 h-5 ${saved ? "fill-amber-400 text-amber-400" : ""}`} />
                    </button>
                  </div>
                </div>

                {saveMsg && (
                  <p className="mt-3 text-xs text-emerald-600 font-semibold animate-fade-in">{saveMsg}</p>
                )}
              </div>

              {/* Info chips row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-3 mb-6">
                {[
                  { icon: Clock,    label: "Experience",  value: job.experience || job.experienceLevel || "Not specified" },
                  { icon: Users,    label: "Vacancies",   value: job.vacancies ? `${job.vacancies} open` : "Not specified" },
                  { icon: Globe,    label: "Work Mode",   value: job.workMode || job.employmentType || "Not specified" },
                  { icon: Calendar, label: "Posted",      value: job.posted || (job.createdAt ? new Date(job.createdAt).toLocaleDateString() : "Recently") },
                  { icon: AlertCircle, label: "Deadline", value: job.deadline ? new Date(job.deadline).toLocaleDateString() : "Open-ended", highlight: isDeadlinePassed },
                  { icon: Briefcase, label: "Type",       value: job.employmentType || "Not specified" },
                ].map(({ icon: Icon, label, value, highlight }) => (
                  <div key={label} className={`bg-white rounded-2xl border p-4 premium-shadow animate-card-rise ${
                    highlight ? "border-red-200 bg-red-50" : "border-slate-100"
                  }`}>
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className={`w-4 h-4 ${highlight ? "text-red-500" : "text-indigo-500"}`} />
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${
                        highlight ? "text-red-400" : "text-slate-400"
                      }`}>{label}</span>
                    </div>
                    <p className={`text-sm font-bold truncate ${
                      highlight ? "text-red-600" : "text-slate-800"
                    }`}>{value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main content */}
                <div className="lg:col-span-2 space-y-6">

                  {/* Description */}
                  {(job.description || job.about) && (
                    <Section title="About the Role">
                      <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
                        {job.description || job.about}
                      </p>
                    </Section>
                  )}

                  {/* Responsibilities */}
                  {job.responsibilities?.length > 0 && (
                    <Section title="Responsibilities">
                      <ul className="space-y-2.5">
                        {job.responsibilities.map((r, i) => (
                          <BulletItem key={i} text={r} />
                        ))}
                      </ul>
                    </Section>
                  )}

                  {/* Requirements */}
                  {job.requirements?.length > 0 && (
                    <Section title="Requirements">
                      <ul className="space-y-2.5">
                        {job.requirements.map((r, i) => (
                          <BulletItem key={i} text={r} />
                        ))}
                      </ul>
                    </Section>
                  )}

                  {/* Nice to have */}
                  {job.niceToHave?.length > 0 && (
                    <Section title="Nice to Have">
                      <ul className="space-y-2.5">
                        {job.niceToHave.map((r, i) => (
                          <BulletItem key={i} text={r} color="text-violet-500" />
                        ))}
                      </ul>
                    </Section>
                  )}
                </div>

                {/* Sidebar */}
                <div className="space-y-5">
                  {/* Benefits */}
                  {job.benefits?.length > 0 && (
                    <Section title="Benefits">
                      <ul className="space-y-2">
                        {job.benefits.map((b, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                            <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    </Section>
                  )}

                  {/* Skills */}
                  {(job.skills || job.tags || []).length > 0 && (
                    <Section title="Required Skills">
                      <div className="flex flex-wrap gap-2">
                        {(job.skills || job.tags || []).map((s) => (
                          <span key={s} className="px-3 py-1.5 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl">
                            {s}
                          </span>
                        ))}
                      </div>
                    </Section>
                  )}

                  {/* Apply CTA */}
                  <div className={`rounded-2xl p-6 ${
                    isJobClosed
                      ? "bg-slate-100 border border-slate-200"
                      : "bg-gradient-to-br from-indigo-600 to-violet-600 text-white"
                  }`}>
                    <h3 className={`font-black text-base mb-1 ${isJobClosed ? "text-slate-500" : ""}`}>
                      {!isJobApproved ? "Pending Approval" : isJobClosed ? "Applications Closed" : "Ready to apply?"}
                    </h3>
                    <p className={`text-xs mb-4 ${isJobClosed ? "text-slate-400" : "text-indigo-200"}`}>
                      {!isJobApproved
                        ? "This job is currently being reviewed by our administrators."
                        : isJobClosed
                        ? (isDeadlinePassed ? `The application deadline was ${new Date(job.deadline).toLocaleDateString()}.` : "This job is no longer accepting applications.")
                        : (job.deadline ? `Deadline: ${new Date(job.deadline).toLocaleDateString()}` : "Submit your application and let AI match your skills.")
                      }
                    </p>
                    <button
                      onClick={handleApply}
                      disabled={isJobClosed || isRecruiter || isAdmin || role !== "candidate" || hasApplied || applicationStatusLoading || applicationSubmitting}
                      className={`w-full py-3 rounded-xl font-bold text-sm transition-colors ${
                        isJobClosed || isRecruiter || isAdmin || role !== "candidate" || hasApplied || applicationStatusLoading || applicationSubmitting
                          ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                          : "job-apply-button btn-press cursor-pointer"
                      }`}
                    >
                      {isRecruiter || isAdmin || role !== "candidate" ? "Candidates Only" : hasApplied ? "Applied" : applicationStatusLoading ? "Checking application…" : !isJobApproved ? "Pending Approval" : isJobClosed ? "Applications Closed" : "Apply Now"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />

      {showApplyConfirmation && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm animate-fade-in sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !applicationSubmitting) setShowApplyConfirmation(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-application-title"
            aria-describedby="confirm-application-description"
            className="application-themed-modal relative my-auto w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-8"
          >
            <button
              type="button"
              aria-label="Close dialog"
              disabled={applicationSubmitting}
              onClick={() => setShowApplyConfirmation(false)}
              className="absolute right-4 top-4 rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <ClipboardCheck className="h-7 w-7" />
            </div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-indigo-600">Application confirmation</p>
            <h2 id="confirm-application-title" className="mb-3 pr-6 text-2xl font-black tracking-tight sm:text-3xl">Ready to apply?</h2>
            <p id="confirm-application-description" className="text-sm leading-6 text-slate-600 sm:text-base">
              You’re applying for <span className="font-bold text-slate-900">{job?.title}</span> at <span className="font-bold text-slate-900">{job?.company}</span>. Do you want to submit your application?
            </p>
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setShowApplyConfirmation(false)}
                disabled={applicationSubmitting}
                className="order-2 w-full rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:order-1"
              >
                No, stay here
              </button>
              <button
                type="button"
                onClick={confirmApply}
                disabled={applicationSubmitting}
                autoFocus
                className="order-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 sm:order-2"
              >
                {applicationSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {applicationSubmitting ? "Submitting…" : "Yes, apply"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Recruiter apply guard modal */}
      {showRecruiterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setShowRecruiterModal(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 text-center"
            onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <AlertCircle className="w-8 h-8 text-amber-500" />
            </div>
            <h2 className="text-xl font-black text-slate-900 mb-2">Recruiter Account Detected</h2>
            <p className="text-slate-500 text-sm leading-relaxed mb-6">
              Applying to jobs requires a <span className="font-bold text-slate-700">candidate account</span>. Your current account is registered as a recruiter.
            </p>
            <div className="space-y-2">
              <a href="/signup?role=candidate"
                className="block w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl transition-colors">
                Create a Candidate Account
              </a>
              <button onClick={() => setShowRecruiterModal(false)}
                className="block w-full py-3 border border-slate-200 text-slate-500 font-semibold text-sm rounded-2xl hover:bg-slate-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {applyModal.open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-4 sm:p-6 bg-slate-950/55 backdrop-blur-sm animate-fade-in"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setApplyModal({ open: false, type: "success", message: "" });
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-modal-title"
            className="application-themed-modal relative my-auto w-full max-w-lg overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white text-slate-900 shadow-[0_28px_90px_-24px_rgba(15,23,42,0.55)] animate-content-enter"
          >
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400" />
            <button
              type="button"
              aria-label="Close dialog"
              onClick={() => setApplyModal({ open: false, type: "success", message: "" })}
              className="absolute right-5 top-5 z-10 rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="px-7 pb-7 pt-10 text-center sm:px-10 sm:pb-9 sm:pt-12">
              <div className={`mx-auto mb-6 flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-2xl ring-1 ${
                applyModal.type === "success"
                  ? "bg-emerald-50 text-emerald-600 ring-emerald-100"
                  : "bg-amber-50 text-amber-600 ring-amber-100"
              }`}>
                {applyModal.type === "success" ? <CheckCircle className="h-9 w-9" /> : <ClipboardCheck className="h-9 w-9" />}
              </div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-600">
                {applyModal.type === "success" ? "Application received" : "One step to go"}
              </p>
              <h2 id="application-modal-title" className="mb-3 text-2xl font-black tracking-tight sm:text-3xl">
                {applyModal.type === "success" ? "Application submitted" : "Complete your skill test"}
              </h2>
              <p className="mx-auto max-w-sm text-sm leading-6 text-slate-600 sm:text-base">
                {applyModal.type === "success"
                  ? `Your application for ${job?.title || "this role"} at ${job?.company || "the company"} was submitted successfully. You can follow its progress any time.`
                  : applyModal.message}
              </p>

              <div className="mt-8 space-y-3">
                <Link
                  href={applyModal.type === "success" ? "/applications" : "/skill-test"}
                  onClick={() => setApplyModal({ open: false, type: "success", message: "" })}
                  className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-all hover:-translate-y-0.5 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 cursor-pointer"
                >
                  {applyModal.type === "success" ? "Track your application" : "Go to the skill test"}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <button
                  type="button"
                  onClick={() => setApplyModal({ open: false, type: "success", message: "" })}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
                >
                  Back to the job
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 premium-shadow animate-card-rise">
      <h2 className="text-base font-black text-slate-900 mb-4 pb-3 border-b border-slate-50">
        {title}
      </h2>
      {children}
    </div>
  );
}

function BulletItem({ text, color = "text-emerald-500" }) {
  return (
    <li className="flex items-start gap-2.5 text-sm text-slate-600">
      <CheckCircle className={`w-4 h-4 ${color} shrink-0 mt-0.5`} />
      {text}
    </li>
  );
}
