import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertWritingSampleSchema, insertVoiceAnalysisSchema, insertChatSessionSchema } from "@shared/schema";
import { analyzeGrammar, analyzePronunciation, generateChatResponse } from "./services/gemini";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import multer from "multer";

const JWT_SECRET = process.env.JWT_SECRET || (() => {
  console.warn("Warning: Using default JWT secret in production is not secure!");
  return "lingua-ai-secret-change-in-production";
})();
const upload = multer({ storage: multer.memoryStorage() });

// Middleware to verify JWT token
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Invalid token' });
  }
};

export async function registerRoutes(app: Express): Promise<Server> {

  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const user = await storage.createUser(userData);
      const { password, ...userWithoutPassword } = user;

      const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

      res.json({ user: userWithoutPassword, token });
    } catch (error) {
      res.status(400).json({ message: "Invalid registration data", error: (error as Error).message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const { password: _, ...userWithoutPassword } = user;
      const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

      res.json({ user: userWithoutPassword, token });
    } catch (error) {
      res.status(500).json({ message: "Login failed", error: (error as Error).message });
    }
  });

  // User routes
  app.get("/api/user/profile", authenticateToken, async (req: any, res) => {
    try {
      // Recalculate level first to ensure it's correct
      await storage.recalculateUserLevel(req.user.userId);
      
      const user = await storage.getUser(req.user.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user profile", error: (error as Error).message });
    }
  });

  app.put("/api/user/profile", authenticateToken, async (req: any, res) => {
    try {
      const updates = req.body;
      const user = await storage.updateUser(req.user.userId, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user profile", error: (error as Error).message });
    }
  });

  // Lessons routes
  app.get("/api/lessons", authenticateToken, async (req, res) => {
    try {
      const lessons = await storage.getAllLessons();
      res.json(lessons);
    } catch (error) {
      res.status(500).json({ message: "Failed to get lessons", error: (error as Error).message });
    }
  });

  app.get("/api/lessons/category/:category", authenticateToken, async (req, res) => {
    try {
      const { category } = req.params;
      const lessons = await storage.getLessonsByCategory(category);
      res.json(lessons);
    } catch (error) {
      res.status(500).json({ message: "Failed to get lessons by category", error: (error as Error).message });
    }
  });

  // Timer persistence routes
  app.post("/api/writing/timer/start", authenticateToken, async (req: any, res) => {
    try {
      const { timeLimit, topic } = req.body;
      const startTime = new Date();
      const endTime = new Date(startTime.getTime() + (timeLimit * 60 * 1000));
      
      // Store or update timer session
      await storage.setWritingTimer(req.user.userId, {
        startTime,
        endTime,
        timeLimit,
        topic,
        isActive: true
      });
      
      res.json({ success: true, startTime, endTime });
    } catch (error) {
      res.status(500).json({ message: "Failed to start timer", error: (error as Error).message });
    }
  });

  app.get("/api/writing/timer/status", authenticateToken, async (req: any, res) => {
    try {
      const timer = await storage.getWritingTimer(req.user.userId);
      if (!timer || !timer.isActive) {
        return res.json({ hasActiveTimer: false });
      }

      // Use server time to calculate precise remaining time
      const now = new Date();
      const timeRemaining = Math.max(0, Math.floor((timer.endTime.getTime() - now.getTime()) / 1000));
      
      // If time is up, automatically deactivate the timer
      if (timeRemaining <= 0) {
        await storage.clearWritingTimer(req.user.userId);
        return res.json({
          hasActiveTimer: false,
          timeRemaining: 0,
          topic: timer.topic,
          startTime: timer.startTime,
          endTime: timer.endTime
        });
      }
      
      res.json({
        hasActiveTimer: true,
        timeRemaining,
        topic: timer.topic,
        startTime: timer.startTime,
        endTime: timer.endTime,
        serverTime: now.toISOString() // Include server time for debugging
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get timer status", error: (error as Error).message });
    }
  });

  app.post("/api/writing/timer/stop", authenticateToken, async (req: any, res) => {
    try {
      await storage.clearWritingTimer(req.user.userId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to stop timer", error: (error as Error).message });
    }
  });

  // Writing analysis routes
  app.post("/api/writing/analyze", authenticateToken, async (req: any, res) => {
    try {
      const { content, prompt, userLevel } = req.body;

      if (!content || content.trim().length === 0) {
        return res.status(400).json({ message: "Content is required" });
      }

      // Use the userLevel from the request, fallback to level 1
      const level = userLevel || 1;

      const feedback = await analyzeGrammar(content, prompt, level);

      // Only return feedback, don't save to database
      res.json({ feedback });
    } catch (error) {
      res.status(500).json({ message: "Failed to analyze writing", error: (error as Error).message });
    }
  });

  app.post("/api/writing/submit", authenticateToken, async (req: any, res) => {
    try {
      const { content, prompt, userLevel } = req.body;

      if (!content || content.trim().length === 0) {
        return res.status(400).json({ message: "Content is required" });
      }

      const feedback = await analyzeGrammar(content, prompt, userLevel || 1);

      // Save writing sample with feedback
      const writingSample = await storage.createWritingSample({
        userId: req.user.userId,
        content,
        prompt: prompt || null,
        aiFeedback: feedback,
        grammarScore: feedback.score,
        wordCount: feedback.wordCount,
      });

      res.json({ feedback, sampleId: writingSample.id });
    } catch (error) {
      res.status(500).json({ message: "Failed to submit writing", error: (error as Error).message });
    }
  });

  app.get("/api/writing/samples", authenticateToken, async (req: any, res) => {
    try {
      const samples = await storage.getUserWritingSamples(req.user.userId);
      res.json(samples);
    } catch (error) {
      res.status(500).json({ message: "Failed to get writing samples", error: (error as Error).message });
    }
  });

  // Speaking analysis routes
  app.post("/api/speaking/analyze", authenticateToken, upload.single('audio'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Audio file is required" });
      }

      const practiceText = req.body.text; // Get the practice text from the form
      console.log(`Analyzing speech for practice text: "${practiceText}"`);

      const feedback = await analyzePronunciation(req.file.buffer, practiceText);

      // Save voice analysis
      const voiceAnalysis = await storage.createVoiceAnalysis({
        userId: req.user.userId,
        transcript: feedback.transcript,
        pronunciationScore: feedback.pronunciationScore,
        fluencyScore: feedback.fluencyScore,
        feedback: feedback.feedback,
        audioUrl: null, // In a real app, you'd save to cloud storage
      });

      res.json({ feedback, analysisId: voiceAnalysis.id });
    } catch (error) {
      res.status(500).json({ message: "Failed to analyze speech", error: (error as Error).message });
    }
  });

  app.get("/api/speaking/analysis", authenticateToken, async (req: any, res) => {
    try {
      const analyses = await storage.getUserVoiceAnalysis(req.user.userId);
      res.json(analyses);
    } catch (error) {
      res.status(500).json({ message: "Failed to get voice analyses", error: (error as Error).message });
    }
  });

  // Chat routes
  app.post("/api/chat/message", authenticateToken, async (req: any, res) => {
    try {
      const { message, sessionId, context } = req.body;

      let session;
      if (sessionId) {
        session = await storage.getUserChatSessions(req.user.userId).then(sessions => 
          sessions.find(s => s.id === sessionId)
        );
      }

      const messages = session ? session.messages as any[] : [];
      messages.push({ sender: 'user', content: message, timestamp: new Date() });

      const aiResponse = await generateChatResponse(messages, context);
      messages.push({ sender: 'ai', content: aiResponse, timestamp: new Date() });

      if (session) {
        session = await storage.updateChatSession(sessionId, messages);
      } else {
        session = await storage.createChatSession({
          userId: req.user.userId,
          messages,
          context: context || null,
        });
      }

      res.json({ response: aiResponse, sessionId: session?.id });
    } catch (error) {
      res.status(500).json({ message: "Failed to process chat message", error: (error as Error).message });
    }
  });

  app.get("/api/chat/sessions", authenticateToken, async (req: any, res) => {
    try {
      const sessions = await storage.getUserChatSessions(req.user.userId);
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ message: "Failed to get chat sessions", error: (error as Error).message });
    }
  });

  app.post("/api/chat/save-session", authenticateToken, async (req: any, res) => {
    try {
      const chatData = insertChatSessionSchema.parse({
        userId: req.user.userId,
        messages: req.body.messages,
        context: req.body.context
      });

      const session = await storage.createChatSession(chatData);
      res.json({ success: true, sessionId: session.id });
    } catch (error) {
      console.error('Failed to save chat session:', error);
      res.status(500).json({ message: "Failed to save chat session", error: (error as Error).message });
    }
  });

  // Dashboard routes
  app.get("/api/dashboard/stats", authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.userId;

      // Get user stats counts
      const [speakingCount, writingCount, chatCount, reviewCount] = await Promise.all([
        storage.getUserVoiceAnalysisCount(userId),
        storage.getUserWritingSampleCount(userId),
        storage.getUserChatSessionCount(userId),
        storage.getUserPeerReviewCount(userId)
      ]);

      // Recalculate level first, then get user for current XP
      await storage.recalculateUserLevel(userId);
      const user = await storage.getUser(userId);
      const currentXP = user?.totalPoints || 0;
      const nextLevelXP = 5000; // Each level requires 5000 XP

      res.json({
        speakingLessons: speakingCount,
        writingSamples: writingCount,
        chatSessions: chatCount,
        peerReviews: reviewCount,
        currentXP,
        nextLevelXP
      });
    } catch (error) {
      console.error('Failed to get dashboard stats:', error);
      res.status(500).json({ message: "Failed to get dashboard stats", error: (error as Error).message });
    }
  });

  app.get("/api/dashboard/achievements", authenticateToken, async (req: any, res) => {
    try {
      const achievements = await storage.getUserAchievements(req.user.userId);
      res.json(achievements);
    } catch (error) {
      console.error('Failed to get achievements:', error);
      res.status(500).json({ message: "Failed to get achievements", error: (error as Error).message });
    }
  });

  // Community/Peer review routes
  app.get("/api/community/pending-reviews", authenticateToken, async (req, res) => {
    try {
      const pendingReviews = await storage.getPendingReviews(10);
      res.json(pendingReviews);
    } catch (error) {
      res.status(500).json({ message: "Failed to get pending reviews", error: (error as Error).message });
    }
  });

  // Debug endpoint to show all review data
  app.get("/api/debug/all-reviews", authenticateToken, async (req, res) => {
    try {
      const writingSamples = await storage.database?.collection('writingSamples').find().toArray();
      const voiceAnalyses = await storage.database?.collection('voiceAnalyses').find().toArray();
      const peerReviews = await storage.database?.collection('peerReviews').find().toArray();
      const users = await storage.database?.collection('users').find().toArray();

      res.json({
        writingSamples: writingSamples?.length || 0,
        voiceAnalyses: voiceAnalyses?.length || 0,
        peerReviews: peerReviews?.length || 0,
        users: users?.length || 0,
        data: {
          writingSamples: writingSamples?.map(w => ({
            id: w._id.toString(),
            userId: w.userId,
            content: w.content?.substring(0, 100) + '...',
            createdAt: w.createdAt
          })),
          voiceAnalyses: voiceAnalyses?.map(v => ({
            id: v._id.toString(),
            userId: v.userId,
            transcript: v.transcript?.substring(0, 100) + '...',
            createdAt: v.createdAt
          })),
          peerReviews: peerReviews?.map(p => ({
            id: p._id.toString(),
            reviewerId: p.reviewerId,
            targetId: p.targetId,
            rating: p.rating,
            createdAt: p.createdAt
          })),
          users: users?.map(u => ({
            id: u._id.toString(),
            username: u.username,
            email: u.email,
            createdAt: u.createdAt
          }))
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get debug data", error: (error as Error).message });
    }
  });

  app.post("/api/community/review", authenticateToken, async (req: any, res) => {
    try {
      const { targetId, targetType, rating, comments } = req.body;

      const review = await storage.createPeerReview({
        reviewerId: req.user.userId,
        targetId,
        targetType,
        rating,
        comments,
        helpful: false,
      });

      res.json(review);
    } catch (error) {
      res.status(500).json({ message: "Failed to create peer review", error: (error as Error).message });
    }
  });

  // Progress and achievements
  app.get("/api/progress", authenticateToken, async (req: any, res) => {
    try {
      const progress = await storage.getUserProgress(req.user.userId);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ message: "Failed to get progress", error: (error as Error).message });
    }
  });

  app.get("/api/achievements", authenticateToken, async (req: any, res) => {
    try {
      const achievements = await storage.getUserAchievements(req.user.userId);
      res.json(achievements);
    } catch (error) {
      res.status(500).json({ message: "Failed to get achievements", error: (error as Error).message });
    }
  });

  app.get("/api/writing/user-samples", authenticateToken, async (req: any, res) => {
    try {
      const samples = await storage.getUserWritingSamples(req.user.userId);
      res.json(samples);
    } catch (error) {
      console.error('Failed to get user writing samples:', error);
      res.status(500).json({ message: "Failed to get writing samples", error: (error as Error).message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}