import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { authenticatedRequest, authService } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Lightbulb, Star, FileText, CheckCircle } from "lucide-react";

interface GrammarSuggestion {
  type: 'grammar' | 'style' | 'vocabulary' | 'task' | 'wordcount' | 'encouragement';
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
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [timerStarted, setTimerStarted] = useState(false);

  // Storage keys for persistence
  const TEXT_STORAGE_KEY = 'writing-editor-text';
  const TOPIC_STORAGE_KEY = 'writing-editor-topic';

  const promptsByLevel = {
    1: {
      level: "Beginner",
      timeLimit: "20 minutes",
      wordCount: "100-150 words",
      prompts: [
        {
          topic: "My Daily Routine",
          instruction: "Write about your typical day from morning to evening.",
          guidance: "Include what time you wake up, what you eat, your work or studies, and evening activities."
        },
        {
          topic: "My Family",
          instruction: "Describe your family members and what makes them special.",
          guidance: "Write about how many people are in your family, their ages, jobs, and personalities."
        },
        {
          topic: "My Favorite Food",
          instruction: "Write about a dish you love to eat and why you enjoy it.",
          guidance: "Describe how it tastes, when you eat it, and any special memories connected to it."
        },
        {
          topic: "My Hometown",
          instruction: "Describe the place where you grew up.",
          guidance: "Include information about the size, weather, interesting places, and what you like about it."
        },
        {
          topic: "A Special Holiday",
          instruction: "Write about your favorite holiday or celebration.",
          guidance: "Explain when it happens, how people celebrate it, and why it's important to you."
        }
      ]
    },
    2: {
      level: "Elementary",
      timeLimit: "25 minutes", 
      wordCount: "150-200 words",
      prompts: [
        {
          topic: "Learning English",
          instruction: "Explain why you are learning English and how it will help you.",
          guidance: "Discuss your goals, challenges you face, and methods you use to improve."
        },
        {
          topic: "Technology in Daily Life",
          instruction: "Describe how you use technology in your everyday activities.",
          guidance: "Include examples of devices you use, apps you find helpful, and how technology has changed your life."
        },
        {
          topic: "My Future Plans",
          instruction: "Write about your goals for the next five years.",
          guidance: "Include career aspirations, places you want to visit, skills you want to develop."
        },
        {
          topic: "Healthy Living",
          instruction: "Describe what you do to stay healthy and fit.",
          guidance: "Include exercise routines, eating habits, sleep patterns, and stress management."
        },
        {
          topic: "Transportation in Your City",
          instruction: "Compare different ways people travel in your area.",
          guidance: "Discuss public transport, cars, walking, cycling, and which methods you prefer and why."
        }
      ]
    },
    3: {
      level: "Intermediate",
      timeLimit: "30 minutes",
      wordCount: "200-250 words", 
      prompts: [
        {
          topic: "Work-Life Balance",
          instruction: "Some people work long hours while others prefer shorter working days. Discuss both views and give your opinion.",
          guidance: "Present arguments for both sides, use examples, and clearly state your position with reasons."
        },
        {
          topic: "Online vs Traditional Shopping",
          instruction: "Compare the advantages and disadvantages of shopping online versus shopping in physical stores.",
          guidance: "Consider factors like convenience, price, quality, social interaction, and environmental impact."
        },
        {
          topic: "Social Media Impact",
          instruction: "Social media has changed how people communicate. Discuss the positive and negative effects of this change.",
          guidance: "Include examples of how social media helps and harms communication, relationships, and society."
        },
        {
          topic: "Education and Success",
          instruction: "Some believe formal education is the key to success, while others think experience is more important. What is your view?",
          guidance: "Present both perspectives with examples, then give your opinion with supporting reasons."
        },
        {
          topic: "Environmental Responsibility",
          instruction: "Individuals can make a difference in protecting the environment. To what extent do you agree?",
          guidance: "Discuss personal actions people can take, their effectiveness, and whether individual efforts are sufficient."
        }
      ]
    },
    4: {
      level: "Upper-Intermediate",
      timeLimit: "35 minutes",
      wordCount: "250-300 words",
      prompts: [
        {
          topic: "University Education Value",
          instruction: "Some people think having a university degree is the best way to secure a good job. However, others believe skills and experience are more important. Discuss both sides and give your opinion.",
          guidance: "Analyze the benefits of formal education versus practical experience. Include relevant examples from your knowledge or experience. Write at least 250 words."
        },
        {
          topic: "Cultural Preservation vs Modernization", 
          instruction: "Many traditional cultures are being lost as countries modernize. Should governments prioritize preserving traditional culture or embracing modern development?",
          guidance: "Consider the value of cultural heritage versus economic progress. Discuss both viewpoints and provide your reasoned conclusion."
        },
        {
          topic: "Artificial Intelligence in the Workplace",
          instruction: "AI technology is increasingly replacing human workers in various industries. Discuss the advantages and disadvantages of this trend.",
          guidance: "Examine both the benefits and drawbacks of AI automation. Consider economic, social, and ethical implications."
        },
        {
          topic: "Global vs Local Business",
          instruction: "Large international companies are replacing small local businesses. Is this a positive or negative development?",
          guidance: "Evaluate the impact on communities, economy, employment, and consumer choice. Present a balanced argument."
        },
        {
          topic: "Digital Privacy Rights",
          instruction: "In the digital age, personal privacy is becoming increasingly difficult to maintain. What are the causes and what measures can be taken?",
          guidance: "Identify reasons for privacy loss and propose realistic solutions at individual, corporate, and governmental levels."
        }
      ]
    },
    5: {
      level: "Advanced",
      timeLimit: "40 minutes",
      wordCount: "300+ words",
      prompts: [
        {
          topic: "Economic Inequality Solutions",
          instruction: "The gap between rich and poor is widening in many countries. What are the causes of this trend and what measures could address this issue?",
          guidance: "Analyze multiple causes of inequality and evaluate potential solutions. Consider social, political, and economic factors with sophisticated reasoning."
        },
        {
          topic: "Climate Change Responsibility",
          instruction: "Some argue that developed countries should bear the primary responsibility for addressing climate change, while others believe all nations should contribute equally. Critically evaluate both positions.",
          guidance: "Examine historical responsibility, current capabilities, and fair distribution of climate action. Present nuanced arguments with global perspective."
        },
        {
          topic: "Technological Dependence",
          instruction: "Society's increasing dependence on technology is fundamentally changing human behavior and relationships. Assess whether this transformation is predominantly beneficial or detrimental.",
          guidance: "Analyze complex social, psychological, and cultural implications. Use sophisticated vocabulary and varied sentence structures."
        },
        {
          topic: "Democratic Governance Challenges",
          instruction: "Traditional democratic institutions face unprecedented challenges in the 21st century. What are these challenges and how might democratic systems adapt?",
          guidance: "Identify modern threats to democracy and propose institutional reforms. Demonstrate deep understanding of political and social dynamics."
        },
        {
          topic: "Globalization and Cultural Identity",
          instruction: "Globalization has led to both cultural homogenization and cultural resistance movements. Analyze this paradox and its implications for future society.",
          guidance: "Explore the tension between global integration and local identity. Consider economic, cultural, and political dimensions with critical analysis."
        }
      ]
    }
  };

