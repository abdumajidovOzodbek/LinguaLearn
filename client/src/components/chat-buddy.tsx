
import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { authenticatedRequest } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { MessageCircle, Send, Bot, User, Mic, MicOff, Phone, PhoneOff } from "lucide-react";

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
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Initialize with a welcome message
    setMessages([{
      sender: 'ai',
      content: "Hello! I'm your AI English tutor. I'm here to help you practice conversational English. You can type or speak to me! What would you like to talk about today?",
      timestamp: new Date()
    }]);

    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0])
          .map(result => result.transcript)
          .join('');

        console.log('Speech recognition result:', transcript, 'Final:', event.results[0].isFinal);

        if (event.results[0].isFinal) {
          if (isInVoiceCall) {
            // In voice call mode, auto-send the message
            handleVoiceMessage(transcript);
          } else {
            setCurrentMessage(transcript);
          }
          setIsListening(false);
        }
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        
        // Don't show error for common issues that we can recover from
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          toast({
            title: "Speech Recognition Error",
            description: `Could not capture your voice: ${event.error}. Trying again...`,
            variant: "destructive",
          });
        }
        
        // Auto-restart listening in voice call mode after error
        if (isInVoiceCall && event.error !== 'aborted') {
          setTimeout(() => {
            startContinuousListening();
          }, 1500);
        }
      };

      recognition.onend = () => {
        console.log('Speech recognition ended');
        setIsListening(false);
        
        // Auto-restart listening in voice call mode if not manually stopped
        if (isInVoiceCall && !isSpeaking) {
          setTimeout(() => {
            startContinuousListening();
          }, 1000);
        }
      };

      setRecognition(recognition);
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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
      recognition.start();
    }
  };

  const stopVoiceInput = () => {
    if (recognition && isListening) {
      recognition.stop();
    }
  };

  const startVoiceCall = () => {
    setIsInVoiceCall(true);
    setVoiceCallActive(true);
    
    // Add voice call start message
    const callStartMessage: Message = {
      sender: 'ai',
      content: "🎙️ Voice call started! I can hear you now. Speak naturally and I'll respond with voice.",
      timestamp: new Date()
    };
    setMessages(prev => [...prev, callStartMessage]);

    // Start continuous listening
    startContinuousListening();

    toast({
      title: "Voice Call Started",
      description: "Speak naturally - AI will respond with voice",
    });
  };

  const endVoiceCall = () => {
    setIsInVoiceCall(false);
    setVoiceCallActive(false);
    setIsListening(false);
    
    if (recognition) {
      recognition.stop();
    }

    // Stop any ongoing speech
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
    }

    const callEndMessage: Message = {
      sender: 'ai',
      content: "📞 Voice call ended. You can continue chatting by typing or using voice messages.",
      timestamp: new Date()
    };
    setMessages(prev => [...prev, callEndMessage]);

    toast({
      title: "Voice Call Ended",
      description: "Back to regular chat mode",
    });
  };

  const startContinuousListening = () => {
    if (recognition && isInVoiceCall && !isListening && !isSpeaking) {
      try {
        recognition.start();
        console.log('Started listening for voice input');
      } catch (error) {
        console.log('Recognition already started or error:', error);
        // If recognition is already running, that's fine
      }
    }
  };

  const handleVoiceMessage = async (transcript: string) => {
    if (!transcript.trim()) {
      // Restart listening if transcript is empty
      setTimeout(() => {
        if (isInVoiceCall) {
          startContinuousListening();
        }
      }, 500);
      return;
    }

    const userMessage: Message = {
      sender: 'user',
      content: `🎤 ${transcript}`,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await authenticatedRequest('POST', '/api/chat/message', {
        message: transcript,
        sessionId,
        context: "Live voice conversation - respond naturally for voice chat"
      });

      const data = await response.json();
      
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
      await speakResponse(data.response);

    } catch (error) {
      console.error('Failed to send voice message:', error);
      toast({
        title: "Voice Message Failed",
        description: "Couldn't process your voice message. Please try again.",
        variant: "destructive",
      });
      
      // Restart listening even after error
      setTimeout(() => {
        if (isInVoiceCall) {
          startContinuousListening();
        }
      }, 1000);
    } finally {
      setIsLoading(false);
    }
  };

  const speakResponse = (text: string): Promise<void> => {
    return new Promise((resolve) => {
      if ('speechSynthesis' in window) {
        setIsSpeaking(true);
        
        // Cancel any ongoing speech
        speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 0.8;
        
        utterance.onend = () => {
          setIsSpeaking(false);
          console.log('AI finished speaking, restarting listening...');
          // Auto-start listening again after AI finishes speaking
          setTimeout(() => {
            if (isInVoiceCall) {
              startContinuousListening();
            }
          }, 800);
          resolve();
        };
        
        utterance.onerror = (error) => {
          console.error('Speech synthesis error:', error);
          setIsSpeaking(false);
          // Still restart listening on error
          setTimeout(() => {
            if (isInVoiceCall) {
              startContinuousListening();
            }
          }, 800);
          resolve();
        };
        
        speechSynthesis.speak(utterance);
      } else {
        // If speech synthesis not available, just restart listening
        setTimeout(() => {
          if (isInVoiceCall) {
            startContinuousListening();
          }
        }, 500);
        resolve();
      }
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startNewConversation = () => {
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
              onClick={startNewConversation}
              className="text-xs"
            >
              New Chat
            </Button>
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
                  {isListening ? "🎤 Listening..." : 
                   isSpeaking ? "🔊 AI Speaking..." : 
                   isLoading ? "🤔 Processing..." :
                   "📞 Voice Call Active"}
                </span>
                <div className={`w-3 h-3 rounded-full ${isSpeaking ? "bg-blue-500 animate-pulse" : isLoading ? "bg-yellow-500 animate-pulse" : "bg-gray-400"}`}></div>
              </div>
              <p className="text-xs text-slate-600">
                {isListening ? "Speak naturally, I'm listening to you" : 
                 isSpeaking ? "AI is responding with voice" : 
                 isLoading ? "Processing your message..." :
                 "Speak anytime - I'll automatically listen and respond"}
              </p>
              <Button
                onClick={endVoiceCall}
                variant="destructive"
                size="sm"
                className="mx-auto"
              >
                <PhoneOff className="w-4 h-4 mr-2" />
                End Voice Call
              </Button>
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
