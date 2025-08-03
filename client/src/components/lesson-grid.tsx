
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { authenticatedRequest } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Clock, Tag, Play } from "lucide-react";

interface Lesson {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  content: string;
  duration: number;
  tags: string[];
  createdAt: Date;
}

export function LessonGrid() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [lessonModal, setLessonModal] = useState(false);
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
        title: "Error",
        description: "Failed to load lessons. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setLessonModal(true);
  };

  const completeLesson = () => {
    toast({
      title: "Lesson Completed!",
      description: "Great job! You've completed the lesson.",
    });
    setLessonModal(false);
    setSelectedLesson(null);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'beginner': return 'bg-green-100 text-green-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'grammar': return '📚';
      case 'speaking': return '🗣️';
      case 'writing': return '✍️';
      case 'vocabulary': return '🔤';
      default: return '📖';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Interactive Lessons</h2>
          <Badge variant="secondary">Loading...</Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-slate-200 rounded w-3/4"></div>
                <div className="h-4 bg-slate-200 rounded w-full"></div>
              </CardHeader>
              <CardContent>
                <div className="h-4 bg-slate-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-slate-200 rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Interactive Lessons</h2>
        <Badge variant="outline" className="bg-accent/10 text-accent">
          {lessons.length} lessons available
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {lessons.map((lesson) => (
          <Card key={lesson.id} className="hover:shadow-lg transition-shadow duration-200">
            <CardHeader>
              <div className="flex items-center justify-between">
                <span className="text-2xl">{getCategoryIcon(lesson.category)}</span>
                <Badge className={getDifficultyColor(lesson.difficulty)}>
                  {lesson.difficulty}
                </Badge>
              </div>
              <CardTitle className="text-lg">{lesson.title}</CardTitle>
              <p className="text-sm text-slate-600">{lesson.description}</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm text-slate-500">
                  <div className="flex items-center space-x-1">
                    <Clock className="w-4 h-4" />
                    <span>{lesson.duration} min</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <BookOpen className="w-4 h-4" />
                    <span>{lesson.category}</span>
                  </div>
                </div>
                
                {lesson.tags && lesson.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {lesson.tags.slice(0, 3).map((tag, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                <Button 
                  onClick={() => startLesson(lesson)}
                  className="w-full bg-primary text-white hover:bg-primary/90"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Lesson
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {lessons.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-600 mb-2">No lessons available</h3>
          <p className="text-slate-500">Check back later for new lessons!</p>
        </div>
      )}

      {/* Lesson Detail Modal */}
      <Dialog open={lessonModal} onOpenChange={setLessonModal}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <span className="text-2xl">{selectedLesson && getCategoryIcon(selectedLesson.category)}</span>
              <span>{selectedLesson?.title}</span>
            </DialogTitle>
          </DialogHeader>
          
          {selectedLesson && (
            <div className="space-y-6">
              <div className="flex items-center space-x-4">
                <Badge className={getDifficultyColor(selectedLesson.difficulty)}>
                  {selectedLesson.difficulty}
                </Badge>
                <div className="flex items-center space-x-1 text-sm text-slate-500">
                  <Clock className="w-4 h-4" />
                  <span>{selectedLesson.duration} minutes</span>
                </div>
              </div>

              <div className="prose max-w-none">
                <p className="text-slate-600 mb-4">{selectedLesson.description}</p>
                <div className="bg-slate-50 p-6 rounded-lg">
                  <h4 className="font-semibold mb-3">Lesson Content:</h4>
                  <div 
                    className="text-slate-700 prose max-w-none"
                    dangerouslySetInnerHTML={{ __html: selectedLesson.content }}
                  />
                </div>
              </div>

              {selectedLesson.tags && selectedLesson.tags.length > 0 && (
                <div>
                  <h5 className="font-medium mb-2">Tags:</h5>
                  <div className="flex flex-wrap gap-2">
                    {selectedLesson.tags.map((tag, index) => (
                      <Badge key={index} variant="outline">
                        <Tag className="w-3 h-3 mr-1" />
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setLessonModal(false)}
            >
              Close
            </Button>
            <Button
              onClick={completeLesson}
              className="bg-primary text-white hover:bg-primary/90"
            >
              Complete Lesson
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