  const user = authService.getUser();

  const getUserLevel = () => {
    if (!user) return 1;
    return Math.min(Math.max(user.level, 1), 5); // Ensure level is between 1-5
  };

  const [currentPrompt, setCurrentPrompt] = useState(() => {
    // Try to restore topic from localStorage first
    const savedTopic = localStorage.getItem(TOPIC_STORAGE_KEY);
    if (savedTopic) {
      try {
        return JSON.parse(savedTopic);
      } catch (error) {
        console.error('Failed to parse saved topic:', error);
      }
    }
    
    // Otherwise get a random prompt
    const userLevel = getUserLevel();
    const levelPrompts = promptsByLevel[userLevel as keyof typeof promptsByLevel].prompts;
    return levelPrompts[Math.floor(Math.random() * levelPrompts.length)];
  });

  const getNewPrompt = async () => {
    // Don't allow changing prompt if timer is running
    if (isTimerActive) {
      toast({
        title: "Timer Running",
        description: "You cannot change the topic while the timer is active. Please complete your current writing task.",
        variant: "destructive",
      });
      return;
    }
    
    const userLevel = getUserLevel();
    const levelPrompts = promptsByLevel[userLevel as keyof typeof promptsByLevel].prompts;
    let newPrompt;
    do {
      newPrompt = levelPrompts[Math.floor(Math.random() * levelPrompts.length)];
    } while (newPrompt === currentPrompt && levelPrompts.length > 1);
    setCurrentPrompt(newPrompt);
    localStorage.setItem(TOPIC_STORAGE_KEY, JSON.stringify(newPrompt));
  };

