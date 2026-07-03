"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import {
  ArrowRight,
  Loader2,
  Upload,
  X,
  CheckCircle2,
  Crop as CropIcon,
  LoaderIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ReactCrop, { type Crop, type PixelCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import type { BusinessType } from "../types";
import axios, { AxiosError } from "axios";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── Document Config ──────────────────────────────────────────────────────────

interface DocField {
  type: string;
  label: string;
  required: boolean;
}

function getRequiredDocs(bt: BusinessType): DocField[] {
  switch (bt) {
    case "INDIVIDUAL":
      return [
        { type: "pan", label: "PAN Card", required: true },
        { type: "gst", label: "GST Certificate", required: false },
        {
          type: "bankProof",
          label: "Cancelled Cheque / Bank Statement",
          required: true,
        },
      ];
    case "SMALL_BUSINESS":
      return [
        { type: "pan", label: "PAN Card", required: true },
        { type: "gst", label: "GST Certificate", required: true },
        {
          type: "bankProof",
          label: "Cancelled Cheque / Bank Statement",
          required: true,
        },
        { type: "tradeLicense", label: "Trade License", required: false },
      ];
    case "BRAND":
      return [
        { type: "pan", label: "PAN Card", required: true },
        { type: "gst", label: "GST Certificate", required: true },
        {
          type: "bankProof",
          label: "Cancelled Cheque / Bank Statement",
          required: true,
        },
        {
          type: "tradeCertificate",
          label: "Trademark Certificate",
          required: false,
        },
      ];
    case "COMPANY":
      return [
        { type: "pan", label: "PAN Card", required: true },
        { type: "gst", label: "GST Certificate", required: true },
        { type: "tradeLicense", label: "Trade License", required: true },
        {
          type: "bankProof",
          label: "Cancelled Cheque / Bank Statement",
          required: true,
        },
        { type: "COI", label: "Certificate Of Incorporation", required: true },
      ];
    default:
      return [];
  }
}

function RequiredStar() {
  return <span className="text-destructive text-[10px] ml-0.5">*</span>;
}

const MAX_SIZE = 1 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];


function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <LoaderIcon
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}


// ─── Crop Helper ──────────────────────────────────────────────────────────────

function getCroppedBlob(
  image: HTMLImageElement,
  crop: PixelCrop,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  canvas.width = crop.width * scaleX;
  canvas.height = crop.height * scaleY;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(
    image,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.width * scaleX,
    crop.height * scaleY,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to crop"));
      },
      "image/jpeg",
      0.92,
    );
  });
}

// ─── Crop Modal ───────────────────────────────────────────────────────────────

