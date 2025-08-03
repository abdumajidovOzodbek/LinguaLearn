import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { authenticatedRequest } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Star, Clock } from "lucide-react";

interface Lesson {
  id: string;
  title: string;
  content: string;
  difficulty: string;
  category: string;
  duration: number;
  rating: number;
}

export function LessonGrid() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadLessons();
  }, []);

  const loadLessons = async () => {
    try {
      const response = await authenticatedRequest('GET', '/api/lessons');
      const lessonsData = await response.json();
      setLessons(lessonsData);
    } catch (error) {
      console.error('Failed to load lessons:', error);
      toast({
        title: "Loading Error",
        description: "Failed to load lessons. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startLesson = (lessonId: string) => {
    toast({
      title: "Lesson Started",
      description: "Opening lesson interface...",
    });
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'grammar':
        return 'bg-blue-100 text-blue-600';
      case 'pronunciation':
        return 'bg-red-100 text-red-600';
      case 'vocabulary':
        return 'bg-secondary/10 text-secondary';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  const getDifficultyLevel = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner':
        return 'Beginner';
      case 'intermediate':
        return 'Intermediate';
      case 'advanced':
        return 'Advanced';
      default:
        return 'Unknown';
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < rating 
            ? 'text-accent fill-current' 
            : 'text-slate-300'
        }`}
      />
    ));
  };

  if (isLoading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-slate-900">Recommended Lessons</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-slate-200 rounded w-3/4 mb-4"></div>
                <div className="h-3 bg-slate-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-slate-200 rounded w-full mb-4"></div>
                <div className="h-8 bg-slate-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-slate-900">Recommended Lessons</h3>
        <Button variant="ghost" className="text-primary hover:text-primary/80">
          View All Lessons
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {lessons.map((lesson) => (
          <Card key={lesson.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <Badge 
                  variant="secondary" 
                  className={getCategoryColor(lesson.category)}
                >
                  {lesson.category.charAt(0).toUpperCase() + lesson.category.slice(1)}
                </Badge>
                <div className="flex items-center space-x-1 text-xs text-slate-500">
                  <Clock className="w-3 h-3" />
                  <span>{lesson.duration} min</span>
                </div>
              </div>
              
              <h4 className="font-semibold text-slate-900 mb-2">{lesson.title}</h4>
              <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                {lesson.content.substring(0, 100)}...
              </p>
              
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-1">
                  {renderStars(lesson.rating)}
                </div>
                <span className="text-xs text-slate-500">
                  {getDifficultyLevel(lesson.difficulty)}
                </span>
              </div>
              
              <Button
                onClick={() => startLesson(lesson.id)}
                className="w-full"
              >
                Start Lesson
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
