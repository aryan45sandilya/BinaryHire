import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Candidate, JobRole, ApplicationStatus, AIScreenResult } from "../types";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft, Star, Edit2, Trash2, Sparkles,
  Mail, Phone, Github, Linkedin, Globe, FileText,
  AlertTriangle, CheckCircle, Calendar
} from "lucide-react";

interface CandidateProfileProps {
  candidateId: string;
  onBack: () => void;
  onEdit: (candidate: Candidate) => void;
}

const PIPELINE_STEPS: ApplicationStatus[] = ["Applied", "Screening", "Interviewing", "Offered"];

export default function CandidateProfile({ candidateId, onBack, onEdit }: CandidateProfileProps) {
  const { apiFetch, user } = useAuth();

  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [jobs, setJobs] = useState<JobRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [screeningJobId, setScreeningJobId] = useState("");
  const [screenResult, setScreenResult] = useState<AIScreenResult | null>(null);
  const [screeningLoading, setScreeningLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "resume" | "ai">("overview");

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [all, allJobs] = await Promise.all([
          apiFetch("/api/candidates"),
          apiFetch("/api/jobs"),
        ]);
        const found = all.find((c: Candidate) => c.id === candidateId);
        if (!found) { setError("Candidate not found."); return; }
        setCandidate(found);
        setJobs(allJobs);
        if (allJobs.length > 0) setScreeningJobId(allJobs[0].id);
      } catch (e: any) {
        setError(e.message || "Failed to load.");
      } finally {
        setLoading(false);
      }
    })();
  }, [candidateId]);

  const toggleFav = async () => {
    if (!candidate) return;
    const u = await apiFetch(`/api/candidates/${candidate.id}/favorite`, { method: "POST" });
    setCandidate(u);
  };

  const runScreen = async () => {
    if (!candidate || !screeningJobId) return;
    try {
      setScreeningLoading(true);
      setScreenResult(null);
      const r = await apiFetch("/api/ai/screen", {
        method: "POST",
        body: JSON.stringify({ candidateId: candidate.id, jobRoleId: screeningJobId }),
      });
      setScreenResult(r);
      setActiveTab("ai");
    } catch (e) {
      console.error(e);
    } finally {
      setScreeningLoading(false);
    }
  };

  const doDelete = async () => {
    if (!candidate) return;
    await apiFetch(`/api/candidates/${candidate.id}`, { method: "DELETE" });
    onBack();
  };

  const canEdit = !!(user?.role === "Admin" || (candidate && candidate.recruiterId === user?.id));
  const isHM = user?.role === "HiringManager";

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-10 max-w-5xl mx-auto space-y-4">
        {[1,2,3].map(n => (
          <div key={n} className="h-24 bg-surface border border-rule animate-pulse rounded-none" />
        ))}
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error || !candidate) {
    return (
      <div className="p-4 sm:p-6 lg:p-10 max-w-5xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-ink-muted hover:text-ink font-mono text-xs mb-6 border border-rule px-3 py-1.5 bg-surface">
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
        <div className="bg-surface border border-rule p-12 text-center">
          <AlertTriangle className="w-8 h-8 text-danger-brick mx-auto mb-3" />
          <p className="text-ink font-serif text-lg font-bold">{error || "Not found"}</p>
        </div>
      </div>
    );
  }

  const stepIdx = PIPELINE_STEPS.indexOf(candidate.applicationStatus);
  const isTerminal = candidate.applicationStatus === "Rejected" || candidate.applicationStatus === "Archived";

  const stampClass =
    candidate.applicationStatus === "Interviewing" ? "stamp-interviewing" :
    candidate.applicationStatus === "Offered" ? "stamp-offered" :
    candidate.applicationStatus === "Rejected" ? "stamp-rejected" : "stamp-applied";

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-5xl mx-auto space-y-5 font-sans">

      {/* ── Top bar ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <button onClick={onBack}
          className="flex items-center gap-2 text-ink-muted hover:text-ink font-mono text-xs border border-rule px-3 py-1.5 bg-surface hover:border-ink transition-all">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Candidates
        </button>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={toggleFav} className="p-2 border border-rule bg-surface hover:border-accent-mustard transition-all">
            <Star className={`w-4 h-4 ${candidate.isFavorite ? "fill-accent-mustard text-accent-mustard" : "text-ink-muted"}`} />
          </button>
          {canEdit && !isHM && (
            <>
              <button onClick={() => onEdit(candidate)}
                className="flex items-center gap-1.5 px-3 py-2 border border-rule bg-surface text-ink-muted hover:text-ink hover:border-ink text-xs font-mono font-bold transition-all">
                <Edit2 className="w-3.5 h-3.5" /> EDIT
              </button>
              <button onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-2 border border-danger-brick/40 bg-danger-brick/5 text-danger-brick hover:bg-danger-brick/10 text-xs font-mono font-bold transition-all">
                <Trash2 className="w-3.5 h-3.5" /> DELETE
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Hero card ── */}
      <div className="bg-surface border border-rule p-5 sm:p-8 ledger-card-index">
        <span className="font-mono text-[9px] text-ink-muted font-bold block mb-2 uppercase tracking-wider">
          Cabinet File — {candidate.id.substring(5, 13).toUpperCase()}
        </span>
        <h1 className="font-serif text-2xl sm:text-4xl font-extrabold text-ink tracking-tight leading-tight">
          {candidate.name}
        </h1>
        <p className="text-ink-muted font-mono text-xs mt-1">
          {candidate.currentCompany} · {candidate.experience} yrs exp
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className={`ledger-stamp ${stampClass}`}>{candidate.applicationStatus}</span>
          {candidate.isFavorite && (
            <span className="px-2 py-0.5 border border-accent-mustard/40 text-accent-mustard font-mono text-[9px] font-bold">★ Starred</span>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="bg-canvas/40 border border-rule p-3 overflow-hidden">
            <div className="font-serif text-sm font-bold text-ink break-all">{candidate.expectedSalary || "N/A"}</div>
            <div className="font-mono text-[8px] text-ink-muted uppercase mt-0.5">Expected Salary</div>
          </div>
          <div className="bg-canvas/40 border border-rule p-3 overflow-hidden">
            <div className="font-serif text-sm font-bold text-ink">{candidate.noticePeriod} days</div>
            <div className="font-mono text-[8px] text-ink-muted uppercase mt-0.5">Notice Period</div>
          </div>
        </div>

        {/* Contact links */}
        <div className="mt-5 pt-4 border-t border-rule flex flex-wrap gap-3 text-[11px] font-mono text-ink-muted">
          <a href={`mailto:${candidate.email}`} className="flex items-center gap-1.5 hover:text-ink transition-colors min-w-0">
            <Mail className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{candidate.email}</span>
          </a>
          {candidate.phone && (
            <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 shrink-0" />{candidate.phone}</span>
          )}
          {candidate.linkedIn && (
            <a href={`https://${candidate.linkedIn}`} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 hover:text-accent-mustard">
              <Linkedin className="w-3.5 h-3.5 shrink-0" />LinkedIn
            </a>
          )}
          {candidate.gitHub && (
            <a href={`https://${candidate.gitHub}`} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 hover:text-accent-mustard">
              <Github className="w-3.5 h-3.5 shrink-0" />GitHub
            </a>
          )}
          {candidate.portfolio && (
            <a href={`https://${candidate.portfolio}`} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 hover:text-accent-mustard">
              <Globe className="w-3.5 h-3.5 shrink-0" />Portfolio
            </a>
          )}
        </div>
      </div>

      {/* ── Pipeline timeline ── */}
      <div className="bg-surface border border-rule p-5">
        <span className="font-mono text-[9px] text-ink-muted font-bold uppercase tracking-wider block mb-4">
          Hiring Pipeline
        </span>
        <div className="flex items-center overflow-x-auto pb-1">
          {PIPELINE_STEPS.map((step, i) => {
            const active = i === stepIdx && !isTerminal;
            const done = stepIdx > -1 && i < stepIdx && !isTerminal;
            return (
              <React.Fragment key={step}>
                <div className="flex flex-col items-center shrink-0">
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-bold font-mono ${
                    active ? "border-accent-teal bg-accent-teal text-white" :
                    done ? "border-accent-mustard text-accent-mustard" :
                    "border-rule text-ink-muted"
                  }`}>
                    {done ? <CheckCircle className="w-4 h-4" /> : i + 1}
                  </div>
                  <span className={`font-mono text-[8px] mt-1 font-bold ${active ? "text-accent-teal" : done ? "text-accent-mustard" : "text-ink-muted"}`}>
                    {step}
                  </span>
                </div>
                {i < PIPELINE_STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mb-5 mx-1 ${done ? "bg-accent-mustard" : "bg-rule"}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
        {isTerminal && (
          <div className="mt-3 text-center">
            <span className={`ledger-stamp ${stampClass}`}>{candidate.applicationStatus}</span>
          </div>
        )}
        {candidate.interviewDate && (
          <div className="mt-3 flex items-center gap-2 text-xs font-mono text-ink-muted">
            <Calendar className="w-3.5 h-3.5 text-accent-mustard" />
            Interview: <strong className="text-ink">{new Date(candidate.interviewDate).toLocaleDateString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</strong>
          </div>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-0 border-b border-rule">
        {(["overview", "resume", "ai"] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 sm:px-5 py-2.5 font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
              activeTab === tab ? "border-accent-teal text-accent-teal" : "border-transparent text-ink-muted hover:text-ink"
            }`}>
            {tab === "ai" ? "AI Screen" : tab}
          </button>
        ))}
      </div>

      {/* ── Tab content ── */}
      <AnimatePresence mode="wait">

        {activeTab === "overview" && (
          <motion.div key="overview"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="space-y-5">
            <div className="bg-surface border border-rule p-5">
              <span className="font-mono text-[9px] text-ink-muted font-bold uppercase tracking-wider block mb-3">Skills</span>
              <div className="flex flex-wrap gap-2">
                {candidate.skills.map((s, i) => (
                  <span key={i} className="px-2.5 py-1 bg-canvas border border-rule font-mono text-xs text-ink">{s}</span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-surface border border-rule p-5 space-y-2.5">
                <span className="font-mono text-[9px] text-ink-muted font-bold uppercase block">Compensation</span>
                {[
                  ["Current Salary", candidate.currentSalary || "N/A"],
                  ["Expected Salary", candidate.expectedSalary],
                  ["Notice Period", `${candidate.noticePeriod} days`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between text-xs font-mono">
                    <span className="text-ink-muted">{k}</span>
                    <span className="text-ink font-bold">{v}</span>
                  </div>
                ))}
              </div>
              <div className="bg-surface border border-rule p-5 space-y-2.5">
                <span className="font-mono text-[9px] text-ink-muted font-bold uppercase block">Meta</span>
                {[
                  ["Sourced by", candidate.recruiterName],
                  ["Added", new Date(candidate.createdAt).toLocaleDateString()],
                  ["Experience", `${candidate.experience} years`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between text-xs font-mono">
                    <span className="text-ink-muted">{k}</span>
                    <span className="text-ink font-bold">{v}</span>
                  </div>
                ))}
              </div>
            </div>
            {candidate.notes && (
              <div className="bg-surface border border-rule p-5">
                <span className="font-mono text-[9px] text-ink-muted font-bold uppercase block mb-3">Recruiter Notes</span>
                <p className="text-xs text-ink-muted leading-relaxed font-serif italic border-l-2 border-accent-teal/40 pl-3">"{candidate.notes}"</p>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "resume" && (
          <motion.div key="resume"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="bg-surface border border-rule p-5">
              <span className="font-mono text-[9px] text-ink-muted font-bold uppercase block mb-4">Resume Text</span>
              {candidate.resumeText ? (
                <pre className="text-xs text-ink-muted font-mono whitespace-pre-wrap bg-canvas/30 p-4 border border-rule overflow-auto max-h-[500px] leading-relaxed">
                  {candidate.resumeText}
                </pre>
              ) : (
                <div className="text-center py-12 text-ink-muted font-mono text-xs">
                  <FileText className="w-8 h-8 mx-auto mb-3 opacity-30" />
                  No resume on file.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === "ai" && (
          <motion.div key="ai"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="space-y-4">
            <div className="bg-surface border border-rule p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent-mustard" />
                <span className="font-mono text-xs font-bold uppercase text-ink">AI Sieve Assessment</span>
              </div>
              <select value={screeningJobId} onChange={e => setScreeningJobId(e.target.value)}
                className="w-full px-3 py-2 border border-rule bg-canvas text-ink text-xs font-mono focus:outline-none focus:border-accent-teal">
                {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
              <button onClick={runScreen} disabled={screeningLoading || !jobs.length}
                className="w-full py-2.5 bg-accent-teal text-white hover:bg-ink disabled:opacity-40 text-xs font-mono font-bold uppercase transition-all flex items-center justify-center gap-2">
                {screeningLoading
                  ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> ANALYSING...</>
                  : <><Sparkles className="w-3.5 h-3.5" /> RUN AI SCREEN</>
                }
              </button>
            </div>

            {screenResult && (
              <motion.div key="result"
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className="bg-surface border border-rule p-5 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-[9px] text-ink-muted uppercase mb-1">Match Score</div>
                    <div className="font-serif text-5xl font-extrabold text-ink">
                      {screenResult.matchScore}<span className="text-xl text-ink-muted">/100</span>
                    </div>
                  </div>
                  <span className={`px-3 py-1.5 border font-mono text-xs font-bold uppercase ${
                    screenResult.fitLevel === "High" ? "border-accent-mustard text-accent-mustard bg-accent-mustard/10" :
                    screenResult.fitLevel === "Medium" ? "border-accent-teal text-accent-teal bg-accent-teal/10" :
                    "border-danger-brick text-danger-brick bg-danger-brick/10"
                  }`}>{screenResult.fitLevel} FIT</span>
                </div>
                <div className="h-1.5 bg-rule rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }} animate={{ width: `${screenResult.matchScore}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={`h-full rounded-full ${screenResult.matchScore >= 75 ? "bg-accent-mustard" : screenResult.matchScore >= 50 ? "bg-accent-teal" : "bg-danger-brick"}`}
                  />
                </div>
                <p className="text-xs text-ink-muted leading-relaxed font-serif italic border-l-2 border-accent-mustard/40 pl-3">"{screenResult.summary}"</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="font-mono text-[9px] text-accent-mustard font-bold uppercase block mb-2">Strengths</span>
                    <ul className="space-y-1.5">
                      {screenResult.pros.map((p, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-ink-muted">
                          <span className="w-1 h-1 rounded-full bg-accent-mustard mt-1.5 shrink-0" />{p}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <span className="font-mono text-[9px] text-danger-brick font-bold uppercase block mb-2">Gaps</span>
                    <ul className="space-y-1.5">
                      {screenResult.cons.map((c, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-ink-muted">
                          <span className="w-1 h-1 rounded-full bg-danger-brick mt-1.5 shrink-0" />{c}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div>
                  <span className="font-mono text-[9px] text-ink-muted font-bold uppercase block mb-2">Interview Questions</span>
                  <ol className="space-y-2">
                    {screenResult.recommendedQuestions.map((q, i) => (
                      <li key={i} className="text-xs text-ink-muted flex gap-2">
                        <span className="font-mono font-bold text-accent-teal shrink-0">Q{i+1}.</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

      </AnimatePresence>

      {/* ── Delete confirm ── */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-surface border border-rule p-6 max-w-sm w-full relative z-10 space-y-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-danger-brick" />
                <h3 className="font-serif font-bold text-lg text-ink">Confirm Delete</h3>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                Permanently delete <strong className="text-ink">{candidate.name}</strong>? This cannot be undone.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-2 border border-rule text-xs font-mono font-bold text-ink-muted hover:bg-canvas">
                  CANCEL
                </button>
                <button onClick={doDelete}
                  className="flex-1 py-2 bg-danger-brick text-white text-xs font-mono font-bold hover:bg-ink transition-all">
                  DELETE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