  const startTimerAutomatically = async () => {
    if (!timerStarted) {
      const userLevel = getUserLevel();
      const timeInMinutes = {
        1: 20, // Beginner - 20 minutes
        2: 25, // Elementary - 25 minutes  
        3: 30, // Intermediate - 30 minutes
        4: 35, // Upper-Intermediate - 35 minutes
        5: 40  // Advanced - 40 minutes
      }[userLevel] || 20;
      
      setTimeRemaining(timeInMinutes * 60); // Convert to seconds
      setIsTimerActive(true);
      setTimerStarted(true);
      
      // Start timer on backend
      await startTimerOnBackend(timeInMinutes, currentPrompt);
    }
  };

  // Timer countdown effect - sync with server every second
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (isTimerActive && timeRemaining !== null && timeRemaining > 0) {
      interval = setInterval(async () => {
        try {
          // Get fresh timer status from server every second to prevent drift
          const response = await authenticatedRequest('GET', '/api/writing/timer/status');
          const timerStatus = await response.json();
          
          if (!timerStatus.hasActiveTimer || timerStatus.timeRemaining <= 0) {
            setIsTimerActive(false);
            setTimeRemaining(0);
            toast({
              title: "Time's Up!",
              description: "Your writing time has ended. You can still continue writing or submit for analysis.",
            });
          } else {
            setTimeRemaining(timerStatus.timeRemaining);
          }
        } catch (error) {
          console.error('Failed to sync timer:', error);
          // Fallback to local countdown if server sync fails
          setTimeRemaining(prev => {
            if (prev === null || prev <= 1) {
              setIsTimerActive(false);
              toast({
                title: "Time's Up!",
                description: "Your writing time has ended. You can still continue writing or submit for analysis.",
              });
              return 0;
            }
            return prev - 1;
          });
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerActive, timeRemaining, toast]);

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Load text and timer status from backend on component mount
  useEffect(() => {
    const savedText = localStorage.getItem(TEXT_STORAGE_KEY);
    if (savedText && !text) {
      setText(savedText);
    }
    
    // Check for active timer from backend
    checkTimerStatus();
  }, []);

  const checkTimerStatus = async () => {
    try {
      const response = await authenticatedRequest('GET', '/api/writing/timer/status');
      const timerStatus = await response.json();
      
      if (timerStatus.hasActiveTimer && timerStatus.timeRemaining > 0) {
        setTimeRemaining(timerStatus.timeRemaining);
        setIsTimerActive(true);
        setTimerStarted(true);
        
        // Restore topic if it matches the active timer
        if (timerStatus.topic) {
          try {
            const savedTopic = JSON.parse(timerStatus.topic);
            setCurrentPrompt(savedTopic);
          } catch (error) {
            console.error('Failed to parse timer topic:', error);
          }
        }
      } else if (timerStatus.hasActiveTimer && timerStatus.timeRemaining <= 0) {
        // Timer expired
        setTimeRemaining(0);
        setIsTimerActive(false);
        setTimerStarted(true);
        await stopTimerOnBackend();
      }
    } catch (error) {
      console.error('Failed to check timer status:', error);
    }
  };

  const startTimerOnBackend = async (timeInMinutes: number, topicData: any) => {
    try {
      await authenticatedRequest('POST', '/api/writing/timer/start', {
        timeLimit: timeInMinutes,
        topic: JSON.stringify(topicData)
      });
    } catch (error) {
      console.error('Failed to start timer on backend:', error);
    }
  };

  const stopTimerOnBackend = async () => {
    try {
      await authenticatedRequest('POST', '/api/writing/timer/stop');
    } catch (error) {
      console.error('Failed to stop timer on backend:', error);
    }
  };

  // Save text to localStorage whenever it changes and start timer on first typing
  useEffect(() => {
    if (text.trim()) {
      localStorage.setItem(TEXT_STORAGE_KEY, text);
      // Start timer automatically when user begins typing
      startTimerAutomatically();
    }
  }, [text]);

  // Save topic to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(TOPIC_STORAGE_KEY, JSON.stringify(currentPrompt));
  }, [currentPrompt]);

