
import { useState, useEffect } from "react";
import {
  X,
  LockKeyhole,
  Headset,
  ChevronRight,
  ArrowLeft,
  Mail,
} from "lucide-react";

export default function SettingsModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState("profile");

  useEffect(() => {
    if (isOpen) {
      setActiveTab("profile");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const goBack = () => setActiveTab("profile");

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-5 backdrop-blur-md"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-white/20 p-6 text-white shadow-2xl"
        style={{
          background:
            "linear-gradient(145deg, rgba(82,16,20,0.96), rgba(36,4,10,0.98))",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          animation: "settingsPop 0.25s ease-out",
        }}
      >
        <div className="mb-7 flex items-center justify-between">
          <div>
            <p className="text-[10px] tracking-[0.3em] text-white/50">
              SLAYDAY
            </p>

            <h2 className="mt-1 text-2xl font-bold">
              {activeTab === "profile" && "Settings"}
              {activeTab === "password" && "Change Password"}
              {activeTab === "support" && "Customer Support"}
            </h2>
          </div>

          <button
            type="button"
            onClick={activeTab === "profile" ? onClose : goBack}
            className="rounded-full border border-white/20 bg-white/10 p-2 transition hover:bg-white/20"
          >
            {activeTab === "profile" ? (
              <X size={18} />
            ) : (
              <ArrowLeft size={18} />
            )}
          </button>
        </div>

        {activeTab === "profile" && (
          <div className="space-y-3">
            <p className="mb-5 text-sm text-white/55">
              Manage your account and preferences.
            </p>

            <button
              type="button"
              onClick={() => setActiveTab("password")}
              className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-white/[0.07] p-4 transition hover:bg-white/[0.14]"
            >
              <span className="flex items-center gap-3">
                <span className="rounded-xl bg-white/10 p-3">
                  <LockKeyhole size={19} />
                </span>

                <span className="text-left">
                  <span className="block text-sm font-semibold">
                    Change Password
                  </span>
                  <span className="text-xs text-white/50">
                    Manage account security
                  </span>
                </span>
              </span>

              <ChevronRight size={18} />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("support")}
              className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-white/[0.07] p-4 transition hover:bg-white/[0.14]"
            >
              <span className="flex items-center gap-3">
                <span className="rounded-xl bg-white/10 p-3">
                  <Headset size={19} />
                </span>

                <span className="text-left">
                  <span className="block text-sm font-semibold">
                    Customer Support
                  </span>
                  <span className="text-xs text-white/50">
                    We're here to help you
                  </span>
                </span>
              </span>

              <ChevronRight size={18} />
            </button>

            <p className="pt-6 text-center text-[9px] tracking-[0.3em] text-white/35">
              SLAYDAY · STYLE YOUR EVERYDAY
            </p>
          </div>
        )}

        {activeTab === "password" && (
          <div className="space-y-4">
            <LockKeyhole size={30} />

            <h3 className="font-semibold">
              Keep Your Account Secure
            </h3>

            <p className="text-sm leading-relaxed text-white/60">
              Manage your password and account security here.
              Connect this section to your password update API
              to enable actual password changes.
            </p>

            <button
              type="button"
              onClick={goBack}
              className="w-full rounded-xl border border-white/20 bg-white/10 py-3 text-sm transition hover:bg-white/20"
            >
              Back to Settings
            </button>
          </div>
        )}

        {activeTab === "support" && (
          <div className="space-y-5">
            <div className="flex justify-center py-3">
              <Headset size={40} />
            </div>

            <div className="text-center">
              <h3 className="mb-2 text-lg font-semibold">
                Need a Little Help?
              </h3>

              <p className="text-sm leading-relaxed text-white/60">
                Having trouble using SlayDay? We're here to help
                with your wardrobe, outfit planning, and account concerns.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.07] p-4">
              <Mail size={20} />
              <span className="text-sm">
                Contact your SlayDay administrator
              </span>
            </div>

            <button
              type="button"
              onClick={goBack}
              className="w-full rounded-xl border border-white/20 bg-white/10 py-3 text-sm transition hover:bg-white/20"
            >
              Got it!
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes settingsPop {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
}