function CropModal({
  src,
  onDone,
  onCancel,
}: {
  src: string;
  onDone: (blob: Blob) => void;
  onCancel: () => void;
}) {
  const [crop, setCrop] = useState<Crop>({
    unit: "%",
    x: 5,
    y: 5,
    width: 90,
    height: 90,
  });
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!imgRef.current || !completedCrop) return;
    setSaving(true);
    try {
      const blob = await getCroppedBlob(imgRef.current, completedCrop);
      onDone(blob);
    } catch {
      /* ignore */
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-background rounded-xl border border-border shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <CropIcon className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium">Crop Document</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-muted/20">
          <ReactCrop
            crop={crop}
            onChange={(c) => setCrop(c)}
            onComplete={(c) => setCompletedCrop(c)}
            className="max-h-[60vh]"
          >
            <img
              ref={imgRef}
              src={src}
              alt="Crop"
              className="max-h-[60vh] object-contain"
            />
          </ReactCrop>
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={saving || !completedCrop}
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              "Crop & Save"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Upload State ─────────────────────────────────────────────────────────────

interface UploadState {
  file: File | null;
  croppedBlob: Blob | null;
  croppedPreview: string | null;
  error: string | null;
}

// ─── Single Document Card ─────────────────────────────────────────────────────

function DocumentCard({
  doc,
  state,
  onFileChange,
}: {
  doc: DocField;
  state: UploadState;
  onFileChange: (
    file: File | null,
    croppedBlob?: Blob,
    croppedPreview?: string,
  ) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const validateAndCrop = (file: File) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      onFileChange(null);
      setCropSrc(null);
      // Set error via parent
      onFileChange(null); // triggers error reset
      alert("Only image files are allowed");
      return;
    }
    if (file.size > MAX_SIZE) {
      onFileChange(null);
      setCropSrc(null);
      alert("File must be less than 1 MB");
      return;
    }
    // Open crop modal
    setRawFile(file);
    setCropSrc(URL.createObjectURL(file));
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) validateAndCrop(f);
  }, []);
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback(() => setDragOver(false), []);
  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) validateAndCrop(f);
    e.target.value = "";
  };

  const handleCropDone = (blob: Blob) => {
    const preview = URL.createObjectURL(blob);
    onFileChange(rawFile, blob, preview);
    setCropSrc(null);
    setRawFile(null);
  };

  const handleCropCancel = () => {
    setCropSrc(null);
    setRawFile(null);
  };

  const discard = () => {
    onFileChange(null);
  };

  return (
    <>
      {/* Preview Modal */}
      {showPreview && state.croppedPreview && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowPreview(false)}
        >
          <div
            className="relative max-w-2xl w-full max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="absolute -top-10 right-0 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
            >
              <X className="w-4 h-4 text-white" />
            </button>
            <img
              src={state.croppedPreview}
              alt={doc.label}
              className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}

      {/* Crop Modal */}
      {cropSrc && (
        <CropModal
          src={cropSrc}
          onDone={handleCropDone}
          onCancel={handleCropCancel}
        />
      )}

      <div className="rounded-xl border border-border p-4 space-y-3">
        {/* Label */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-normal text-muted-foreground">
            {doc.label}
            {doc.required ? (
              <RequiredStar />
            ) : (
              <span className="text-[10px] text-muted-foreground/50 ml-1.5">
                (optional)
              </span>
            )}
          </span>
          {state.croppedBlob && !state.error && (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          )}
        </div>

        {/* Preview or Dropzone */}
        {state.croppedPreview ? (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border">
            <div
              className="w-14 h-14 rounded-md overflow-hidden border border-border shrink-0 bg-muted/20 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => setShowPreview(true)}
            >
              <img
                src={state.croppedPreview}
                alt={doc.label}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-foreground truncate">
                {state.file?.name || "Cropped image"}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {state.croppedBlob
                  ? `${(state.croppedBlob.size / 1024).toFixed(0)} KB (cropped)`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={discard}
              className="shrink-0 w-7 h-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors"
              title="Remove"
            >
              <X className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </div>
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => inputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center gap-2 p-6 rounded-lg border-2 border-dashed cursor-pointer transition-all ${dragOver ? "border-foreground/30 bg-foreground/[0.02]" : "border-border hover:border-foreground/15 hover:bg-muted/20"}`}
          >
            <Upload className="w-5 h-5 text-muted-foreground/50" />
            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                <span className="text-foreground/70 font-medium">
                  Click to upload
                </span>{" "}
                or drag & drop
              </p>
              <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                Image only, max 1 MB · You&apos;ll crop after selecting
              </p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleSelect}
              className="hidden"
            />
          </div>
        )}

        {state.error && (
          <p className="text-[11px] text-destructive">{state.error}</p>
        )}
      </div>
    </>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  businessType: BusinessType;
  onComplete: () => void;
  setGlobalLoading: (loading: boolean) => void;
}

export function DocumentUploadStep({ businessType, onComplete, setGlobalLoading }: Props) {
  const docs = getRequiredDocs(businessType);
  const [states, setStates] = useState<Record<string, UploadState>>(() => {
    const init: Record<string, UploadState> = {};
    docs.forEach((d) => {
      init[d.type] = {
        file: null,
        croppedBlob: null,
        croppedPreview: null,
        error: null,
      };
    });
    return init;
  });
  const [submitting, setSubmitting] = useState(false);


  // Sync local loading/resending with parent globalLoading
  useEffect(() => {
    setGlobalLoading?.(submitting);
  }, [submitting, setGlobalLoading]);


  const handleFileChange = (
    docType: string,
    file: File | null,
    croppedBlob?: Blob,
    croppedPreview?: string,
  ) => {
    if (!file) {
      setStates((prev) => ({
        ...prev,
        [docType]: {
          file: null,
          croppedBlob: null,
          croppedPreview: null,
          error: null,
        },
      }));
      return;
    }
    setStates((prev) => ({
      ...prev,
      [docType]: {
        file,
        croppedBlob: croppedBlob || null,
        croppedPreview: croppedPreview || null,
        error: null,
      },
    }));
  };

  const allRequiredUploaded = docs
    .filter((d) => d.required)
    .every((d) => states[d.type]?.croppedBlob !== null);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      docs.forEach((d) => {
        const s = states[d.type];
        if (s?.croppedBlob) {
          formData.append(d.type, s.croppedBlob, `${d.type}.jpg`);
        }
      });

      const res = await api.post("/seller/documents", formData);
      toast.info("You will receive an email upon confirmation.")
      onComplete();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorCode = error.response?.data?.errorCode;

        if (errorCode === 'NO_DOCUMENTS') {
          toast.error(error.response?.data?.message)
        } else if (errorCode === "INVALID_DOCUMENTS" || "MISSING_DOCUMENTS") {
          toast.error("Some documents are missing or invalid.")
        } else {
          toast.error(error.response?.data?.message)
        }
      }

      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-8">
      {/* Header */}
      <motion.div
        className="mb-8"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <span className="inline-flex items-center gap-3 text-xs font-mono text-muted-foreground mb-3">
          <span className="w-6 h-px bg-foreground/20" />
          Step 3
        </span>
        <h1 className="text-2xl sm:text-3xl font-display tracking-tight">
          Upload Documents
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-md">
          Upload clear images of the required documents. You can crop to the
          edges after selecting. Each file must be an image under 1 MB.
        </p>
      </motion.div>

      {/* 2-col grid, last odd item centered */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {docs.map((doc, i) => {
          // If last item and odd count, center it
          const isLastOdd = docs.length % 2 !== 0 && i === docs.length - 1;
          return (
            <motion.div
              key={doc.type}
              className={
                isLastOdd
                  ? "sm:col-start-1 sm:col-end-3 sm:max-w-[50%] sm:mx-auto sm:w-full"
                  : ""
              }
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <DocumentCard
                doc={doc}
                state={states[doc.type]}
                onFileChange={(file, blob, preview) =>
                  handleFileChange(doc.type, file, blob, preview)
                }
              />
            </motion.div>
          );
        })}
      </div>

      {/* Submit */}
      <div className={`w-full mt-4 ${submitting || !allRequiredUploaded ? "cursor-not-allowed" : ""}`}>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || !allRequiredUploaded}
          size="lg"
          className={`w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 text-sm group transition-opacity ${!allRequiredUploaded ? "opacity-40 pointer-events-none" : ""} cursor-pointer`}
        >
          {submitting ? (
            <Spinner />
          ) : (
            <>
              Submit Documents
              <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </div>
    </div >
  );
}
