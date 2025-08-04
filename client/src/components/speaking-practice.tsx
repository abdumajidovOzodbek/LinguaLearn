import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Mic, MicOff, Play, Pause } from "lucide-react";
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
  const [audioLevel, setAudioLevel] = useState(0);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();

  const practiceTexts = [
    "The weather today is absolutely beautiful, perfect for a picnic in the park.",
    "Learning a new language opens doors to different cultures and opportunities.",
    "Technology has revolutionized the way we communicate with people around the world.",
    "Reading books regularly improves vocabulary and critical thinking skills significantly.",
    "Traveling to new places broadens your perspective and creates lasting memories.",
    "Regular exercise and healthy eating habits contribute to overall well-being.",
    "Music has the power to bring people together regardless of their background.",
    "Education is the foundation for personal growth and professional success.",
    "Protecting our environment is crucial for future generations to thrive.",
    "Building strong relationships requires trust, communication, and mutual respect.",
    "The internet has made information more accessible than ever before in history.",
    "Cooking traditional recipes connects us to our cultural heritage and family traditions.",
    "Setting clear goals and working consistently towards them leads to achievement.",
    "Art and creativity play important roles in expressing emotions and ideas.",
    "Understanding different perspectives helps us become more empathetic and tolerant.",
    "Time management skills are essential for balancing work and personal life effectively.",
    "Volunteering in your community creates positive change and personal satisfaction.",
    "Learning from mistakes is an important part of personal development and growth.",
    "Good communication skills are valuable in both professional and personal relationships.",
    "Staying curious and asking questions leads to continuous learning and discovery."
  ];
  
  const [currentPracticeText, setCurrentPracticeText] = useState(practiceTexts[Math.floor(Math.random() * practiceTexts.length)]);
  
  const getNewPracticeText = () => {
    let newText;
    do {
      newText = practiceTexts[Math.floor(Math.random() * practiceTexts.length)];
    } while (newText === currentPracticeText && practiceTexts.length > 1);
    setCurrentPracticeText(newText);
  };

  const setupAudioVisualization = (stream: MediaStream) => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      
      analyser.fftSize = 256;
      microphone.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      
      const updateAudioLevel = () => {
        if (analyser && isRecording) {
          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(dataArray);
          
          const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
          setAudioLevel(Math.min(100, (average / 128) * 100));
          
          requestAnimationFrame(updateAudioLevel);
        }
      };
      
      updateAudioLevel();
    } catch (error) {
      console.error('Audio visualization setup error:', error);
    }
  };

  const startRecording = async () => {
    try {
      console.log('Requesting microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: false, // Allow user to hear their voice
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: 44100
        } 
      });
      
      streamRef.current = stream;
      setHasPermission(true);
      setupAudioVisualization(stream);
      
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
        
        // Create audio URL for playback
        const audioUrl = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(audioUrl);
        
        // Clean up audio context
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }
        
        await analyzeAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
        setAudioLevel(0);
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
      
      toast({
        title: "Recording Started",
        description: "Speak clearly into your microphone. The audio level indicator shows your voice is being captured.",
      });
    } catch (error) {
      console.error('Recording setup error:', error);
      setHasPermission(false);
      toast({
        title: "Microphone Access Denied",
        description: "Please allow microphone access and try again. Check your browser settings.",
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
      formData.append('audio', audioBlob, 'recording.webm');
      formData.append('text', currentPracticeText); // Send the practice text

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

  const playRecordedAudio = () => {
    if (recordedAudioUrl && audioElementRef.current) {
      if (isPlaying) {
        audioElementRef.current.pause();
        setIsPlaying(false);
      } else {
        audioElementRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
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
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-medium text-slate-900">Practice Sentence:</h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={getNewPracticeText}
                className="text-xs text-indigo-600 hover:text-indigo-800"
              >
                New Text
              </Button>
            </div>
            <p className="text-lg text-slate-700 font-medium">"{currentPracticeText}"</p>
          </div>
          
          {/* Voice Recording Interface */}
          <div className="text-center py-8">
            {/* Microphone Permission Status */}
            {hasPermission === false && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">Microphone access denied. Please enable microphone permissions in your browser settings.</p>
              </div>
            )}
            
            {/* Audio Level Indicator */}
            {isRecording && (
              <div className="mb-4">
                <p className="text-sm text-slate-600 mb-2">Speaking detected:</p>
                <div className="w-48 h-2 bg-slate-200 rounded-full mx-auto">
                  <div 
                    className="h-full bg-green-500 rounded-full transition-all duration-100"
                    style={{ width: `${audioLevel}%` }}
                  ></div>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {audioLevel > 30 ? 'Good volume level' : audioLevel > 10 ? 'Speak a bit louder' : 'No audio detected'}
                </p>
              </div>
            )}
            
            <Button
              onClick={toggleRecording}
              disabled={isAnalyzing}
              className={`w-24 h-24 rounded-full transition-all ${
                isRecording 
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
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
              {isRecording ? 'Recording your voice... Click to stop' : 'Click to start recording your voice'}
            </p>
            
            {!isRecording && !isAnalyzing && (
              <p className="text-sm text-slate-500">Make sure your microphone is working and speak clearly</p>
            )}
            
            {isAnalyzing && (
              <div className="mt-4">
                <div className="inline-flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                  <p className="text-sm text-slate-500">Analyzing your pronunciation with AI...</p>
                </div>
              </div>
            )}
          </div>
          
          {/* Audio Playback Section */}
          {recordedAudioUrl && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-slate-900 mb-1">Your Recording</h4>
                  <p className="text-sm text-slate-600">Click to hear your voice back</p>
                </div>
                <Button
                  onClick={playRecordedAudio}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </Button>
              </div>
              <audio 
                ref={audioElementRef}
                src={recordedAudioUrl}
                onEnded={handleAudioEnded}
                className="hidden"
              />
            </div>
          )}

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
                    <p className="text-sm text-slate-700"><strong>What AI heard:</strong> "{feedback.transcript}"</p>
                  </div>
                )}
                <div className="bg-white rounded-lg p-3">
                  <p className="text-sm text-slate-700"><strong>AI Feedback:</strong> {feedback.feedback}</p>
                </div>
                {feedback.suggestions.length > 0 && (
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-sm text-slate-700"><strong>Improvement Tips:</strong></p>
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
