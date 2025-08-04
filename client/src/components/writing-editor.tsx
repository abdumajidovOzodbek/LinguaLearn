import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { authenticatedRequest } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Lightbulb, Star, FileText, CheckCircle } from "lucide-react";

interface GrammarSuggestion {
  type: 'grammar' | 'style' | 'vocabulary';
  issue: string;
  suggestion: string;
  position?: { start: number; end: number };
}

interface GrammarFeedback {
  score: number;
  suggestions: GrammarSuggestion[];
  correctedText: string;
  wordCount: number;
}

interface WritingSubmission {
  id: string;
  content: string;
  prompt: string;
  score: number;
  feedback: GrammarFeedback;
  submittedAt: string;
  status: 'pending' | 'reviewed' | 'completed';
}

export function WritingEditor() {
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<GrammarFeedback | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [submissions, setSubmissions] = useState<WritingSubmission[]>([]);
  const [currentTab, setCurrentTab] = useState("write");
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const [expandedReviews, setExpandedReviews] = useState<Set<string>>(new Set());

  const prompts = [
    "Describe your ideal weekend and explain why these activities make you happy.",
    "Write about a memorable trip you took and what made it special.",
    "Discuss the advantages and disadvantages of remote work.",
    "Describe your favorite book or movie and explain why you recommend it.",
    "Write about a skill you would like to learn and why it interests you.",
    "Explain how technology has changed daily life in the past decade.",
    "Describe your hometown and what makes it unique.",
    "Write about a person who has influenced your life significantly.",
    "Discuss the importance of environmental protection in modern society.",
    "Describe your dream job and the steps you would take to achieve it.",
    "Write about a cultural tradition from your country that you value.",
    "Explain the benefits and challenges of learning a second language.",
    "Describe a problem in your community and propose a solution.",
    "Write about your favorite season and the activities you enjoy during it.",
    "Discuss the role of social media in modern communication.",
    "Describe a goal you have achieved and the challenges you overcame.",
    "Write about the importance of friendship in your life.",
    "Explain how food brings people together in your culture.",
    "Describe a historical event that interests you and why.",
    "Write about the balance between work and personal life."
  ];
  
  const [currentPrompt, setCurrentPrompt] = useState(prompts[Math.floor(Math.random() * prompts.length)]);
  
  const getNewPrompt = () => {
    let newPrompt;
    do {
      newPrompt = prompts[Math.floor(Math.random() * prompts.length)];
    } while (newPrompt === currentPrompt && prompts.length > 1);
    setCurrentPrompt(newPrompt);
  };

  useEffect(() => {
    const debounceTimeout = setTimeout(() => {
      if (text.trim().length > 10) {
        analyzeText();
      } else {
        setFeedback(null);
      }
    }, 2000);

    return () => clearTimeout(debounceTimeout);
  }, [text]);

  const analyzeText = async () => {
    if (!text.trim()) return;

    setIsAnalyzing(true);
    try {
      const response = await authenticatedRequest('POST', '/api/writing/analyze', {
        content: text,
        prompt: prompt
      });
      const result = await response.json();
      setFeedback(result.feedback);
    } catch (error) {
      console.error('Analysis failed:', error);
      toast({
        title: "Analysis Error",
        description: "Unable to analyze text. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const applySuggestion = (suggestion: GrammarSuggestion) => {
    if (feedback?.correctedText) {
      setText(feedback.correctedText);
      setFeedback(null);
      toast({
        title: "Suggestion Applied",
        description: `${suggestion.type === 'grammar' ? 'Grammar correction' : 'Style suggestion'} has been applied to your text.`,
      });
    } else {
      toast({
        title: "Manual Edit Needed",
        description: suggestion.suggestion,
      });
    }
  };

  const submitForReview = async () => {
    if (!text.trim()) {
      toast({
        title: "No Content",
        description: "Please write something before submitting.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await authenticatedRequest('POST', '/api/writing/submit', {
        content: text,
        prompt: prompt
      });

      const result = await response.json();

      // Reload submissions to get the latest data from server
      await loadSubmissions();
      setCurrentTab("reviews");

      toast({
        title: "Analysis Complete",
        description: `Your writing scored ${result.feedback.score}% and has been saved to your reviews.`,
      });

      setText("");
      setFeedback(null);
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      const response = await authenticatedRequest('GET', '/api/writing/user-samples');
      if (response.ok) {
        const data = await response.json();
        // Transform the data to match the expected format
        const transformedSubmissions = data.map((sample: any) => ({
          id: sample.id,
          content: sample.content,
          prompt: sample.prompt,
          score: sample.grammarScore,
          feedback: sample.aiFeedback,
          submittedAt: sample.createdAt,
          status: 'completed'
        }));
        setSubmissions(transformedSubmissions);
      }
    } catch (error) {
      console.error('Failed to load submissions:', error);
      toast({
        title: "Error",
        description: "Failed to load your writing history.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Tabs value={currentTab} onValueChange={setCurrentTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="write" className="flex items-center space-x-2">
            <FileText className="w-4 h-4" />
            <span>Write</span>
          </TabsTrigger>
          <TabsTrigger value="reviews" className="flex items-center space-x-2">
            <Star className="w-4 h-4" />
            <span>My Reviews ({submissions.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="write" className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-slate-900">Smart Writing Practice</h3>
                <Badge variant="secondary">Real-time AI</Badge>
              </div>

              <div className="mb-4">
                <div className="bg-slate-50 rounded-lg p-4 mb-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-slate-900">Writing Prompt:</h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={getNewPrompt}
                      className="text-xs text-indigo-600 hover:text-indigo-800"
                    >
                      New Prompt
                    </Button>
                  </div>
                  <p className="text-slate-700">{currentPrompt}</p>
                </div>
              </div>

              {/* Writing Interface */}
              <div className="relative">
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full h-40 resize-none"
                  placeholder="Start writing your response here..."
                />

                {/* Real-time Analysis Indicator */}
                {isAnalyzing && (
                  <div className="absolute right-2 top-2">
                    <Badge variant="outline" className="bg-accent/10 text-accent">
                      Analyzing...
                    </Badge>
                  </div>
                )}

                {feedback && feedback.suggestions.length > 0 && (
                  <div className="absolute right-2 top-2">
                    <Badge variant="outline" className="bg-accent/10 text-accent">
                      {feedback.suggestions.length} suggestions
                    </Badge>
                  </div>
                )}
              </div>

              {/* Grammar Feedback Panel */}
              {feedback && feedback.suggestions && feedback.suggestions.length > 0 && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-slate-900">AI Suggestions:</h4>
                    {feedback.suggestions.length > 3 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowAllSuggestions(!showAllSuggestions)}
                        className="text-xs"
                      >
                        {showAllSuggestions ? 'Show Less' : `Show More (${feedback.suggestions.length})`}
                      </Button>
                    )}
                  </div>
                  {(showAllSuggestions ? feedback.suggestions : feedback.suggestions.slice(0, 3)).map((suggestion, index) => (
                    <div key={index} className={`border rounded-lg p-3 ${
                      suggestion.type === 'grammar' 
                        ? 'bg-accent/5 border-accent/20' 
                        : 'bg-blue-50 border-blue-200'
                    }`}>
                      <div className="flex items-start space-x-2">
                        {suggestion.type === 'grammar' ? (
                          <AlertTriangle className="text-accent w-4 h-4 mt-0.5" />
                        ) : (
                          <Lightbulb className="text-blue-600 w-4 h-4 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className="text-sm text-slate-900 font-medium">
                            {suggestion.type === 'grammar' ? 'Grammar Issue' : 'Style Suggestion'}
                          </p>
                          <p className="text-sm text-slate-600">{suggestion.issue}</p>
                          <p className="text-sm text-slate-600 mt-1">
                            <strong>Suggestion:</strong> {suggestion.suggestion}
                          </p>
                          <Button
                            variant="link"
                            size="sm"
                            className="h-auto p-0 text-primary hover:underline mt-1"
                            onClick={() => applySuggestion(suggestion)}
                          >
                            Apply {suggestion.type === 'grammar' ? 'correction' : 'suggestion'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-center mt-6">
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-slate-500">
                    Words: <span className="font-medium">{text.split(/\s+/).filter(word => word.length > 0).length}</span>
                  </span>
                  {feedback && (
                    <span className="text-sm text-slate-500">
                      Grammar Score: <span className="text-secondary font-medium">{feedback.score}%</span>
                    </span>
                  )}
                </div>
                <Button onClick={submitForReview} disabled={!text.trim()}>
                  Submit for Analysis
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reviews" className="space-y-4">
          {submissions.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <FileText className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">No Writing Reviews Yet</h3>
                <p className="text-slate-600 mb-4">Submit your first writing piece to see AI feedback and analysis here.</p>
                <Button onClick={() => setCurrentTab("write")}>
                  Start Writing
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <Card key={submission.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Writing Review</CardTitle>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline" className="bg-secondary/10 text-secondary">
                          Score: {submission.score}%
                        </Badge>
                        <Badge variant="outline" className="bg-green-100 text-green-700">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Analyzed
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="bg-slate-50 rounded-lg p-4">
                        <h4 className="font-medium text-slate-900 mb-2">Prompt:</h4>
                        <p className="text-sm text-slate-600">{submission.prompt}</p>
                      </div>

                      <div className="bg-white border rounded-lg p-4">
                        <h4 className="font-medium text-slate-900 mb-2">Your Writing:</h4>
                        <p className="text-sm text-slate-700 whitespace-pre-wrap">{submission.content}</p>
                      </div>

                      {submission.feedback.suggestions.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium text-slate-900">AI Feedback:</h4>
                            {submission.feedback.suggestions.length > 3 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  const currentExpanded = new Set(expandedReviews);
                                  if (currentExpanded.has(submission.id)) {
                                    currentExpanded.delete(submission.id);
                                  } else {
                                    currentExpanded.add(submission.id);
                                  }
                                  setExpandedReviews(currentExpanded);
                                }}
                                className="text-xs"
                              >
                                {expandedReviews.has(submission.id) ? 'Show Less' : `Show More (${submission.feedback.suggestions.length})`}
                              </Button>
                            )}
                          </div>
                          {(expandedReviews.has(submission.id) ? submission.feedback.suggestions : submission.feedback.suggestions.slice(0, 3)).map((suggestion, index) => (
                            <div key={index} className={`border rounded-lg p-3 ${
                              suggestion.type === 'grammar' 
                                ? 'bg-accent/5 border-accent/20' 
                                : 'bg-blue-50 border-blue-200'
                            }`}>
                              <div className="flex items-start space-x-2">
                                {suggestion.type === 'grammar' ? (
                                  <AlertTriangle className="text-accent w-4 h-4 mt-0.5" />
                                ) : (
                                  <Lightbulb className="text-blue-600 w-4 h-4 mt-0.5" />
                                )}
                                <div className="flex-1">
                                  <p className="text-sm text-slate-900 font-medium">
                                    {suggestion.type === 'grammar' ? 'Grammar Issue' : 'Style Suggestion'}
                                  </p>
                                  <p className="text-sm text-slate-600">{suggestion.issue}</p>
                                  <p className="text-sm text-slate-600 mt-1">
                                    <strong>Suggestion:</strong> {suggestion.suggestion}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="text-xs text-slate-500">
                        Analyzed on {new Date(submission.submittedAt).toLocaleDateString()} at {new Date(submission.submittedAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}