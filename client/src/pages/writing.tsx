
import { WritingEditor } from "@/components/writing-editor";

export function WritingPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Writing Practice</h1>
        <p className="text-slate-600">Improve your writing skills with AI-powered feedback</p>
      </div>
      <WritingEditor />
    </div>
  );
}
