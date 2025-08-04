
import { SpeakingPractice } from "@/components/speaking-practice";

export function SpeakingPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Speaking Practice</h1>
        <p className="text-slate-600">Practice pronunciation and fluency with AI feedback</p>
      </div>
      <SpeakingPractice />
    </div>
  );
}
