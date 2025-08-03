
import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Mic, MicOff, Volume2, CheckCircle, XCircle, Star, Trophy, RefreshCw } from "lucide-react";

interface VocabularyWord {
  id: string;
  word: string;
  pronunciation: string;
  meaning: string;
  category: string;
  imageUrl: string;
  audioUrl?: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

interface TaskResult {
  correct: boolean;
  word: string;
  type: 'pronunciation' | 'image-selection';
}

const sampleWords: VocabularyWord[] = [
  {
    id: '1',
    word: 'Apple',
    pronunciation: '/ˈæpəl/',
    meaning: 'A round fruit with red or green skin',
    category: 'Food',
    imageUrl: '🍎',
    difficulty: 'easy'
  },
  {
    id: '2',
    word: 'Family',
    pronunciation: '/ˈfæməli/',
    meaning: 'A group of people related by blood or marriage',
    category: 'People',
    imageUrl: '👨‍👩‍👧‍👦',
    difficulty: 'easy'
  },
  {
    id: '3',
    word: 'Beautiful',
    pronunciation: '/ˈbjuːtɪfəl/',
    meaning: 'Pleasing to look at; attractive',
    category: 'Adjectives',
    imageUrl: '🌺',
    difficulty: 'medium'
  },
  {
    id: '4',
    word: 'Elephant',
    pronunciation: '/ˈeləfənt/',
    meaning: 'A large gray animal with a trunk',
    category: 'Animals',
    imageUrl: '🐘',
    difficulty: 'medium'
  },
  {
    id: '5',
    word: 'Rainbow',
    pronunciation: '/ˈreɪnboʊ/',
    meaning: 'A colorful arc in the sky after rain',
    category: 'Nature',
    imageUrl: '🌈',
    difficulty: 'hard'
  }
];

export function VocabularyPractice() {
  const [currentRound, setCurrentRound] = useState(1);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [taskType, setTaskType] = useState<'pronunciation' | 'image-selection'>('pronunciation');
  const [isRecording, setIsRecording] = useState(false);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<TaskResult[]>([]);
  const [showFeedback, setShowFeedback] = useState(false);
  const [lastResult, setLastResult] = useState<TaskResult | null>(null);
  const [isGameComplete, setIsGameComplete] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [imageOptions, setImageOptions] = useState<string[]>([]);
  const { toast } = useToast();

  const currentWord = sampleWords[currentWordIndex];
  const totalWords = sampleWords.length;
  const progress = ((currentWordIndex + (showFeedback ? 1 : 0)) / totalWords) * 100;

  useEffect(() => {
    if (taskType === 'image-selection') {
      generateImageOptions();
    }
  }, [currentWordIndex, taskType]);

  const generateImageOptions = () => {
    const correctAnswer = currentWord.imageUrl;
    const otherOptions = sampleWords
      .filter(w => w.id !== currentWord.id)
      .map(w => w.imageUrl)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    
    const allOptions = [correctAnswer, ...otherOptions].sort(() => Math.random() - 0.5);
    setImageOptions(allOptions);
  };

  const playWordAudio = () => {
    const utterance = new SpeechSynthesisUtterance(currentWord.word);
    utterance.rate = 0.8;
    utterance.pitch = 1;
    speechSynthesis.speak(utterance);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setIsRecording(true);
      
      // Simulate recording for 3 seconds
      setTimeout(() => {
        setIsRecording(false);
        stream.getTracks().forEach(track => track.stop());
        simulatePronunciationResult();
      }, 3000);
      
    } catch (error) {
      toast({
        title: "Microphone Error",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const simulatePronunciationResult = () => {
    // Simulate AI pronunciation analysis
    const accuracy = Math.random();
    const isCorrect = accuracy > 0.6;
    
    const result: TaskResult = {
      correct: isCorrect,
      word: currentWord.word,
      type: 'pronunciation'
    };
    
    setLastResult(result);
    setResults([...results, result]);
    if (isCorrect) setScore(score + 1);
    setShowFeedback(true);
  };

  const handleImageSelection = (selectedImage: string) => {
    const isCorrect = selectedImage === currentWord.imageUrl;
    setSelectedAnswer(selectedImage);
    
    const result: TaskResult = {
      correct: isCorrect,
      word: currentWord.word,
      type: 'image-selection'
    };
    
    setLastResult(result);
    setResults([...results, result]);
    if (isCorrect) setScore(score + 1);
    setShowFeedback(true);
  };

  const nextTask = () => {
    setShowFeedback(false);
    setSelectedAnswer('');
    
    if (currentWordIndex + 1 >= totalWords) {
      setIsGameComplete(true);
    } else {
      setCurrentWordIndex(currentWordIndex + 1);
      // Alternate between task types
      setTaskType(taskType === 'pronunciation' ? 'image-selection' : 'pronunciation');
    }
  };

  const resetGame = () => {
    setCurrentRound(currentRound + 1);
    setCurrentWordIndex(0);
    setScore(0);
    setResults([]);
    setShowFeedback(false);
    setLastResult(null);
    setIsGameComplete(false);
    setTaskType('pronunciation');
    setSelectedAnswer('');
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'hard': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isGameComplete) {
    const percentage = Math.round((score / totalWords) * 100);
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="text-center bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
          <CardHeader>
            <div className="flex justify-center mb-4">
              <Trophy className="w-16 h-16 text-yellow-500" />
            </div>
            <CardTitle className="text-2xl text-purple-800">Round {currentRound} Complete!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-bold text-purple-600">
              {score}/{totalWords}
            </div>
            <div className="text-lg text-purple-700">
              {percentage}% Accuracy
            </div>
            
            <div className="flex justify-center space-x-2 mt-4">
              {[...Array(5)].map((_, i) => (
                <Star 
                  key={i} 
                  className={`w-8 h-8 ${
                    i < Math.ceil(percentage / 20) 
                      ? 'text-yellow-400 fill-yellow-400' 
                      : 'text-gray-300'
                  }`} 
                />
              ))}
            </div>
            
            <div className="bg-white rounded-lg p-4 mt-6">
              <h4 className="font-semibold mb-2">Performance Summary</h4>
              <div className="text-sm space-y-1">
                <div>Pronunciation Tasks: {results.filter(r => r.type === 'pronunciation').length}</div>
                <div>Image Selection Tasks: {results.filter(r => r.type === 'image-selection').length}</div>
                <div>Correct Answers: {results.filter(r => r.correct).length}</div>
              </div>
            </div>
            
            <Button onClick={resetGame} className="bg-purple-600 hover:bg-purple-700 text-white">
              <RefreshCw className="w-4 h-4 mr-2" />
              Start Round {currentRound + 1}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header with Progress */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl text-blue-800">Vocabulary Practice</CardTitle>
              <p className="text-blue-600">Round {currentRound} • Word {currentWordIndex + 1} of {totalWords}</p>
            </div>
            <Badge className={getDifficultyColor(currentWord.difficulty)}>
              {currentWord.difficulty}
            </Badge>
          </div>
          <Progress value={progress} className="mt-4" />
        </CardHeader>
      </Card>

      {/* Animated Characters */}
      <div className="flex justify-center space-x-8 mb-6">
        <div className="text-center">
          <div className="text-6xl mb-2 animate-bounce">👩</div>
          <p className="text-sm text-gray-600">Teacher</p>
        </div>
        <div className="text-center">
          <div className="text-6xl mb-2 animate-pulse">🧒</div>
          <p className="text-sm text-gray-600">Student</p>
        </div>
      </div>

      {/* Main Task Card */}
      <Card className="bg-gradient-to-br from-orange-50 to-yellow-50 border-orange-200">
        <CardContent className="p-8">
          {!showFeedback ? (
            <div className="text-center space-y-6">
              {/* Word Display */}
              <div className="space-y-4">
                <div className="text-6xl">{currentWord.imageUrl}</div>
                <h2 className="text-4xl font-bold text-orange-800">{currentWord.word}</h2>
                <div className="text-lg text-orange-600">{currentWord.pronunciation}</div>
                <p className="text-orange-700">{currentWord.meaning}</p>
                <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                  {currentWord.category}
                </Badge>
              </div>

              <Button 
                onClick={playWordAudio}
                variant="outline"
                className="border-orange-300 text-orange-700 hover:bg-orange-100"
              >
                <Volume2 className="w-4 h-4 mr-2" />
                Listen
              </Button>

              {taskType === 'pronunciation' ? (
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-orange-800">
                    🎤 Pronounce this word
                  </h3>
                  <Button
                    onClick={startRecording}
                    disabled={isRecording}
                    className={`text-white text-lg px-8 py-4 ${
                      isRecording 
                        ? 'bg-red-500 hover:bg-red-600' 
                        : 'bg-green-500 hover:bg-green-600'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="w-6 h-6 mr-2" />
                        Recording... {/* Add countdown here */}
                      </>
                    ) : (
                      <>
                        <Mic className="w-6 h-6 mr-2" />
                        Start Recording
                      </>
                    )}
                  </Button>
                  {isRecording && (
                    <div className="text-sm text-red-600 animate-pulse">
                      🔴 Say "{currentWord.word}" clearly into your microphone
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-orange-800">
                    🖼️ Select the image for "{currentWord.word}"
                  </h3>
                  <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                    {imageOptions.map((option, index) => (
                      <Button
                        key={index}
                        onClick={() => handleImageSelection(option)}
                        variant="outline"
                        className="h-20 text-4xl border-2 border-orange-300 hover:border-orange-500 hover:bg-orange-100"
                      >
                        {option}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center space-y-6">
              {/* Feedback Display */}
              <div className={`text-6xl ${lastResult?.correct ? 'animate-bounce' : 'animate-pulse'}`}>
                {lastResult?.correct ? (
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                ) : (
                  <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                )}
              </div>
              
              <div className={`text-2xl font-bold ${
                lastResult?.correct ? 'text-green-600' : 'text-red-600'
              }`}>
                {lastResult?.correct ? '🎉 Excellent!' : '❌ Try Again!'}
              </div>
              
              <div className="bg-white rounded-lg p-4 space-y-2">
                <div className="text-lg">
                  <span className="font-semibold">Word:</span> {currentWord.word}
                </div>
                <div className="text-sm text-gray-600">
                  <span className="font-semibold">Meaning:</span> {currentWord.meaning}
                </div>
                {taskType === 'image-selection' && !lastResult?.correct && (
                  <div className="text-sm">
                    <span className="font-semibold">Correct answer:</span> {currentWord.imageUrl}
                  </div>
                )}
              </div>
              
              <Button 
                onClick={nextTask}
                className="bg-blue-600 hover:bg-blue-700 text-white text-lg px-8 py-3"
              >
                {currentWordIndex + 1 >= totalWords ? 'Finish Round' : 'Next Word'} →
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Score Display */}
      <div className="flex justify-center">
        <Badge variant="secondary" className="text-lg px-4 py-2 bg-blue-100 text-blue-800">
          Score: {score}/{Math.min(currentWordIndex + (showFeedback ? 1 : 0), totalWords)}
        </Badge>
      </div>
    </div>
  );
}
