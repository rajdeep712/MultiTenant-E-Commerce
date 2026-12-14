"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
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
import { Skeleton } from "@/components/ui/skeleton";
import { VendorStatusCard } from "../../vendor-status";
import type { SubmissionInfo, VendorStatus } from "../types";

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
  vendor: VendorStatus | null;
  onProceed: (storeData: { storeName: string; storeSlug: string; storeDescription: string | null }) => void;
  onRefreshVendor: () => void | Promise<void>;
}

export function ReviewApprovedStep({
  info,
  vendor,
  onProceed,
  onRefreshVendor,
}: ApprovedProps) {
  const [loading, setLoading] = useState(false);
  const extractedData = info?.extractedData || {};

  const handleProceed = async () => {
    setLoading(true);
    try {
      const res = await api.post("/seller/proceed-to-store-setup");
      if (res.data.success) {
        onProceed(res.data.data);
      }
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

      <VendorStatusCard
        vendor={vendor}
        onRefresh={onRefreshVendor}
        className="mb-6"
      />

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

                {value && typeof value === "object" && Object.entries(value).map(([k, v]) => (
                  <p key={k} className="text-xs text-foreground">
                    {k}: {String(v)}
                  </p>
                ))}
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
                · Processed:{" "}
                {new Date(info.processedAt).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}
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
  const [viewingNum, setViewingNum] = useState<number | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const closeModal = () => {
    abortRef.current?.abort();
    setShowModal(false);
    setViewingSubmission(null);
    setViewingNum(null);
    setModalLoading(false);
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const fetchSubmission = async (submissionNumber: number) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingId(submissionNumber);
    setViewingSubmission(null);
    setViewingNum(submissionNumber);
    setModalLoading(true);
    setShowModal(true);

    try {
      const res = await api.get(`/seller/previous-submission-details/${submissionNumber.toString()}`, {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setViewingSubmission(res.data.data);
      }
    } catch (err: any) {
      if (err?.name === "CanceledError" || err?.name === "AbortError") return;
      console.error(err);
    } finally {
      if (!controller.signal.aborted) {
        setLoadingId(null);
        setModalLoading(false);
      }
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
                onClick={() => {
                  abortRef.current?.abort();
                  setModalLoading(false);
                  if (num === currentInfo?.submissionNumber) {
                    setViewingNum(num);
                    setViewingSubmission(currentInfo);
                    setShowModal(true);
                  } else {
                    fetchSubmission(num);
                  }
                }}
                disabled={loadingId === num}
                className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md border transition-colors ${
                  num === currentInfo?.submissionNumber
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    : "border-amber-300 bg-white hover:bg-amber-50 text-amber-700"
                }`}
              >
                {loadingId === num ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : (
                  <Eye className="w-2.5 h-2.5" />
                )}
                #{num}
                {num === currentInfo?.submissionNumber && (
                  <span className="text-[8px] font-mono px-1 py-0.5 rounded bg-emerald-200 text-emerald-800">
                    Current
                  </span>
                )}
              </button>
            ),
          )}
        </div>
      )}

      {/* Submission detail modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={closeModal}
        >
          <div
            className="bg-background rounded-xl border border-border shadow-2xl max-w-lg w-full max-h-[80vh] overflow-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium">
                Submission #
                {modalLoading ? (
                  <Skeleton className="inline-block w-6 h-3.5 align-middle" />
                ) : (
                  viewingNum
                )}
              </h3>
              <button
                onClick={closeModal}
                className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-muted"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            {modalLoading ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Skeleton className="w-12 h-3.5" />
                  <Skeleton className="w-16 h-3.5" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="w-20 h-3.5" />
                  <Skeleton className="w-24 h-3.5" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="w-16 h-3.5" />
                  <Skeleton className="w-24 h-3.5" />
                </div>
              </div>
            ) : viewingSubmission && (
              <div className="space-y-3 text-xs">
                {/* Status — only present for current submission */}
                {viewingSubmission.status && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Status:</span>
                    <span
                      className={`font-medium ${viewingSubmission.status === "APPROVED" ? "text-emerald-600" : "text-red-600"}`}
                    >
                      {viewingSubmission.status}
                    </span>
                  </div>
                )}
                {viewingSubmission.riskScore != null && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Risk Score:</span>
                    <span>{viewingSubmission.riskScore}</span>
                  </div>
                )}

                {/* Submitted on date */}
                {viewingSubmission.submittedAt && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Submitted on:</span>
                    <span>{new Date(viewingSubmission.submittedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Kolkata" })}</span>
                  </div>
                )}

                {/* Verified at date */}
                {viewingSubmission.processedAt && (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Verified at:</span>
                    <span>{new Date(viewingSubmission.processedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Kolkata" })}</span>
                  </div>
                )}

                {/* Document issues — key = doc type, defect value in red */}
                {viewingSubmission.documentIssues &&
                  Object.keys(viewingSubmission.documentIssues).length > 0 && (
                    <div>
                      <p className="text-muted-foreground mb-1">Document Issues:</p>
                      <div className="space-y-1.5 pl-2">
                        {Object.entries(viewingSubmission.documentIssues)
                          .filter(([, val]) => val && typeof val === "object" && "reason" in val)
                          .map(([docType, issue]) => {
                            const i = issue as { quality?: string; reason?: string };
                            return (
                              <div key={docType} className="flex items-start gap-2 text-xs">
                                <ShieldAlert className="w-3 h-3 text-red-500 shrink-0 mt-0.5" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-foreground capitalize">
                                    {docType.replace(/_/g, " ")}:{" "}
                                  </span>
                                  <span className="text-red-600">{i.reason}</span>
                                  {i.quality && (
                                    <span className="ml-1.5 text-[10px] font-mono px-1 py-0.5 rounded bg-red-100 text-red-700 uppercase">
                                      {i.quality.replace(/_/g, " ")}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                {/* Rejection reasons — only present for current submission */}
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

                {/* Documents with images — only present for current submission */}
                {viewingSubmission.documents && viewingSubmission.documents.length > 0 && (
                  <div>
                    <p className="text-muted-foreground mb-2">Documents:</p>
                    <div className="grid grid-cols-3 gap-3">
                      {viewingSubmission.documents.map((doc) => (
                        <div key={doc.id} className="space-y-1">
                          <p className="text-[10px] text-muted-foreground capitalize">
                            {doc.documentType.replace(/_/g, " ")}
                          </p>
                          <div className="aspect-square rounded-md overflow-hidden border border-border">
                            <img
                              src={doc.cloudinaryUrl}
                              alt={doc.documentType}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
