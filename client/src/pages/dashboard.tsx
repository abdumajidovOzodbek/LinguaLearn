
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

  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard/stats'],
    enabled: !!user,
  });

  const { data: achievements = [] } = useQuery<Achievement[]>({
    queryKey: ['/api/dashboard/achievements'],
    enabled: !!user,
  });

  const progressPercentage = stats ? (stats.currentXP / stats.nextLevelXP) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Welcome back, {user?.username}! 👋
        </h1>
        <p className="text-slate-600 mb-6">Continue your English learning journey</p>
      </div>

      {/* Progress Section */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Your Progress</h3>
              <p className="text-sm text-slate-600">Level {user?.level || 1}</p>
            </div>
            <div className="flex items-center space-x-2">
              <Flame className="text-orange-500 w-5 h-5" />
              <span className="text-sm font-medium">{stats?.currentXP || 0} XP</span>
            </div>
          </div>
          <Progress value={progressPercentage} className="mb-2" />
          <p className="text-xs text-slate-500">
            {(stats?.nextLevelXP || 5000) - (stats?.currentXP || 0)} XP to next level
          </p>
        </CardContent>
      </Card>

      {/* Recent Achievements */}
      {achievements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Award className="w-5 h-5 text-yellow-600" />
              <span>Recent Achievements</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {achievements.slice(0, 3).map((achievement) => (
                <div key={achievement.id} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-slate-900">{achievement.title}</h4>
                    <p className="text-sm text-slate-600">{achievement.description}</p>
                  </div>
                  <Badge variant="secondary">+{achievement.points} XP</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Learning Modules */}
      <div>
        <h2 className="text-xl font-semibold text-slate-900 mb-4">Learning Modules</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                  <span className="text-xs text-slate-500">{stats?.writingSamples || 0} essays reviewed</span>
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
                  <span className="text-xs text-slate-500">{stats?.speakingLessons || 0} sessions completed</span>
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
                  <span className="text-xs text-slate-500">{stats?.chatSessions || 0} conversations</span>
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
                  <span className="text-xs text-slate-500">{stats?.peerReviews || 0} reviews given</span>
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

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Target className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-slate-900">{stats?.writingSamples || 0}</div>
            <div className="text-xs text-slate-600">Essays Written</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <Mic className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-slate-900">{stats?.speakingLessons || 0}</div>
            <div className="text-xs text-slate-600">Speaking Sessions</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <MessageSquare className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-slate-900">{stats?.chatSessions || 0}</div>
            <div className="text-xs text-slate-600">Chat Sessions</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <Users className="w-8 h-8 text-orange-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-slate-900">{stats?.peerReviews || 0}</div>
            <div className="text-xs text-slate-600">Peer Reviews</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
