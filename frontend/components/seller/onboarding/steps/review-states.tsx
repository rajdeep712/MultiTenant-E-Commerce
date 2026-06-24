"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  ArrowRight,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SubmissionInfo } from "../types";

// ─── Under Review ─────────────────────────────────────────────────────────────

export function UnderReviewStep() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <motion.div
        className="text-center space-y-5 max-w-sm"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
          <Clock className="w-6 h-6 text-amber-500" />
        </div>
        <h2 className="text-xl font-display">Application Under Review</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Your documents have been submitted and are being verified
          automatically. This usually takes a few minutes.
        </p>
        <div className="flex items-center justify-center gap-2 pt-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
          <span className="text-xs text-muted-foreground font-mono">
            Processing...
          </span>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Under Manual Review ──────────────────────────────────────────────────────

export function UnderManualReviewStep() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <motion.div
        className="text-center space-y-5 max-w-md"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="w-14 h-14 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6 text-blue-500" />
        </div>
        <h2 className="text-xl font-display">Manual Review In Progress</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Your application has been flagged for manual review by our
          verification team. This may happen due to:
        </p>
        <ul className="text-xs text-muted-foreground text-left space-y-1.5 max-w-xs mx-auto">
          <li className="flex items-start gap-2">
            <span className="w-1 h-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
            Document quality or clarity issues
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1 h-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
            Information mismatch requiring human verification
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1 h-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
            Unusual document formats or regional variations
          </li>
        </ul>
        <p className="text-xs text-muted-foreground pt-2">
          Our team typically completes manual reviews within{" "}
          <span className="text-foreground font-medium">2-3 business days</span>
          .
        </p>
      </motion.div>
    </div>
  );
}

// ─── Review Approved ──────────────────────────────────────────────────────────

interface ApprovedProps {
  info: SubmissionInfo | null;
  onProceed: () => void;
}

