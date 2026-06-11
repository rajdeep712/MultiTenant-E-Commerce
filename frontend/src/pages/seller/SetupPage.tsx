import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Palette, Truck, CreditCard, ChevronLeft, ChevronRight, Loader2, Check } from "lucide-react";
import OnboardingLayout from "@/components/seller/onboarding/OnboardingLayout";
import { useSellerOnboarding } from "@/stores/seller-onboarding";

const SETUP_STEPS = ["Branding", "Categories", "Shipping", "Payments"];
const STORE_CATEGORIES = ["Fashion", "Electronics", "Home & Living", "Beauty", "Sports", "Food", "Books", "Toys", "Health", "Jewelry"];
const REGIONS = ["Pan India", "North India", "South India", "East India", "West India", "Metro Cities Only", "International"];

export default function SetupPage() {
  const navigate = useNavigate();
  const { storeSetup, updateStoreSetup, completeStep } = useSellerOnboarding();
  const [wizardStep, setWizardStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const next = () => setWizardStep((s) => Math.min(s + 1, 3));
  const prev = () => setWizardStep((s) => Math.max(s - 1, 0));

  const handleFinish = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    completeStep("setup");
    setLoading(false);
    navigate("/seller/customize");
  };

  const toggleCategory = (cat: string) => {
    const cats = storeSetup.categories.includes(cat)
      ? storeSetup.categories.filter((c) => c !== cat)
      : [...storeSetup.categories, cat];
    updateStoreSetup({ categories: cats });
  };

  const toggleRegion = (region: string) => {
    const regions = storeSetup.deliveryRegions.includes(region)
      ? storeSetup.deliveryRegions.filter((r) => r !== region)
      : [...storeSetup.deliveryRegions, region];
    updateStoreSetup({ deliveryRegions: regions });
  };

  return (
    <OnboardingLayout step="setup" title="Store Setup" subtitle="Configure your store preferences">
      <div className="space-y-6">
        {/* Wizard steps indicator */}
        <div className="flex items-center gap-2">
          {SETUP_STEPS.map((label, i) => (
            <button
              key={label}
              onClick={() => setWizardStep(i)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                i === wizardStep
                  ? "bg-[#043b3b] text-white"
                  : i < wizardStep
                    ? "bg-[#ccfbc3] text-[#043b3b]"
                    : "bg-[#f0f7f0] text-[#6d9d87]"
              }`}
            >
              {i < wizardStep && <Check className="h-3 w-3" />}
              {label}
            </button>
          ))}
        </div>

        {/* Wizard content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={wizardStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-white p-5 shadow-sm"
          >
            {wizardStep === 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Palette className="h-4 w-4 text-[#2dc088]" />
                  <h3 className="text-sm font-semibold text-[#043b3b]">Store Branding</h3>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <UploadBox label="Store Logo" subtitle="Square, 512×512px" file={storeSetup.logo} />
                  <UploadBox label="Store Banner" subtitle="1200×400px" file={storeSetup.banner} />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#6d9d87]">Store Tagline</label>
                  <input
                    type="text"
                    value={storeSetup.tagline}
                    onChange={(e) => updateStoreSetup({ tagline: e.target.value })}
                    placeholder="Your store in one line..."
                    className="input-field mt-1"
                  />
                </div>
              </div>
            )}

            {wizardStep === 1 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Upload className="h-4 w-4 text-[#2dc088]" />
                  <h3 className="text-sm font-semibold text-[#043b3b]">Store Categories</h3>
                </div>
                <p className="text-xs text-[#6d9d87]">Select categories your store will sell in</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {STORE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                        storeSetup.categories.includes(cat)
                          ? "bg-[#ccfbc3] text-[#043b3b] ring-1 ring-[#2dc088]"
                          : "bg-[#f0f7f0] text-[#224c44] hover:bg-[#e0ebe4]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Truck className="h-4 w-4 text-[#2dc088]" />
                  <h3 className="text-sm font-semibold text-[#043b3b]">Shipping Preferences</h3>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#6d9d87]">Delivery Regions</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {REGIONS.map((r) => (
                      <button
                        key={r}
                        onClick={() => toggleRegion(r)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          storeSetup.deliveryRegions.includes(r)
                            ? "bg-[#ccfbc3] text-[#043b3b]"
                            : "bg-[#f0f7f0] text-[#6d9d87] hover:bg-[#e0ebe4]"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-[#6d9d87]">Shipping Charge (₹)</label>
                    <input
                      type="number"
                      value={storeSetup.shippingCharge}
                      onChange={(e) => updateStoreSetup({ shippingCharge: Number(e.target.value) })}
                      className="input-field mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#6d9d87]">Free Shipping Above (₹)</label>
                    <input
                      type="number"
                      value={storeSetup.freeShippingThreshold}
                      onChange={(e) => updateStoreSetup({ freeShippingThreshold: Number(e.target.value) })}
                      className="input-field mt-1"
                    />
                  </div>
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <CreditCard className="h-4 w-4 text-[#2dc088]" />
                  <h3 className="text-sm font-semibold text-[#043b3b]">Payment Preferences</h3>
                </div>
                <div className="space-y-3">
                  <Toggle label="Cash on Delivery (COD)" enabled={storeSetup.codEnabled} onChange={(v) => updateStoreSetup({ codEnabled: v })} />
                  <Toggle label="UPI Payments" enabled={storeSetup.upiEnabled} onChange={(v) => updateStoreSetup({ upiEnabled: v })} />
                  <Toggle label="Bank Transfer" enabled={storeSetup.bankTransferEnabled} onChange={(v) => updateStoreSetup({ bankTransferEnabled: v })} />
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={prev}
            disabled={wizardStep === 0}
            className="flex items-center gap-1 rounded-full border border-[#e0ebe4] px-4 py-2 text-xs font-medium text-[#224c44] transition hover:bg-[#f0f7f0] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Previous
          </button>

          {wizardStep < 3 ? (
            <button
              onClick={next}
              className="flex items-center gap-1 rounded-full bg-[#043b3b] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#224c44]"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              disabled={loading}
              className="flex items-center gap-2 rounded-full bg-[#2dc088] px-5 py-2 text-xs font-semibold text-[#043b3b] transition hover:bg-[#24a375] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {loading ? "Saving..." : "Continue"}
            </button>
          )}
        </div>
      </div>
    </OnboardingLayout>
  );
}

function UploadBox({ label, subtitle }: { label: string; subtitle: string; file?: unknown }) {
  return (
    <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[#e0ebe4] p-6 transition hover:border-[#2dc088] hover:bg-[#f0f7f0]">
      <Upload className="h-5 w-5 text-[#6d9d87]" />
      <span className="text-xs font-medium text-[#224c44]">{label}</span>
      <span className="text-[10px] text-[#6d9d87]">{subtitle}</span>
      <input type="file" accept="image/*" className="hidden" />
    </label>
  );
}

function Toggle({ label, enabled, onChange }: { label: string; enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[#e0ebe4] bg-[#f0f7f0] px-4 py-3">
      <span className="text-sm text-[#224c44]">{label}</span>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative h-6 w-11 rounded-full transition ${enabled ? "bg-[#2dc088]" : "bg-[#e0ebe4]"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${enabled ? "left-5.5" : "left-0.5"}`} />
      </button>
    </div>
  );
}
