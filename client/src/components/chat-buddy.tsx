
import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { authenticatedRequest } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { MessageCircle, Send, Bot, User, Mic, MicOff, Phone, PhoneOff } from "lucide-react";

// TypeScript declarations for Speech Recognition API
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly length: number;
  readonly isFinal: boolean;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechGrammarList {
  readonly length: number;
  item(index: number): any;
  [index: number]: any;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  grammars: SpeechGrammarList;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  serviceURI: string;
  start(): void;
  stop(): void;
  abort(): void;
  onaudiostart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onaudioend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onerror: ((this: SpeechRecognition, ev: Event) => any) | null;
  onnomatch: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onsoundstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onsoundend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onspeechstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onspeechend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null;
}

declare var SpeechRecognition: {
  prototype: SpeechRecognition;
  new(): SpeechRecognition;
};

interface Message {
  sender: 'user' | 'ai';
  content: string;
  timestamp: Date;
  isTyping?: boolean;
}

export function ChatBuddy() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [isInVoiceCall, setIsInVoiceCall] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceCallActive, setVoiceCallActive] = useState(false);
  const [manualListening, setManualListening] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Save chat session to database
  const saveChatSession = async () => {
    if (messages.length <= 1) return; // Don't save if only welcome message

    setIsSaving(true);
    try {
      const response = await authenticatedRequest('POST', '/api/chat/save-session', {
        messages: messages.map(msg => ({
          sender: msg.sender,
          content: msg.content,
          timestamp: msg.timestamp.toISOString()
        })),
        context: isInVoiceCall ? "Voice conversation" : "Text conversation"
      });

      if (response.ok) {
        const result = await response.json();
        setSessionId(result.sessionId);
        console.log('Chat session saved successfully');
      }
    } catch (error) {
      console.error('Failed to save chat session:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // Load previous chat session
  const loadChatSession = async () => {
    try {
      const response = await authenticatedRequest('GET', '/api/chat/sessions');
      if (response.ok) {
        const sessions = await response.json();
        if (sessions.length > 0) {
          const latestSession = sessions[0];
          setSessionId(latestSession.id);
          
          // Convert stored messages back to Message format
          const loadedMessages = latestSession.messages.map((msg: any) => ({
            sender: msg.sender,
            content: msg.content,
            timestamp: new Date(msg.timestamp)
          }));
          
          setMessages(loadedMessages);
          return;
        }
      }
    } catch (error) {
      console.error('Failed to load chat session:', error);
    }
    
    // If no previous session, start with welcome message
    setMessages([{
      sender: 'ai',
      content: "Hello! I'm your AI English tutor. I'm here to help you practice conversational English. You can type or speak to me! What would you like to talk about today?",
      timestamp: new Date()
    }]);
  };

  useEffect(() => {
    // Load previous chat session or initialize with welcome message
    loadChatSession();

    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      console.log('Speech Recognition API detected, initializing...');
      const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognitionClass() as SpeechRecognition;
      
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        console.log('Speech recognition started');
        setIsListening(true);
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        // Get the most recent result
        const lastResultIndex = event.results.length - 1;
        const lastResult = event.results[lastResultIndex];
        const transcript = lastResult[0].transcript;

        console.log('Speech recognition result:', transcript, 'Final:', lastResult.isFinal);

        if (lastResult.isFinal && transcript.trim()) {
          if (isInVoiceCall) {
            // In voice call mode, auto-send the message
            console.log('Processing voice message in call mode:', transcript);
            handleVoiceMessage(transcript);
          } else {
            setCurrentMessage(transcript);
          }
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        console.error('Speech recognition error:', event.error);
        
        // More specific error handling
        let errorMessage = "Could not capture your voice. Please try again.";
        if (event.error === 'not-allowed') {
          errorMessage = "Microphone access denied. Please allow microphone access and try again.";
        } else if (event.error === 'no-speech') {
          errorMessage = "No speech detected. Please speak clearly and try again.";
        } else if (event.error === 'network') {
          errorMessage = "Network error. Please check your connection and try again.";
        }
        
        toast({
          title: "Speech Recognition Error",
          description: errorMessage,
          variant: "destructive",
        });
      };

      recognition.onend = () => {
        console.log('Speech recognition ended');
        setIsListening(false);
        setManualListening(false);
      };

      setRecognition(recognition);
      console.log('Speech recognition initialized successfully');
    } else {
      console.warn('Speech Recognition API not available in this browser');
      toast({
        title: "Voice Features Unavailable",
        description: "Speech recognition is not supported in this browser. Please use Chrome, Safari, or Edge.",
        variant: "destructive",
      });
    }
  }, [isInVoiceCall, isSpeaking]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-save messages when they change (but not immediately to avoid excessive saves)
  useEffect(() => {
    const saveTimeout = setTimeout(() => {
      if (messages.length > 1) {
        saveChatSession();
      }
    }, 3000); // Auto-save after 3 seconds of inactivity
    
    return () => clearTimeout(saveTimeout);
  }, [messages]);

  // Clear chat and start fresh
  const clearChat = () => {
    setMessages([{
      sender: 'ai',
      content: "Hello! I'm your AI English tutor. I'm here to help you practice conversational English. You can type or speak to me! What would you like to talk about today?",
      timestamp: new Date()
    }]);
    setSessionId(null);
    setCurrentMessage("");
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const sendMessage = async () => {
    if (!currentMessage.trim() || isLoading) return;

    const userMessage: Message = {
      sender: 'user',
      content: currentMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const messageToSend = currentMessage;
    setCurrentMessage("");
    setIsLoading(true);
    setIsTyping(true);

    // Show typing indicator
    const typingMessage: Message = {
      sender: 'ai',
      content: '',
      timestamp: new Date(),
      isTyping: true
    };
    setMessages(prev => [...prev, typingMessage]);

    try {
      const response = await authenticatedRequest('POST', '/api/chat/message', {
        message: messageToSend,
        sessionId,
        context: "Live English conversation practice - respond naturally and conversationally"
      });

      const data = await response.json();
      
      // Remove typing indicator and add actual response
      setMessages(prev => prev.filter(msg => !msg.isTyping));
      
      const aiMessage: Message = {
        sender: 'ai',
        content: data.response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
      
      if (data.sessionId && !sessionId) {
        setSessionId(data.sessionId);
      }

      // Optional: Read response aloud
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(data.response);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        speechSynthesis.speak(utterance);
      }

    } catch (error) {
      console.error('Failed to send message:', error);
      
      // Remove typing indicator
      setMessages(prev => prev.filter(msg => !msg.isTyping));
      
      toast({
        title: "Message Failed",
        description: "Couldn't send your message. Please try again.",
        variant: "destructive",
      });

      const errorMessage: Message = {
        sender: 'ai',
        content: "I'm sorry, I couldn't process your message right now. Please try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  };

  const startVoiceInput = () => {
    if (recognition && !isListening) {
      try {
        recognition.start();
      } catch (error) {
        console.warn('Speech recognition could not start:', error);
        toast({
          title: "Voice Input Issue",
          description: "Please allow microphone access to use voice features.",
          variant: "destructive",
        });
      }
    }
  };

  const stopVoiceInput = () => {
    if (recognition && isListening) {
      recognition.stop();
    }
  };

  const startVoiceCall = async () => {
    // First check if we have microphone access
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Close the stream immediately since we only needed permission
      stream.getTracks().forEach(track => track.stop());
      
      console.log('Microphone access granted');
      
      setIsInVoiceCall(true);
      setVoiceCallActive(true);
      
      // Add voice call start message
      const callStartMessage: Message = {
        sender: 'ai',
        content: "🎙️ Voice call started! Click the microphone button when you're ready to speak.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, callStartMessage]);

      // AI greets user immediately when call starts
      const greetingMessage = "Hello! I'm your AI English tutor. I'm ready to have a voice conversation with you. Click the microphone button when you want to speak!";
      
      const aiGreeting: Message = {
        sender: 'ai',
        content: `🔊 ${greetingMessage}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiGreeting]);

      // Speak the greeting immediately
      speakResponse(greetingMessage);

      toast({
        title: "Voice Call Started",
        description: "Click the microphone when ready to speak",
      });
      
    } catch (error) {
      console.error('Microphone access denied:', error);
      toast({
        title: "Microphone Access Required",
        description: "Please allow microphone access to use voice call features. Click the microphone icon in your browser's address bar.",
        variant: "destructive",
      });
    }
  };

  const endVoiceCall = () => {
    console.log('Ending voice call...');
    
    // Stop all voice activities immediately
    setIsInVoiceCall(false);
    setVoiceCallActive(false);
    setIsListening(false);
    setManualListening(false);
    setIsSpeaking(false);
    
    // Stop speech recognition
    if (recognition) {
      try {
        recognition.stop();
        recognition.abort(); // Force stop
      } catch (error) {
        console.log('Recognition already stopped');
      }
    }

    // Stop any ongoing speech synthesis
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
    }

    const callEndMessage: Message = {
      sender: 'ai',
      content: "📞 Voice call ended. You can continue chatting by typing or using voice messages.",
      timestamp: new Date()
    };
    setMessages(prev => [...prev, callEndMessage]);

    // Save chat session to database
    saveChatSession();

    toast({
      title: "Voice Call Ended",
      description: "Chat history saved automatically",
    });
  };

  const startManualListening = () => {
    if (recognition && isInVoiceCall && !isListening && !isSpeaking) {
      try {
        console.log('Starting manual listening...');
        setManualListening(true);
        recognition.start();
      } catch (error: unknown) {
        console.warn('Speech recognition could not start:', error);
        
        if ((error as Error).toString().includes('already started')) {
          console.log('Recognition already started, waiting...');
          return;
        }
        
        toast({
          title: "Voice Input Issue",
          description: "Please allow microphone access to use voice features.",
          variant: "destructive",
        });
      }
    }
  };

  const stopManualListening = () => {
    if (recognition && isListening) {
      console.log('Stopping manual listening...');
      setManualListening(false);
      recognition.stop();
    }
  };

  const handleVoiceMessage = async (transcript: string) => {
    if (!transcript.trim()) return;

    console.log('Voice message received:', transcript);
    
    // Stop listening while processing
    stopManualListening();

    const userMessage: Message = {
      sender: 'user',
      content: `🎤 ${transcript}`,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      console.log('Sending voice message to AI...');
      const response = await authenticatedRequest('POST', '/api/chat/message', {
        message: transcript,
        sessionId,
        context: "Live voice conversation - respond naturally for voice chat, keep responses short and conversational"
      });

      const data = await response.json();
      console.log('AI response received:', data.response);
      
      const aiMessage: Message = {
        sender: 'ai',
        content: `🔊 ${data.response}`,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
      
      if (data.sessionId && !sessionId) {
        setSessionId(data.sessionId);
      }

      // Speak the response immediately
      console.log('Speaking AI response...');
      speakResponse(data.response);

    } catch (error) {
      console.error('Failed to send voice message:', error);
      toast({
        title: "Voice Message Failed",
        description: "Couldn't process your voice message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const speakResponse = (text: string) => {
    if ('speechSynthesis' in window) {
      console.log('Starting to speak:', text);
      setIsSpeaking(true);
      
      // Cancel any ongoing speech
      speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      
      utterance.onstart = () => {
        console.log('Speech started');
        setIsSpeaking(true);
      };
      
      utterance.onend = () => {
        console.log('AI speech ended');
        setIsSpeaking(false);
      };
      
      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event);
        setIsSpeaking(false);
      };
      
      speechSynthesis.speak(utterance);
    } else {
      console.warn('Speech synthesis not available');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startNewConversation = () => {
    // Save current session before starting new one
    if (messages.length > 1) {
      saveChatSession();
    }
    
    setMessages([{
      sender: 'ai',
      content: "Let's start a new conversation! What would you like to practice today?",
      timestamp: new Date()
    }]);
    setSessionId(null);
  };

  const quickResponses = [
    "Tell me about your day",
    "What's your favorite hobby?",
    "Describe your hometown",
    "What are you learning today?",
    "How's the weather?"
  ];

  const sendQuickResponse = (response: string) => {
    setCurrentMessage(response);
    // Auto-send after a short delay
    setTimeout(() => {
      if (response.trim()) {
        setCurrentMessage(response);
        sendMessage();
      }
    }, 100);
  };

  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader className="flex-shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            <span>AI Chat Buddy</span>
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className={isInVoiceCall ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}>
              <div className={`w-2 h-2 rounded-full mr-1 ${isInVoiceCall ? "bg-red-500 animate-pulse" : "bg-green-500"}`}></div>
              {isInVoiceCall ? "In Call" : "Online"}
            </Badge>
            {recognition && (
              <Button
                onClick={isInVoiceCall ? endVoiceCall : startVoiceCall}
                variant={isInVoiceCall ? "destructive" : "default"}
                size="sm"
                className="text-xs"
              >
                {isInVoiceCall ? (
                  <>
                    <PhoneOff className="w-3 h-3 mr-1" />
                    End Call
                  </>
                ) : (
                  <>
                    <Phone className="w-3 h-3 mr-1" />
                    Voice Call
                  </>
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              className="text-xs"
            >
              Clear Chat
            </Button>
            {isSaving && (
              <Badge variant="outline" className="bg-blue-50 text-blue-600 text-xs">
                Saving...
              </Badge>
            )}
            {sessionId && !isSaving && (
              <Badge variant="outline" className="bg-green-50 text-green-600 text-xs">
                Saved
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col p-0">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex items-start space-x-2 max-w-[80%] ${
                message.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  message.sender === 'user' 
                    ? 'bg-primary text-white' 
                    : 'bg-slate-100 text-slate-600'
                }`}>
                  {message.sender === 'user' ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>
                <div className={`rounded-lg p-3 ${
                  message.sender === 'user'
                    ? 'bg-primary text-white'
                    : 'bg-slate-100 text-slate-800'
                }`}>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  <p className={`text-xs mt-1 ${
                    message.sender === 'user' ? 'text-primary-200' : 'text-slate-500'
                  }`}>
                    {message.timestamp.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
          
          {messages.some(msg => msg.isTyping) && (
            <div className="flex justify-start">
              <div className="flex items-start space-x-2 max-w-[80%]">
                <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-100 rounded-lg p-3">
                  <div className="flex space-x-1 items-center">
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <span className="text-xs text-slate-500 ml-2">AI is typing...</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="flex-shrink-0 border-t p-4">
          {isInVoiceCall ? (
            <div className="text-center space-y-3">
              <div className="flex items-center justify-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${isListening ? "bg-red-500 animate-pulse" : "bg-gray-400"}`}></div>
                <span className="text-sm font-medium">
                  {isListening ? "Listening..." : isSpeaking ? "AI Speaking..." : "Voice Call Active"}
                </span>
                <div className={`w-3 h-3 rounded-full ${isSpeaking ? "bg-blue-500 animate-pulse" : "bg-gray-400"}`}></div>
              </div>
              <p className="text-xs text-slate-600">
                {isListening ? "Speak naturally, I'm listening" : 
                 isSpeaking ? "AI is responding with voice" : 
                 "Click the microphone when you're ready to speak"}
              </p>
              <div className="flex items-center justify-center space-x-3">
                <Button
                  onClick={manualListening ? stopManualListening : startManualListening}
                  variant={manualListening ? "destructive" : "default"}
                  size="sm"
                  disabled={isLoading || isSpeaking}
                  className={manualListening ? "animate-pulse" : ""}
                >
                  {manualListening ? (
                    <>
                      <MicOff className="w-4 h-4 mr-2" />
                      Stop Speaking
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 mr-2" />
                      Click to Speak
                    </>
                  )}
                </Button>
                <Button
                  onClick={endVoiceCall}
                  variant="outline"
                  size="sm"
                  className="mx-auto"
                >
                  <PhoneOff className="w-4 h-4 mr-2" />
                  End Call
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex space-x-2">
                <Input
                  ref={inputRef}
                  value={currentMessage}
                  onChange={(e) => setCurrentMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={isListening ? "Listening..." : "Type or speak your message..."}
                  disabled={isLoading}
                  className="flex-1"
                />
                {recognition && (
                  <Button
                    onClick={isListening ? stopVoiceInput : startVoiceInput}
                    variant={isListening ? "destructive" : "outline"}
                    size="icon"
                    disabled={isLoading}
                    className={isListening ? "animate-pulse" : ""}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </Button>
                )}
                <Button
                  onClick={sendMessage}
                  disabled={!currentMessage.trim() || isLoading}
                  className="bg-primary text-white hover:bg-primary/90"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-slate-500">
                  Practice your English conversation skills with live AI chat
                </p>
                {recognition && (
                  <div className="flex items-center space-x-2 text-xs text-slate-400">
                    <span>🎤 Voice input</span>
                    <span>•</span>
                    <span>📞 Voice call</span>
                  </div>
                )}
              </div>
            </>
          )}
          
          {/* Quick Response Suggestions */}
          {messages.length <= 2 && !isLoading && !isInVoiceCall && (
            <div className="mt-3 pt-3 border-t">
              <p className="text-xs text-slate-600 mb-2">Quick conversation starters:</p>
              <div className="flex flex-wrap gap-1">
                {quickResponses.map((response, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    className="text-xs h-6 px-2"
                    onClick={() => sendQuickResponse(response)}
                  >
                    {response}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
