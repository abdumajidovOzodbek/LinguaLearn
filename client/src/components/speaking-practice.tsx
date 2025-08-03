import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Mic, MicOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { authenticatedRequest } from "@/lib/auth";

interface PronunciationFeedback {
  pronunciationScore: number;
  fluencyScore: number;
  feedback: string;
  transcript: string;
  suggestions: string[];
}

export function SpeakingPractice() {
  const [isRecording, setIsRecording] = useState(false);
  const [feedback, setFeedback] = useState<PronunciationFeedback | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();

  const practiceText = "The weather today is absolutely beautiful, perfect for a picnic in the park.";

  const startRecording = async () => {
    try {
      console.log('Requesting microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });
      
      console.log('Creating MediaRecorder...');
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        console.log('Audio data available:', event.data.size, 'bytes');
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        console.log('Recording stopped, processing audio...');
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        console.log('Created audio blob:', audioBlob.size, 'bytes');
        await analyzeAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        toast({
          title: "Recording Error",
          description: "Recording failed. Please try again.",
          variant: "destructive",
        });
      };

      mediaRecorder.start(1000); // Collect data every second
      setIsRecording(true);
      console.log('Recording started');
    } catch (error) {
      console.error('Recording setup error:', error);
      toast({
        title: "Recording Error",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const analyzeAudio = async (audioBlob: Blob) => {
    setIsAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.wav');
      formData.append('text', practiceText);

      console.log('Sending audio for analysis...', audioBlob.size, 'bytes');
      const response = await authenticatedRequest('POST', '/api/speaking/analyze', formData);
      const result = await response.json();
      console.log('Analysis result:', result);
      
      setFeedback(result.feedback);
      
      toast({
        title: "Analysis Complete",
        description: `Pronunciation: ${result.feedback.pronunciationScore}% | Fluency: ${result.feedback.fluencyScore}%`,
      });
    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        title: "Analysis Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-slate-900">Speaking Practice Session</h3>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-slate-500">Lesson 3 of 15</span>
            <Progress value={20} className="w-32" />
          </div>
        </div>
        
        <div className="mb-6">
          <div className="bg-slate-50 rounded-lg p-4 mb-4">
            <h4 className="font-medium text-slate-900 mb-2">Practice Sentence:</h4>
            <p className="text-lg text-slate-700 font-medium">"{practiceText}"</p>
          </div>
          
          {/* Voice Recording Interface */}
          <div className="text-center py-8">
            <Button
              onClick={toggleRecording}
              disabled={isAnalyzing}
              className={`w-24 h-24 rounded-full ${
                isRecording 
                  ? 'bg-red-500 hover:bg-red-600' 
                  : 'bg-red-100 hover:bg-red-200 text-red-600'
              }`}
              variant={isRecording ? "default" : "ghost"}
            >
              {isRecording ? (
                <MicOff className="w-8 h-8" />
              ) : (
                <Mic className="w-8 h-8" />
              )}
            </Button>
            <p className="text-slate-600 mb-2 mt-4">
              {isRecording ? 'Recording... Click to stop' : 'Click to start recording'}
            </p>
            {isAnalyzing && (
              <p className="text-sm text-slate-500">Analyzing your pronunciation...</p>
            )}
          </div>
          
          {/* AI Feedback Section */}
          {feedback && (
            <div className="bg-secondary/5 border border-secondary/20 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-3">
                <span className="w-2 h-2 bg-secondary rounded-full"></span>
                <span className="font-medium text-slate-900">AI Feedback</span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Pronunciation Accuracy</span>
                  <div className="flex items-center space-x-2">
                    <Progress value={feedback.pronunciationScore} className="w-20" />
                    <span className="text-sm font-medium text-secondary">{feedback.pronunciationScore}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Fluency</span>
                  <div className="flex items-center space-x-2">
                    <Progress value={feedback.fluencyScore} className="w-20" />
                    <span className="text-sm font-medium text-accent">{feedback.fluencyScore}%</span>
                  </div>
                </div>
                {feedback.transcript && (
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-sm text-slate-700"><strong>Transcript:</strong> "{feedback.transcript}"</p>
                  </div>
                )}
                <div className="bg-white rounded-lg p-3">
                  <p className="text-sm text-slate-700"><strong>Feedback:</strong> {feedback.feedback}</p>
                </div>
                {feedback.suggestions.length > 0 && (
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-sm text-slate-700"><strong>Suggestions:</strong></p>
                    <ul className="text-sm text-slate-600 mt-1 space-y-1">
                      {feedback.suggestions.map((suggestion, index) => (
                        <li key={index}>• {suggestion}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        
        <div className="flex justify-between">
          <Button variant="ghost">
            Skip Lesson
          </Button>
          <Button>
            Continue
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