  const handleTabChange = (newTab: string) => {
    setCurrentTab(newTab);
  };

  // Removed automatic analysis while typing - only analyze on submit

  const analyzeText = async () => {
    if (!text.trim()) return;

    setIsAnalyzing(true);
    try {
      const response = await authenticatedRequest('POST', '/api/writing/analyze', {
        content: text,
        prompt: currentPrompt.topic,
        userLevel: getUserLevel()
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

    setIsAnalyzing(true);

    try {
      const response = await authenticatedRequest('POST', '/api/writing/submit', {
        content: text,
        prompt: currentPrompt.topic,
        userLevel: getUserLevel()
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
      localStorage.removeItem(TEXT_STORAGE_KEY);
      // Only reset timer after successful submission
      setTimeRemaining(null);
      setIsTimerActive(false);
      setTimerStarted(false);
      await stopTimerOnBackend(); // Clear timer from backend
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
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
      <Tabs value={currentTab} onValueChange={handleTabChange}>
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
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-3">
                      <h4 className="font-medium text-slate-900">Writing Task</h4>
                      <Badge variant="outline" className="text-xs">
                        {promptsByLevel[getUserLevel() as keyof typeof promptsByLevel].level} Level
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={getNewPrompt}
                      className="text-xs text-indigo-600 hover:text-indigo-800"
                      disabled={isTimerActive}
                    >
                      New Topic
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-slate-600">
                        <span>⏱️ {promptsByLevel[getUserLevel() as keyof typeof promptsByLevel].timeLimit}</span>
                        <span>📝 {promptsByLevel[getUserLevel() as keyof typeof promptsByLevel].wordCount}</span>
                      </div>
                      
                      {/* Timer Display Only */}
                      <div className="flex items-center space-x-2">
                        {timeRemaining !== null ? (
                          <div className="flex items-center space-x-2">
                            <span className={`text-sm font-mono px-2 py-1 rounded ${
                              timeRemaining <= 300 ? 'bg-red-100 text-red-700' : 
                              timeRemaining <= 600 ? 'bg-yellow-100 text-yellow-700' : 
                              'bg-green-100 text-green-700'
                            }`}>
                              {formatTime(timeRemaining)}
                            </span>
                            <span className="text-xs text-slate-500">• Strict Mode</span>
                          </div>
                        ) : (
                          <span className="text-sm text-slate-500 px-2 py-1">
                            Timer will start when you begin typing (Strict Mode)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="border-l-4 border-indigo-500 pl-4">
                      <h5 className="font-semibold text-slate-900 mb-1">{currentPrompt.topic}</h5>
                      <p className="text-slate-700 mb-2">{currentPrompt.instruction}</p>
                      <p className="text-sm text-slate-600 italic">{currentPrompt.guidance}</p>
                    </div>

                    {getUserLevel() >= 3 && (
                      <div className="text-sm text-slate-600 mt-2">
                        <strong>Task Requirements:</strong> Give reasons for your answer and include any relevant examples from your knowledge or experience.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Timer Warning */}
              {isTimerActive && (
                <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <span className="text-orange-600 text-sm">⚠️</span>
                    <span className="text-sm text-orange-700 font-medium">
                      Strict Timer Mode: Timer cannot be stopped once started. Complete your writing or submit for analysis.
                    </span>
                  </div>
                </div>
              )}

              {/* Writing Interface */}
              <div className="space-y-2">
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full h-40 resize-none"
                  placeholder="Start writing your response here..."
                />

                {/* Word count indicator below textarea */}
                <div className="flex justify-between items-center text-sm text-slate-600">
                  <span>
                    {text.trim().length > 0 && (
                      <>Words: {text.trim().split(/\s+/).filter(word => word.length > 0).length}</>
                    )}
                  </span>
                  <span className="text-slate-500">
                    Target: {promptsByLevel[getUserLevel() as keyof typeof promptsByLevel].wordCount}
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <div className="mt-4 flex justify-end">
                <Button
                  onClick={submitForReview}
                  disabled={!text.trim() || isAnalyzing}
                  className="bg-indigo-600 hover:bg-indigo-700 min-w-[160px]"
                >
                  {isAnalyzing ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Analyzing...</span>
                    </div>
                  ) : (
                    'Submit for Analysis'
                  )}
                </Button>
              </div>

              {/* Grammar Feedback Panel - Only shown after submission */}
              {feedback && feedback.suggestions && feedback.suggestions.length > 0 && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-slate-900">Your Writing Coach Says:</h4>
                    {feedback.suggestions.length > 3 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowAllSuggestions(!showAllSuggestions)}
                        className="text-xs"
                      >
                        {showAllSuggestions ? 'Show Less' : `Show More Tips (${feedback.suggestions.length})`}
                      </Button>
                    )}
                  </div>
                  {(showAllSuggestions ? feedback.suggestions : feedback.suggestions.slice(0, 3)).map((suggestion, index) => (
                    <div key={index} className={`border rounded-lg p-3 ${
                      suggestion.type === 'encouragement' 
                        ? 'bg-green-50 border-green-200' 
                        : suggestion.type === 'grammar' 
                        ? 'bg-yellow-50 border-yellow-200' 
                        : suggestion.type === 'wordcount'
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-purple-50 border-purple-200'
                    }`}>
                      <div className="flex items-start space-x-2">
                        {suggestion.type === 'encouragement' ? (
                          <Star className="text-green-600 w-4 h-4 mt-0.5" />
                        ) : suggestion.type === 'grammar' ? (
                          <AlertTriangle className="text-yellow-600 w-4 h-4 mt-0.5" />
                        ) : (
                          <Lightbulb className="text-blue-600 w-4 h-4 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className="text-sm text-slate-900 font-medium">
                            {suggestion.type === 'encouragement' ? '🎉 Excellent!' : 
                             suggestion.type === 'grammar' ? '📝 Grammar Tip' : 
                             suggestion.type === 'wordcount' ? '📊 Word Count' :
                             suggestion.type === 'task' ? '🎯 Task Focus' :
                             suggestion.type === 'vocabulary' ? '💡 Vocabulary' :
                             '✨ Style Tip'}
                          </p>
                          <p className="text-sm text-slate-600">{suggestion.issue}</p>
                          <p className="text-sm text-slate-600 mt-1">
                            <strong>{suggestion.type === 'encouragement' ? 'Keep it up:' : 'Next step:'}</strong> {suggestion.suggestion}
                          </p>
                          {suggestion.type !== 'encouragement' && (
                            <Button
                              variant="link"
                              size="sm"
                              className="h-auto p-0 text-primary hover:underline mt-1"
                              onClick={() => applySuggestion(suggestion)}
                            >
                              Try this improvement
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Clear Button */}
              <div className="flex justify-end mt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (isTimerActive) {
                      toast({
                        title: "Timer Running",
                        description: "You cannot clear text while the timer is active. Please complete your writing task or submit for analysis.",
                        variant: "destructive",
                      });
                      return;
                    }
                    setText("");
                    setFeedback(null);
                    localStorage.removeItem(TEXT_STORAGE_KEY);
                  }}
                  className="text-sm"
                  disabled={isAnalyzing || isTimerActive}
                >
                  Clear Text
                </Button>
              </div>

              {/* Grammar Score Display - Only shown after submission */}
              {feedback && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-green-700">
                      <strong>Analysis Complete!</strong>
                    </span>
                    <span className="text-sm text-green-700">
                      Grammar Score: <span className="font-bold">{feedback.score}%</span>
                    </span>
                  </div>
                </div>
              )}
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