
import { CommunityReviews } from "@/components/community-reviews";

export function CommunityPage() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Community</h1>
        <p className="text-slate-600">Connect with other learners and share feedback</p>
      </div>
      <CommunityReviews />
    </div>
  );
}
