import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Store, MapPin, Receipt, Landmark } from "lucide-react";
import OnboardingLayout from "@/components/seller/onboarding/OnboardingLayout";
import { useSellerOnboarding } from "@/stores/seller-onboarding";

const CATEGORIES = ["Fashion", "Electronics", "Home & Living", "Beauty", "Sports", "Toys", "Books", "Food"];
const YEARS = ["Less than 1 year", "1-3 years", "3-5 years", "5-10 years", "10+ years"];

export default function BusinessInfoPage() {
  const navigate = useNavigate();
  const { businessInfo, updateBusinessInfo, completeStep } = useSellerOnboarding();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!businessInfo.storeName.trim()) e.storeName = "Required";
    if (!businessInfo.storeSlug.trim()) e.storeSlug = "Required";
    if (!businessInfo.category) e.category = "Required";
    if (!businessInfo.city.trim()) e.city = "Required";
    if (!businessInfo.pinCode.trim()) e.pinCode = "Required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    completeStep("business-info");
    setLoading(false);
    navigate("/seller/verification");
  };

  const handleSlug = (name: string) => {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    updateBusinessInfo({ storeName: name, storeSlug: slug });
  };

  return (
    <OnboardingLayout
      step="business-info"
      title="Business Information"
      subtitle="Tell us about your business and store"
    >
      <div className="space-y-6">
        {/* Store Information */}
        <Section icon={Store} title="Store Information">
          <Field label="Store Name" error={errors.storeName}>
            <input
              type="text"
              value={businessInfo.storeName}
              onChange={(e) => handleSlug(e.target.value)}
              placeholder="My Awesome Store"
              className="input-field"
            />
          </Field>
          <Field label="Store URL" error={errors.storeSlug}>
            <div className="flex items-center rounded-xl border border-[#e0ebe4] bg-[#f0f7f0] overflow-hidden">
              <span className="px-3 text-xs text-[#6d9d87] whitespace-nowrap">marketly.com/</span>
              <input
                type="text"
                value={businessInfo.storeSlug}
                onChange={(e) => updateBusinessInfo({ storeSlug: e.target.value })}
                className="flex-1 bg-white px-3 py-2.5 text-sm outline-none border-l border-[#e0ebe4]"
              />
            </div>
          </Field>
          <Field label="Store Description">
            <textarea
              value={businessInfo.storeDescription}
              onChange={(e) => updateBusinessInfo({ storeDescription: e.target.value })}
              placeholder="Describe what your store sells..."
              rows={3}
              className="input-field resize-none"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" error={errors.category}>
              <select
                value={businessInfo.category}
                onChange={(e) => updateBusinessInfo({ category: e.target.value })}
                className="input-field"
              >
                <option value="">Select category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Years in Business">
              <select
                value={businessInfo.yearsInBusiness}
                onChange={(e) => updateBusinessInfo({ yearsInBusiness: e.target.value })}
                className="input-field"
              >
                <option value="">Select</option>
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </Field>
          </div>
        </Section>

        {/* Address */}
        <Section icon={MapPin} title="Business Address">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Country">
              <input type="text" value={businessInfo.country} onChange={(e) => updateBusinessInfo({ country: e.target.value })} placeholder="India" className="input-field" />
            </Field>
            <Field label="State">
              <input type="text" value={businessInfo.state} onChange={(e) => updateBusinessInfo({ state: e.target.value })} placeholder="Maharashtra" className="input-field" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" error={errors.city}>
              <input type="text" value={businessInfo.city} onChange={(e) => updateBusinessInfo({ city: e.target.value })} placeholder="Mumbai" className="input-field" />
            </Field>
            <Field label="PIN Code" error={errors.pinCode}>
              <input type="text" value={businessInfo.pinCode} onChange={(e) => updateBusinessInfo({ pinCode: e.target.value })} placeholder="400001" className="input-field" />
            </Field>
          </div>
          <Field label="Full Address">
            <input type="text" value={businessInfo.address} onChange={(e) => updateBusinessInfo({ address: e.target.value })} placeholder="Street address, building, floor" className="input-field" />
          </Field>
        </Section>

        {/* Tax */}
        <Section icon={Receipt} title="Tax Information">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="GST Number">
              <input type="text" value={businessInfo.gstNumber} onChange={(e) => updateBusinessInfo({ gstNumber: e.target.value })} placeholder="22AAAAA0000A1Z5" className="input-field" />
            </Field>
            <Field label="PAN Number">
              <input type="text" value={businessInfo.panNumber} onChange={(e) => updateBusinessInfo({ panNumber: e.target.value })} placeholder="ABCDE1234F" className="input-field" />
            </Field>
          </div>
        </Section>

        {/* Bank */}
        <Section icon={Landmark} title="Bank Information">
          <Field label="Account Holder Name">
            <input type="text" value={businessInfo.accountHolderName} onChange={(e) => updateBusinessInfo({ accountHolderName: e.target.value })} placeholder="John Doe" className="input-field" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Account Number">
              <input type="text" value={businessInfo.accountNumber} onChange={(e) => updateBusinessInfo({ accountNumber: e.target.value })} placeholder="1234567890" className="input-field" />
            </Field>
            <Field label="IFSC Code">
              <input type="text" value={businessInfo.ifscCode} onChange={(e) => updateBusinessInfo({ ifscCode: e.target.value })} placeholder="SBIN0001234" className="input-field" />
            </Field>
          </div>
        </Section>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full rounded-full bg-[#2dc088] py-3 text-sm font-semibold text-[#043b3b] transition hover:bg-[#24a375] disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Saving..." : "Continue"}
        </button>
      </div>
    </OnboardingLayout>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof Store; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-[#2dc088]" />
        <h3 className="text-sm font-semibold text-[#043b3b]">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-[#6d9d87]">{label}</label>
      <div className="mt-1">{children}</div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