export function ReviewApprovedStep({ info, onProceed }: ApprovedProps) {
  const [loading, setLoading] = useState(false);
  const extractedData = info?.extractedData || {};

  const handleProceed = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/seller/proceed-to-store-setup", {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed");
      onProceed();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-8">
      <motion.div
        className="text-center space-y-4 mb-8"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-display">Application Verified!</h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Congratulations! Your seller application has been successfully
          verified. You can now proceed to set up your store.
        </p>
      </motion.div>

      {/* Extracted info */}
      {Object.keys(extractedData).length > 0 && (
        <motion.div
          className="rounded-xl border border-border p-5 space-y-3 mb-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <h3 className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
            Verified Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(extractedData).map(([key, value]) => (
              <div key={key} className="space-y-0.5">
                <p className="text-[10px] text-muted-foreground capitalize">
                  {key.replace(/_/g, " ")}
                </p>
                <p className="text-xs text-foreground">{String(value)}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Submission details */}
      {info && (
        <motion.div
          className="rounded-xl border border-border p-4 mb-6 flex items-center gap-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <div className="text-xs text-muted-foreground">
            Submission #{info.submissionNumber} · Risk Score:{" "}
            <span className="text-foreground font-medium">
              {info.riskScore ?? "N/A"}
            </span>
            {info.processedAt && (
              <>
                {" "}
                · Processed: {new Date(info.processedAt).toLocaleDateString()}
              </>
            )}
          </div>
        </motion.div>
      )}

      <div className="flex justify-end">
        <Button
          onClick={handleProceed}
          disabled={loading}
          size="lg"
          className="rounded-lg group"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              Proceed to Store Setup
              <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

// ─── Review Rejected ──────────────────────────────────────────────────────────

interface RejectedProps {
  info: SubmissionInfo | null;
}

export function ReviewRejectedStep({ info }: RejectedProps) {
  const issues = info?.documentIssues || {};
  const rejectionReasons = info?.rejectionReasons || [];

  return (
    <div className="pb-8">
      <motion.div
        className="text-center space-y-4 mb-8"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="w-16 h-16 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
          <XCircle className="w-7 h-7 text-red-500" />
        </div>
        <h2 className="text-2xl font-display">Application Not Approved</h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Unfortunately, your seller application could not be approved at this
          time. Please review the issues below.
        </p>
      </motion.div>

      {/* Rejection reasons */}
      {rejectionReasons.length > 0 && (
        <motion.div
          className="rounded-xl border border-red-200 bg-red-50/50 p-5 space-y-3 mb-5"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h3 className="text-[11px] font-mono text-red-600 uppercase tracking-wider">
            Rejection Reasons
          </h3>
          <ul className="space-y-2">
            {rejectionReasons.map((reason, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs text-red-700"
              >
                <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {reason}
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Document issues */}
      {Object.keys(issues).length > 0 && (
        <motion.div
          className="rounded-xl border border-border p-5 space-y-3 mb-5"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <h3 className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
            Document Issues
          </h3>
          <div className="space-y-2">
            {Object.entries(issues).map(([docType, issue]) => (
              <div key={docType} className="flex items-start gap-2 text-xs">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-foreground font-medium capitalize">
                    {docType.replace(/_/g, " ")}:{" "}
                  </span>
                  <span className="text-muted-foreground">{String(issue)}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Contact support */}
      <motion.div
        className="rounded-xl border border-border p-5 text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <p className="text-xs text-muted-foreground leading-relaxed">
          If you believe this is an error or need further clarification, please
          contact our support team at{" "}
          <a
            href="mailto:support@marketly.shop"
            className="text-foreground underline underline-offset-2 hover:opacity-80"
          >
            support@marketly.shop
          </a>
        </p>
      </motion.div>
    </div>
  );
}

// ─── Previous Submissions Viewer (for documents-reupload) ─────────────────────

interface PreviousSubmissionsProps {
  currentInfo: SubmissionInfo | null;
  totalSubmissions: number;
}

export function PreviousSubmissions({
  currentInfo,
  totalSubmissions,
}: PreviousSubmissionsProps) {
  const [viewingSubmission, setViewingSubmission] =
    useState<SubmissionInfo | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);

  const fetchSubmission = async (submissionNumber: number) => {
    setLoadingId(submissionNumber);
    try {
      const res = await fetch(`/api/seller/submission/${submissionNumber}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setViewingSubmission(data.data);
      setShowModal(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <motion.div
      className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 mb-5"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-start gap-3 mb-3">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-medium text-amber-800">
            Documents reupload required
          </p>
          <p className="text-[11px] text-amber-700/70 mt-0.5">
            Some of your previously submitted documents had issues. Please
            reupload corrected versions below.
          </p>
        </div>
      </div>

      {/* Previous attempts */}
      {totalSubmissions > 0 && (
        <div className="flex items-center gap-2 flex-wrap mt-3 pt-3 border-t border-amber-200/50">
          <span className="text-[10px] text-amber-700/60 font-mono">
            Previous attempts:
          </span>
          {Array.from({ length: totalSubmissions }, (_, i) => i + 1).map(
            (num) => (
              <button
                key={num}
                onClick={() =>
                  num === currentInfo?.submissionNumber
                    ? (setViewingSubmission(currentInfo), setShowModal(true))
                    : fetchSubmission(num)
                }
                disabled={loadingId === num}
                className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md border border-amber-300 bg-white hover:bg-amber-50 text-amber-700 transition-colors"
              >
                {loadingId === num ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : (
                  <Eye className="w-2.5 h-2.5" />
                )}
                #{num}
              </button>
            ),
          )}
        </div>
      )}

      {/* Submission detail modal */}
      {showModal && viewingSubmission && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-background rounded-xl border border-border shadow-2xl max-w-lg w-full max-h-[80vh] overflow-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium">
                Submission #{viewingSubmission.submissionNumber}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-muted"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Status:</span>
                <span
                  className={`font-medium ${viewingSubmission.status === "APPROVED" ? "text-emerald-600" : "text-red-600"}`}
                >
                  {viewingSubmission.status}
                </span>
              </div>
              {viewingSubmission.riskScore !== null && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Risk Score:</span>
                  <span>{viewingSubmission.riskScore}</span>
                </div>
              )}
              {viewingSubmission.rejectionReasons &&
                viewingSubmission.rejectionReasons.length > 0 && (
                  <div>
                    <p className="text-muted-foreground mb-1">Issues:</p>
                    <ul className="space-y-1 pl-3">
                      {viewingSubmission.rejectionReasons.map((r, i) => (
                        <li key={i} className="text-red-600 list-disc">
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              {viewingSubmission.documents.length > 0 && (
                <div>
                  <p className="text-muted-foreground mb-2">Documents:</p>
                  <div className="grid grid-cols-3 gap-2">
                    {viewingSubmission.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="aspect-square rounded-md overflow-hidden border border-border"
                      >
                        <img
                          src={doc.cloudinaryUrl}
                          alt={doc.documentType}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
