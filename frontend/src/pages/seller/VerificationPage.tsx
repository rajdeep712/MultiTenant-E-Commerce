import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Upload, X, FileText, Camera, Loader2, CheckCircle2 } from "lucide-react";
import OnboardingLayout from "@/components/seller/onboarding/OnboardingLayout";
import { useSellerOnboarding } from "@/stores/seller-onboarding";
import type { UploadedFile } from "@/types/seller";

const DOCUMENTS = [
  { key: "aadhaar", label: "Aadhaar Card", category: "Identity", accept: "image/*,.pdf" },
  { key: "pan", label: "PAN Card", category: "Identity", accept: "image/*,.pdf" },
  { key: "passport", label: "Passport", category: "Identity", accept: "image/*,.pdf" },
  { key: "gstCertificate", label: "GST Certificate", category: "Business", accept: "image/*,.pdf" },
  { key: "tradeLicense", label: "Trade License", category: "Business", accept: "image/*,.pdf" },
  { key: "cancelledCheque", label: "Cancelled Cheque", category: "Bank", accept: "image/*,.pdf" },
  { key: "selfie", label: "Selfie with ID", category: "Self Verification", accept: "image/*" },
] as const;

export default function VerificationPage() {
  const navigate = useNavigate();
  const { verificationDocs, updateVerificationDocs, completeStep } = useSellerOnboarding();
  const [loading, setLoading] = useState(false);

  const handleUpload = async (key: string, file: File) => {
    const uploadFile: UploadedFile = {
      name: file.name,
      size: file.size,
      type: file.type,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
      status: "uploading",
      progress: 0,
    };
    updateVerificationDocs({ [key]: uploadFile });

    // Simulate upload
    for (let i = 0; i <= 100; i += 20) {
      await new Promise((r) => setTimeout(r, 200));
      updateVerificationDocs({ [key]: { ...uploadFile, progress: i } });
    }
    updateVerificationDocs({ [key]: { ...uploadFile, status: "success", progress: 100 } });
  };

  const handleRemove = (key: string) => {
    updateVerificationDocs({ [key]: undefined });
  };

  const handleSubmit = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    completeStep("verification");
    setLoading(false);
    navigate("/seller/setup");
  };

  const uploadedCount = Object.values(verificationDocs).filter((v) => v?.status === "success").length;
  const categories = [...new Set(DOCUMENTS.map((d) => d.category))];

  return (
    <OnboardingLayout
      step="verification"
      title="Document Verification"
      subtitle="Upload your identity and business documents"
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3 rounded-xl bg-[#ccfbc3]/30 p-3">
          <FileText className="h-4 w-4 text-[#2dc088]" />
          <span className="text-xs text-[#224c44]">
            {uploadedCount} of {DOCUMENTS.length} documents uploaded. At least Aadhaar + PAN required.
          </span>
        </div>

        {categories.map((cat) => (
          <div key={cat}>
            <h3 className="text-sm font-semibold text-[#043b3b] mb-3">{cat}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {DOCUMENTS.filter((d) => d.category === cat).map((doc) => {
                const file = verificationDocs[doc.key as keyof typeof verificationDocs];
                return (
                  <UploadCard
                    key={doc.key}
                    label={doc.label}
                    accept={doc.accept}
                    file={file}
                    onUpload={(f) => handleUpload(doc.key, f)}
                    onRemove={() => handleRemove(doc.key)}
                    isSelfie={doc.key === "selfie"}
                  />
                );
              })}
            </div>
          </div>
        ))}

        <button
          onClick={handleSubmit}
          disabled={loading || uploadedCount < 2}
          className="w-full rounded-full bg-[#2dc088] py-3 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375] disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Processing..." : "Continue"}
        </button>
      </div>
    </OnboardingLayout>
  );
}

function UploadCard({
  label,
  accept,
  file,
  onUpload,
  onRemove,
  isSelfie,
}: {
  label: string;
  accept: string;
  file?: UploadedFile;
  onUpload: (f: File) => void;
  onRemove: () => void;
  isSelfie?: boolean;
}) {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) onUpload(f);
  };

  if (file?.status === "success") {
    return (
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        className="flex items-center gap-3 rounded-xl border border-[#2dc088]/30 bg-[#ccfbc3]/10 p-3"
      >
        {file.preview ? (
          <img src={file.preview} alt="" className="h-10 w-10 rounded-lg object-cover" />
        ) : (
          <FileText className="h-10 w-10 text-[#2dc088] p-2 bg-[#ccfbc3]/30 rounded-lg" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-[#224c44] truncate">{file.name}</p>
          <p className="text-[10px] text-[#6d9d87]">{(file.size / 1024).toFixed(0)} KB</p>
        </div>
        <CheckCircle2 className="h-4 w-4 text-[#2dc088] flex-shrink-0" />
        <button onClick={onRemove} className="text-[#6d9d87] hover:text-red-500 flex-shrink-0">
          <X className="h-4 w-4" />
        </button>
      </motion.div>
    );
  }

  if (file?.status === "uploading") {
    return (
      <div className="rounded-xl border border-[#e0ebe4] bg-white p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#2dc088]" />
          <span className="text-xs text-[#224c44]">Uploading {label}...</span>
        </div>
        <div className="h-1.5 rounded-full bg-[#e0ebe4]">
          <div className="h-1.5 rounded-full bg-[#2dc088] transition-all" style={{ width: `${file.progress}%` }} />
        </div>
      </div>
    );
  }

  return (
    <label
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[#e0ebe4] bg-white p-4 transition hover:border-[#2dc088] hover:bg-[#f0f7f0]"
    >
      {isSelfie ? <Camera className="h-5 w-5 text-[#6d9d87]" /> : <Upload className="h-5 w-5 text-[#6d9d87]" />}
      <span className="text-xs font-medium text-[#224c44]">{label}</span>
      <span className="text-[10px] text-[#6d9d87]">Drag & drop or click</span>
      <input type="file" accept={accept} onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} className="hidden" />
    </label>
  );
}
