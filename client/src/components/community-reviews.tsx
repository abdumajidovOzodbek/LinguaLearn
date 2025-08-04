import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { authenticatedRequest } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { VolumeX, FileText, Star } from "lucide-react";

interface PendingReview {
  id: string;
  userId: string;
  content?: string;
  transcript?: string;
  createdAt: Date;
  type: 'writing' | 'speaking';
  username?: string;
}

export function CommunityReviews() {
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState<PendingReview | null>(null);
  const [reviewModal, setReviewModal] = useState(false);
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);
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
        createdAt: new Date(review.createdAt),
        username: review.username || 'Anonymous User'
      }));
      
      setPendingReviews(transformedReviews);
    } catch (error) {
      console.error('Failed to load pending reviews:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReview = (review: PendingReview) => {
    console.log('Opening review modal for:', review);
    setSelectedReview(review);
    setRating(0);
    setComments("");
    setReviewModal(true);
  };

  const submitReview = async () => {
    if (!selectedReview || rating === 0 || !comments.trim()) {
      toast({
        title: "Invalid Review",
        description: "Please provide both a rating and comments.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await authenticatedRequest('POST', '/api/community/review', {
        targetId: selectedReview.id,
        targetType: selectedReview.type,
        rating,
        comments,
      });

      if (!response.ok) {
        throw new Error('Failed to submit review');
      }

      toast({
        title: "Review Submitted",
        description: "Thank you for helping the community!",
      });

      setReviewModal(false);
      setSelectedReview(null);
      setRating(0);
      setComments("");
      
      // Remove the reviewed item from the list
      setPendingReviews(prev => prev.filter(r => r.id !== selectedReview.id));
      
    } catch (error) {
      console.error('Review submission error:', error);
      toast({
        title: "Review Failed",
        description: "Could not submit review. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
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
            (showAllReviews ? pendingReviews : pendingReviews.slice(0, 3)).map((review) => (
              <div key={review.id} className="border border-slate-200 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                    {(review.username || 'A').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{review.username || 'Anonymous User'}</p>
                    <p className="text-xs text-slate-500">
                      {review.type === 'writing' ? 'Writing Sample' : 'Speaking Practice'}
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
                    {new Date(review.createdAt).toLocaleDateString()} at {new Date(review.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleReview(review)}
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
            onClick={() => setShowAllReviews(!showAllReviews)}
          >
            {showAllReviews ? 'Show Less' : 'View All Reviews'}
          </Button>
        )}
      </CardContent>

      {/* Review Modal */}
      <Dialog open={reviewModal} onOpenChange={setReviewModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Review {selectedReview?.type === 'writing' ? 'Writing Sample' : 'Speaking Practice'}
            </DialogTitle>
          </DialogHeader>
          
          {selectedReview && (
            <div className="space-y-4">
              {/* Content Display */}
              <div className="border rounded-lg p-4 bg-slate-50">
                <Label className="text-sm font-medium text-slate-700 mb-2 block">
                  {selectedReview.type === 'writing' ? 'Writing Content:' : 'Speech Transcript:'}
                </Label>
                <p className="text-slate-900">
                  {selectedReview.content || 'No content available'}
                </p>
              </div>

              {/* Rating */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Rating (1-5 stars)</Label>
                <div className="flex space-x-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Button
                      key={star}
                      variant="ghost"
                      size="sm"
                      onClick={() => setRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating 
                            ? 'fill-yellow-400 text-yellow-400' 
                            : 'text-slate-300'
                        }`}
                      />
                    </Button>
                  ))}
                </div>
              </div>

              {/* Comments */}
              <div className="space-y-2">
                <Label htmlFor="comments" className="text-sm font-medium">
                  Review Comments
                </Label>
                <Textarea
                  id="comments"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Provide helpful feedback and suggestions..."
                  rows={4}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReviewModal(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              onClick={submitReview}
              disabled={submitting || rating === 0}
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
