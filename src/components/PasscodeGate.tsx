import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, AlertCircle, Loader2 } from 'lucide-react';

interface PasscodeGateProps {
  brandName: string;
  isConfigured: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  onUnlock: (passcode: string, remember: boolean) => void;
}

export function PasscodeGate({
  brandName,
  isConfigured,
  isLoading,
  errorMessage,
  onUnlock,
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
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[#fafaf9]">
      <div className="w-full max-w-sm bg-white rounded-xl border border-stone-200 shadow-sm p-6 sm:p-7">
        <h1 className="text-lg font-extrabold text-stone-900 tracking-tight">{brandName}</h1>
        <p className="text-sm text-stone-500 mt-1 mb-5">
          Enter the team passcode to view the schedule.
        </p>

        {!isConfigured && (
          <div
            role="status"
            className="mb-4 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900"
          >
            Apps Script URL is not connected yet. Set{' '}
            <code className="font-mono bg-amber-100 px-1 rounded">VITE_APPS_SCRIPT_URL</code> and redeploy.
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="team-passcode"
              className="block text-xs font-semibold text-stone-600 mb-1.5"
            >
              Team Passcode
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="team-passcode"
                name="passcode"
                type={showPasscode ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter passcode"
                autoComplete="current-password"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                disabled={!isConfigured || isLoading}
                className="w-full rounded-lg border border-stone-300 bg-white pl-9 pr-10 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#d94e34] focus:ring-2 focus:ring-[#d94e34]/20 focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                disabled={!isConfigured || isLoading}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700"
              >
                {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              disabled={!isConfigured || isLoading}
              className="h-4 w-4 rounded border-stone-300 text-[#d94e34] focus:ring-[#d94e34]"
            />
            <span>Remember on this device</span>
          </label>

          <button
            type="submit"
            disabled={!isConfigured || isLoading || !passcode.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#d94e34] hover:bg-[#c14028] text-white font-semibold text-sm py-2.5 px-4 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Checking…</span>
              </>
            ) : (
              <span>View Team Schedule</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
