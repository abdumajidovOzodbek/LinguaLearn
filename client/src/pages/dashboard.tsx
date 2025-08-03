import { Navigation } from "@/components/navigation";
import { SpeakingPractice } from "@/components/speaking-practice";
import { WritingEditor } from "@/components/writing-editor";
import { ChatBuddy } from "@/components/chat-buddy";
import { CommunityReviews } from "@/components/community-reviews";
import { LessonGrid } from "@/components/lesson-grid";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { authService } from "@/lib/auth";
import { Mic, PenTool, Bot, Users, Flame, Gem, Medal, Star, Heart } from "lucide-react";

export default function Dashboard() {
  const user = authService.getUser();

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
                    <div className="text-2xl font-bold">Level {user.level}</div>
                    <div className="text-sm text-indigo-200">Current Level</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{user.streak}/7</div>
                    <div className="text-sm text-indigo-200">Weekly Goal</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{user.totalPoints.toLocaleString()}</div>
                    <div className="text-sm text-indigo-200">Total Points</div>
                  </div>
                </div>
              </div>
              <div className="mt-6 md:mt-0">
                <div className="relative w-24 h-24">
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
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="hover:shadow-md transition-shadow">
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
                <span className="text-xs text-slate-500">12 lessons completed</span>
                <Button size="sm">Start Practice</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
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
                <span className="text-xs text-slate-500">8 essays reviewed</span>
                <Button size="sm">Write Now</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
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
                <span className="text-xs text-slate-500">24 conversations</span>
                <Button size="sm">Chat Now</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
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
                <span className="text-xs text-slate-500">3 pending reviews</span>
                <Button size="sm">Join Now</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Learning Area */}
          <div className="lg:col-span-2 space-y-6">
            <SpeakingPractice />
            <WritingEditor />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <ChatBuddy />
            <CommunityReviews />
            
            {/* Progress & Achievements */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Achievements</h3>
                
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                      <Medal className="text-accent w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">Speaking Streak</p>
                      <p className="text-xs text-slate-500">7 days in a row</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                      <Star className="text-secondary w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">Grammar Master</p>
                      <p className="text-xs text-slate-500">100% accuracy</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Heart className="text-purple-600 w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">Community Helper</p>
                      <p className="text-xs text-slate-500">10 peer reviews</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Next Level Progress</span>
                    <span className="font-medium text-slate-900">2,847 / 5,000 XP</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
                    <div className="bg-gradient-to-r from-primary to-secondary h-2 rounded-full" style={{width: "57%"}}></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Recommended Lessons */}
        <div className="mt-8">
          <LessonGrid />
        </div>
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
