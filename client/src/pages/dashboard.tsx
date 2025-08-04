import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { SpeakingPractice } from "@/components/speaking-practice";
import { VocabularyPractice } from "@/components/vocabulary-practice";
import { WritingEditor } from "@/components/writing-editor";
import { ChatBuddy } from "@/components/chat-buddy";
import { CommunityReviews } from "@/components/community-reviews";
import { LessonGrid } from "@/components/lesson-grid";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { authService } from "@/lib/auth";
import { authenticatedRequest } from "@/lib/auth";
import { Mic, PenTool, Bot, Users, Flame, Gem, Medal, Star, Heart, Home, BookOpen } from "lucide-react";

interface UserStats {
  speakingLessons: number;
  writingSamples: number;
  chatSessions: number;
  peerReviews: number;
  currentXP: number;
  nextLevelXP: number;
  achievements: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    icon: string;
    earnedAt: string;
  }>;
}

export default function Dashboard() {
  const [user, setUser] = useState(authService.getUser());
  const [activeTab, setActiveTab] = useState("dashboard");
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserStats();
    // Also refresh user profile to get updated level
    refreshUserProfile();
  }, []);

  const refreshUserProfile = async () => {
    try {
      const response = await authenticatedRequest('GET', '/api/user/profile');
      if (response.ok) {
        const updatedUser = await response.json();
        // Update the user in localStorage and state
        authService.updateUser(updatedUser);
        setUser(updatedUser);
      }
    } catch (error) {
      console.error('Failed to refresh user profile:', error);
    }
  };

  const fetchUserStats = async () => {
    if (!user) return;
    
    try {
      const [statsResponse, achievementsResponse] = await Promise.all([
        authenticatedRequest('GET', '/api/dashboard/stats'),
        authenticatedRequest('GET', '/api/dashboard/achievements')
      ]);
      
      const stats = await statsResponse.json();
      const achievements = await achievementsResponse.json();
      
      setUserStats({
        ...stats,
        achievements: achievements || []
      });
    } catch (error) {
      console.error('Failed to fetch user stats:', error);
      // Set default values if fetch fails
      setUserStats({
        speakingLessons: 0,
        writingSamples: 0,
        chatSessions: 0,
        peerReviews: 0,
        currentXP: user?.totalPoints || 0,
        nextLevelXP: 5000,
        achievements: []
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navigation />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* User Dashboard */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-primary to-indigo-600 rounded-2xl p-6 md:p-8 text-white">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold mb-2">
                  Good morning, {user.username}!
                </h2>
                <p className="text-indigo-100 mb-4">Ready for today's English adventure?</p>
                <div className="flex items-center space-x-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold">Level {Math.floor((user.totalPoints || 0) / 5000) + 1}</div>
                    <div className="text-sm text-indigo-200">Current Level</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{user.streak}/{user.weeklyGoal}</div>
                    <div className="text-sm text-indigo-200">Weekly Goal</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{userStats?.currentXP?.toLocaleString() || user.totalPoints.toLocaleString()}</div>
                    <div className="text-sm text-indigo-200">Total Points</div>
                  </div>
                </div>
              </div>
              <div className="mt-6 md:mt-0">
                <div className="relative w-24 h-24">
                  {userStats && (
                    <>
                      <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="40" stroke="rgba(255,255,255,0.2)" strokeWidth="8" fill="none"></circle>
                        <circle 
                          cx="50" 
                          cy="50" 
                          r="40" 
                          stroke="white" 
                          strokeWidth="8" 
                          fill="none" 
                          strokeDasharray="251.2" 
                          strokeDashoffset={251.2 * (1 - (userStats.currentXP % 5000) / 5000)} 
                          strokeLinecap="round"
                        ></circle>
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-lg font-bold">
                          {Math.round(((userStats.currentXP % 5000) / 5000) * 100)}%
                        </span>
                      </div>
                    </>
                  )}
                  {!userStats && (
                    <>
                      <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="40" stroke="rgba(255,255,255,0.2)" strokeWidth="8" fill="none"></circle>
                        <circle 
                          cx="50" 
                          cy="50" 
                          r="40" 
                          stroke="white" 
                          strokeWidth="8" 
                          fill="none" 
                          strokeDasharray="251.2" 
                          strokeDashoffset={251.2 * (1 - 0.7)} 
                          strokeLinecap="round"
                        ></circle>
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-lg font-bold">70%</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveTab("speaking")}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <Mic className="text-red-600 w-6 h-6" />
                </div>
                <span className="text-xs bg-secondary/10 text-secondary px-2 py-1 rounded-full font-medium">Next Level</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Speaking Practice</h3>
              <p className="text-sm text-slate-600 mb-4">AI-powered pronunciation feedback</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">{userStats?.speakingLessons || 0} lessons completed</span>
                <Button size="sm" onClick={(e) => { e.stopPropagation(); setActiveTab("speaking"); }}>Start Practice</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveTab("writing")}>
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
                <span className="text-xs text-slate-500">{userStats?.writingSamples || 0} essays reviewed</span>
                <Button size="sm" onClick={(e) => { e.stopPropagation(); setActiveTab("writing"); }}>Write Now</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveTab("chat")}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <Bot className="text-secondary w-6 h-6" />
                </div>
                <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">AI Powered</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Chat Buddy</h3>
              <p className="text-sm text-slate-600 mb-4">Conversation with AI tutor</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">{userStats?.chatSessions || 0} conversations</span>
                <Button size="sm" onClick={(e) => { e.stopPropagation(); setActiveTab("chat"); }}>Chat Now</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveTab("community")}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="text-purple-600 w-6 h-6" />
                </div>
                <span className="text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded-full font-medium">Social</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Peer Review</h3>
              <p className="text-sm text-slate-600 mb-4">Learn from community</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">{userStats?.peerReviews || 0} reviews given</span>
                <Button size="sm" onClick={(e) => { e.stopPropagation(); setActiveTab("community"); }}>Join Now</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Area with Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="dashboard" className="flex items-center space-x-2">
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="speaking" className="flex items-center space-x-2">
              <Mic className="w-4 h-4" />
              <span className="hidden sm:inline">Speaking</span>
            </TabsTrigger>
            <TabsTrigger value="writing" className="flex items-center space-x-2">
              <PenTool className="w-4 h-4" />
              <span className="hidden sm:inline">Writing</span>
            </TabsTrigger>
              <TabsTrigger value="vocabulary" className="flex items-center space-x-2">
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Vocabulary</span>
            </TabsTrigger>
            <TabsTrigger value="chat" className="flex items-center space-x-2">
              <Bot className="w-4 h-4" />
              <span className="hidden sm:inline">Chat</span>
            </TabsTrigger>
            <TabsTrigger value="community" className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Community</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <LessonGrid />
              </div>
              <div className="space-y-6">
                {/* Progress & Achievements */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Achievements</h3>

                    <div className="space-y-3">
                      {userStats?.achievements && userStats.achievements.length > 0 ? (
                        userStats.achievements.slice(0, 3).map((achievement, index) => (
                          <div key={achievement.id} className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                              {achievement.icon === 'medal' && <Medal className="text-accent w-5 h-5" />}
                              {achievement.icon === 'star' && <Star className="text-secondary w-5 h-5" />}
                              {achievement.icon === 'heart' && <Heart className="text-purple-600 w-5 h-5" />}
                              {achievement.icon === 'flame' && <Flame className="text-red-500 w-5 h-5" />}
                              {!['medal', 'star', 'heart', 'flame'].includes(achievement.icon) && <Medal className="text-accent w-5 h-5" />}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900">{achievement.title}</p>
                              <p className="text-xs text-slate-500">{achievement.description}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <>
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                              <Medal className="text-accent w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900">Speaking Streak</p>
                              <p className="text-xs text-slate-500">{user.streak} days in a row</p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                              <Star className="text-secondary w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900">Grammar Master</p>
                              <p className="text-xs text-slate-500">Keep practicing!</p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                              <Heart className="text-purple-600 w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900">Community Helper</p>
                              <p className="text-xs text-slate-500">{(userStats?.peerReviews || 0)} peer reviews</p>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600">Next Level Progress</span>
                        <span className="font-medium text-slate-900">
                          {userStats ? 
                            `${(userStats.currentXP % userStats.nextLevelXP).toLocaleString()} / ${userStats.nextLevelXP.toLocaleString()} XP` :
                            `${user.totalPoints.toLocaleString()} / 5,000 XP`
                          }
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
                        <div 
                          className="bg-gradient-to-r from-primary to-secondary h-2 rounded-full" 
                          style={{
                            width: userStats ? 
                              `${Math.round(((userStats.currentXP % userStats.nextLevelXP) / userStats.nextLevelXP) * 100)}%` : 
                              "57%"
                          }}
                        ></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="speaking">
            <SpeakingPractice />
          </TabsContent>

             <TabsContent value="vocabulary">
            <VocabularyPractice />
          </TabsContent>

          <TabsContent value="writing">
            <WritingEditor />
          </TabsContent>

          <TabsContent value="chat" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <ChatBuddy />
            </div>
            <div>
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Chat Tips</h3>
                  <div className="space-y-3 text-sm text-slate-600">
                    <p>• Ask questions about grammar</p>
                    <p>• Practice conversations</p>
                    <p>• Get pronunciation help</p>
                    <p>• Learn new vocabulary</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="community">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <CommunityReviews />
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Community Stats</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Reviews Given</span>
                      <span className="font-medium">24</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Reviews Received</span>
                      <span className="font-medium">18</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Helpful Votes</span>
                      <span className="font-medium">92</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Button size="lg" className="rounded-full w-14 h-14 shadow-lg">
          <span className="text-xl">+</span>
        </Button>
      </div>
    </div>
  );
}