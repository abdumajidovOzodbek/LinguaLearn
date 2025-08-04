import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Home, PenTool, Mic, MessageSquare, Users, BookOpen, LogOut } from "lucide-react";

export function Navigation() {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user) {
    return null;
  }

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="bg-white border-b border-slate-200 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/dashboard" className="text-xl font-bold text-slate-900">
              LinguaAI
            </Link>

            <div className="hidden md:flex space-x-1">
              <Link to="/dashboard">
                <Button 
                  variant={isActive("/dashboard") ? "default" : "ghost"} 
                  size="sm" 
                  className="flex items-center space-x-2"
                >
                  <Home className="w-4 h-4" />
                  <span>Dashboard</span>
                </Button>
              </Link>

              <Link to="/writing">
                <Button 
                  variant={isActive("/writing") ? "default" : "ghost"} 
                  size="sm" 
                  className="flex items-center space-x-2"
                >
                  <PenTool className="w-4 h-4" />
                  <span>Writing</span>
                </Button>
              </Link>

              <Link to="/speaking">
                <Button 
                  variant={isActive("/speaking") ? "default" : "ghost"} 
                  size="sm" 
                  className="flex items-center space-x-2"
                >
                  <Mic className="w-4 h-4" />
                  <span>Speaking</span>
                </Button>
              </Link>

              <Link to="/chat">
                <Button 
                  variant={isActive("/chat") ? "default" : "ghost"} 
                  size="sm" 
                  className="flex items-center space-x-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Chat</span>
                </Button>
              </Link>

              <Link to="/community">
                <Button 
                  variant={isActive("/community") ? "default" : "ghost"} 
                  size="sm" 
                  className="flex items-center space-x-2"
                >
                  <Users className="w-4 h-4" />
                  <span>Community</span>
                </Button>
              </Link>

              <Link to="/lessons">
                <Button 
                  variant={isActive("/lessons") ? "default" : "ghost"} 
                  size="sm" 
                  className="flex items-center space-x-2"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Lessons</span>
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-sm text-slate-600">
              Level {user.level} • {user.totalPoints} XP
            </span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={logout}
              className="flex items-center space-x-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}