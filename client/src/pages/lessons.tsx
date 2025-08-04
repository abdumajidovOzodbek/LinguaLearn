
import { LessonGrid } from "@/components/lesson-grid";

export function LessonsPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Lessons</h1>
        <p className="text-slate-600">Explore structured learning materials and exercises</p>
      </div>
      <LessonGrid />
    </div>
  );
}
