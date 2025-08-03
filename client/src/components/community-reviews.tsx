import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { authenticatedRequest } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { VolumeX, FileText } from "lucide-react";

interface PendingReview {
  id: string;
  userId: string;
  content?: string;
  transcript?: string;
  createdAt: Date;
  type: 'writing' | 'speaking';
}

export function CommunityReviews() {
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadPendingReviews();
  }, []);

  const loadPendingReviews = async () => {
    try {
      const response = await authenticatedRequest('GET', '/api/community/pending-reviews');
      const reviews = await response.json();
      
      // Transform the data to match our interface
      const transformedReviews: PendingReview[] = reviews.map((review: any) => ({
        id: review.id,
        userId: review.userId,
        content: review.content || review.transcript,
        type: review.content ? 'writing' : 'speaking',
        createdAt: new Date(review.createdAt)
      }));
      
      setPendingReviews(transformedReviews);
    } catch (error) {
      console.error('Failed to load pending reviews:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReview = async (reviewId: string, type: 'writing' | 'speaking') => {
    // In a real implementation, this would open a detailed review modal
    toast({
      title: "Review Started",
      description: `Opening ${type} review interface...`,
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Community Reviews</h3>
            <Badge variant="secondary">Loading...</Badge>
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-slate-200 rounded-lg p-4 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-slate-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900">Community Reviews</h3>
          <Badge variant="outline" className="bg-accent/10 text-accent">
            {pendingReviews.length} pending
          </Badge>
        </div>
        
        {/* Review Items */}
        <div className="space-y-4">
          {pendingReviews.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-500">No pending reviews at the moment.</p>
              <p className="text-sm text-slate-400 mt-1">Check back later for new submissions!</p>
            </div>
          ) : (
            pendingReviews.slice(0, 3).map((review) => (
              <div key={review.id} className="border border-slate-200 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <img 
                    src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=100&h=100" 
                    alt="User profile" 
                    className="w-8 h-8 rounded-full" 
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900">Anonymous User</p>
                    <p className="text-xs text-slate-500">
                      Level {Math.floor(Math.random() * 10) + 1} • {review.type === 'writing' ? 'Writing' : 'Speaking'}
                    </p>
                  </div>
                </div>
                
                {review.type === 'writing' ? (
                  <p className="text-sm text-slate-700 mb-3">
                    "{review.content?.substring(0, 80)}..."
                  </p>
                ) : (
                  <div className="flex items-center space-x-2 mb-3">
                    <VolumeX className="text-slate-400 w-4 h-4" />
                    <p className="text-sm text-slate-700">Pronunciation practice recording</p>
                  </div>
                )}
                
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">
                    {Math.floor(Math.random() * 24)} hours ago
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleReview(review.id, review.type)}
                    className="text-primary hover:bg-primary/5"
                  >
                    {review.type === 'writing' ? (
                      <>
                        <FileText className="w-4 h-4 mr-1" />
                        Review
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-4 h-4 mr-1" />
                        Listen & Review
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
        
        {pendingReviews.length > 3 && (
          <Button
            variant="ghost"
            className="w-full mt-4 text-primary hover:bg-primary/5"
          >
            View All Reviews
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
