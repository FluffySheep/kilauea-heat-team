import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Flame, Lock, ShieldCheck, Sparkles, AlertCircle, Loader2 } from 'lucide-react';

interface PasscodeGateProps {
  brandName: string;
  isConfigured: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  onUnlock: (passcode: string, remember: boolean) => void;
  onEnterDemo: () => void;
}

export function PasscodeGate({
  brandName,
  isConfigured,
  isLoading,
  errorMessage,
  onUnlock,
  onEnterDemo,
}: PasscodeGateProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [remember, setRemember] = useState(true);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || isLoading) return;
    onUnlock(passcode, remember);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-gradient-to-b from-[#fff7f4] via-[#fafaf9] to-[#f5f5f4]">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl shadow-stone-200/70 border border-stone-200/80 overflow-hidden">
          {/* Top accent band */}
          <div className="h-1.5 bg-gradient-to-r from-[#d94e34] via-[#e87042] to-[#f59e0b]" />

          <div className="p-7 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#d94e34] to-[#b83b24] text-white flex items-center justify-center shadow-md shadow-[#d94e34]/25 shrink-0">
                <Flame className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#c84b31]">
                  Team Schedule Portal
                </p>
                <h1 className="text-xl font-extrabold text-stone-900 tracking-tight">
                  {brandName}
                </h1>
              </div>
            </div>

            <p className="text-sm text-stone-600 leading-relaxed mb-6">
              Enter the team passcode from your captain to view match times, locations, availability,
              and schedule updates. <span className="font-medium text-stone-800">No Google account required.</span>
            </p>

            {!isConfigured && (
              <div
                role="status"
                className="mb-5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 leading-relaxed"
              >
                <p className="font-semibold mb-1">Google Apps Script URL not connected yet</p>
                <p className="text-amber-800">
                  Set <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">VITE_APPS_SCRIPT_URL</code>{' '}
                  in GitHub repository variables (or <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">.env.local</code>)
                  following <code className="font-mono">apps-script/README.md</code>, or preview the layout with sample data below.
                </p>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="team-passcode"
                  className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1.5"
                >
                  Team Passcode
                </label>
                <div className="relative">
                  <Lock
                    className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="team-passcode"
                    name="passcode"
                    type={showPasscode ? 'text' : 'password'}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter team passcode"
                    autoComplete="current-password"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={!isConfigured || isLoading}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/50 pl-10 pr-11 py-3 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-[#d94e34] focus:ring-2 focus:ring-[#d94e34]/20 focus:outline-none disabled:opacity-50 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    disabled={!isConfigured || isLoading}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700 rounded-lg transition disabled:opacity-50"
                  >
                    {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-stone-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  disabled={!isConfigured || isLoading}
                  className="h-4 w-4 rounded border-stone-300 text-[#d94e34] focus:ring-[#d94e34]"
                />
                <span>Keep unlocked on this device</span>
              </label>

              <button
                type="submit"
                disabled={!isConfigured || isLoading || !passcode.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#d94e34] hover:bg-[#c14028] active:bg-[#a93620] text-white font-semibold text-sm py-3 px-4 shadow-sm shadow-[#d94e34]/25 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Checking passcode…</span>
                  </>
                ) : (
                  <span>View Team Schedule</span>
                )}
              </button>
            </form>

            {!isConfigured && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 font-medium text-sm py-2.5 px-4 transition cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-[#d94e34]" />
                  <span>Preview with Sample Schedule</span>
                </button>
              </div>
            )}
          </div>

          <div className="bg-stone-50 border-t border-stone-100 px-7 py-3.5 flex items-center gap-2 text-xs text-stone-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Read-only live view synced directly from the team Schedule sheet.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
