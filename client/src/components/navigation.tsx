import { authService } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Flame, Gem, Menu } from "lucide-react";

export function Navigation() {
  const user = authService.getUser();

  const handleLogout = () => {
    authService.logout();
    window.location.reload();
  };

  return (
    <nav className="bg-white shadow-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <h1 className="text-2xl font-bold text-primary">LinguaAI</h1>
            </div>
            <div className="hidden md:block ml-10">
              <div className="flex items-baseline space-x-4">
                <a href="#dashboard" className="text-primary font-medium px-3 py-2 rounded-md text-sm">Dashboard</a>
                <a href="#lessons" className="text-slate-600 hover:text-slate-900 px-3 py-2 rounded-md text-sm">Lessons</a>
                <a href="#practice" className="text-slate-600 hover:text-slate-900 px-3 py-2 rounded-md text-sm">Practice</a>
                <a href="#community" className="text-slate-600 hover:text-slate-900 px-3 py-2 rounded-md text-sm">Community</a>
              </div>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="ml-4 flex items-center md:ml-6">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Flame className="text-accent w-4 h-4" />
                  <span className="text-sm font-medium">{user?.streak || 0} day streak</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Gem className="text-primary w-4 h-4" />
                  <span className="text-sm font-medium">{user?.totalPoints?.toLocaleString() || 0}</span>
                </div>
                <div className="relative">
                  <img 
                    className="h-8 w-8 rounded-full" 
                    src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=150&h=150" 
                    alt="User profile" 
                  />
                </div>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </div>
            </div>
          </div>
          <div className="md:hidden">
            <Button variant="ghost" size="sm">
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
