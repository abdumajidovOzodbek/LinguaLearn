import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { authenticatedRequest } from "@/lib/auth";
import { Link } from "react-router-dom";
import { 
  Trophy, 
  Target, 
  Clock, 
  Users, 
  BookOpen, 
  PenTool, 
  Mic, 
  MessageSquare,
  Award,
  Flame,
  Star,
  ArrowRight
} from "lucide-react";

interface DashboardStats {
  speakingLessons: number;
  writingSamples: number;
  chatSessions: number;
  peerReviews: number;
  currentXP: number;
  nextLevelXP: number;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  type: 'milestone' | 'streak' | 'social' | 'skill';
  earnedAt: string;
  points: number;
}

export function Dashboard() {
  const { user } = useAuth();

return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Welcome back, {user?.username}! 👋
        </h1>
        <p className="text-slate-600 mb-6">Continue your English learning journey</p>
      </div>
          <Link to="/writing">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <PenTool className="text-blue-600 w-6 h-6" />
                  </div>
                  <span className="text-xs bg-accent/10 text-accent px-2 py-1 rounded-full font-medium">Hot</span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Smart Writing</h3>
                <p className="text-sm text-slate-600 mb-4">Real-time grammar correction</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{user?.writingSamples || 0} essays reviewed</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/speaking">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Mic className="text-green-600 w-6 h-6" />
                  </div>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">New</span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Voice Practice</h3>
                <p className="text-sm text-slate-600 mb-4">AI pronunciation feedback</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{user?.speakingLessons || 0} sessions completed</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/chat">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <MessageSquare className="text-purple-600 w-6 h-6" />
                  </div>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">AI Chat Buddy</h3>
                <p className="text-sm text-slate-600 mb-4">Conversational practice</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{user?.chatSessions || 0} conversations</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/community">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Users className="text-orange-600 w-6 h-6" />
                  </div>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Peer Reviews</h3>
                <p className="text-sm text-slate-600 mb-4">Community feedback</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{user?.peerReviews || 0} reviews given</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/lessons">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                    <BookOpen className="text-indigo-600 w-6 h-6" />
                  </div>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Structured Lessons</h3>
                <p className="text-sm text-slate-600 mb-4">Curated learning content</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">50+ lessons available</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </CardContent>
            </Card>
          </Link>
</div>
      </div>
    </div>
  );
}