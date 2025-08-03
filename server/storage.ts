import { 
  type User, 
  type InsertUser, 
  type Lesson, 
  type InsertLesson,
  type UserProgress,
  type InsertUserProgress,
  type VoiceAnalysis,
  type InsertVoiceAnalysis,
  type WritingSample,
  type InsertWritingSample,
  type ChatSession,
  type InsertChatSession,
  type PeerReview,
  type InsertPeerReview,
  type Achievement,
  type InsertAchievement
} from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  
  // Lessons
  getAllLessons(): Promise<Lesson[]>;
  getLesson(id: string): Promise<Lesson | undefined>;
  createLesson(lesson: InsertLesson): Promise<Lesson>;
  getLessonsByCategory(category: string): Promise<Lesson[]>;
  
  // User Progress
  getUserProgress(userId: string): Promise<UserProgress[]>;
  createUserProgress(progress: InsertUserProgress): Promise<UserProgress>;
  updateUserProgress(id: string, updates: Partial<UserProgress>): Promise<UserProgress | undefined>;
  
  // Voice Analysis
  createVoiceAnalysis(analysis: InsertVoiceAnalysis): Promise<VoiceAnalysis>;
  getUserVoiceAnalysis(userId: string): Promise<VoiceAnalysis[]>;
  
  // Writing Samples
  createWritingSample(sample: InsertWritingSample): Promise<WritingSample>;
  getUserWritingSamples(userId: string): Promise<WritingSample[]>;
  getWritingSample(id: string): Promise<WritingSample | undefined>;
  
  // Chat Sessions
  createChatSession(session: InsertChatSession): Promise<ChatSession>;
  getUserChatSessions(userId: string): Promise<ChatSession[]>;
  updateChatSession(id: string, messages: any[]): Promise<ChatSession | undefined>;
  
  // Peer Reviews
  createPeerReview(review: InsertPeerReview): Promise<PeerReview>;
  getPeerReviewsForTarget(targetId: string): Promise<PeerReview[]>;
  getPendingReviews(limit?: number): Promise<(WritingSample | VoiceAnalysis)[]>;
  
  // Achievements
  createAchievement(achievement: InsertAchievement): Promise<Achievement>;
  getUserAchievements(userId: string): Promise<Achievement[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private lessons: Map<string, Lesson>;
  private userProgress: Map<string, UserProgress>;
  private voiceAnalysis: Map<string, VoiceAnalysis>;
  private writingSamples: Map<string, WritingSample>;
  private chatSessions: Map<string, ChatSession>;
  private peerReviews: Map<string, PeerReview>;
  private achievements: Map<string, Achievement>;

  constructor() {
    this.users = new Map();
    this.lessons = new Map();
    this.userProgress = new Map();
    this.voiceAnalysis = new Map();
    this.writingSamples = new Map();
    this.chatSessions = new Map();
    this.peerReviews = new Map();
    this.achievements = new Map();
    
    this.initializeSampleData();
  }

  private async initializeSampleData() {
    // Create sample lessons
    const sampleLessons: InsertLesson[] = [
      {
        title: "Past Perfect Tense",
        content: "Learn to use past perfect tense in complex sentences and storytelling.",
        difficulty: "intermediate",
        category: "grammar",
        duration: 15,
        rating: 3
      },
      {
        title: "American vs British Accents",
        content: "Learn to distinguish and practice different English accents effectively.",
        difficulty: "advanced",
        category: "pronunciation",
        duration: 10,
        rating: 4
      },
      {
        title: "Business English Essentials",
        content: "Professional vocabulary and phrases for workplace communication.",
        difficulty: "intermediate",
        category: "vocabulary",
        duration: 20,
        rating: 5
      }
    ];

    for (const lesson of sampleLessons) {
      await this.createLesson(lesson);
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const user: User = { 
      ...insertUser, 
      id, 
      password: hashedPassword,
      level: 1,
      streak: 0,
      totalPoints: 0,
      weeklyGoal: 7,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getAllLessons(): Promise<Lesson[]> {
    return Array.from(this.lessons.values());
  }

  async getLesson(id: string): Promise<Lesson | undefined> {
    return this.lessons.get(id);
  }

  async createLesson(insertLesson: InsertLesson): Promise<Lesson> {
    const id = randomUUID();
    const lesson: Lesson = { ...insertLesson, id };
    this.lessons.set(id, lesson);
    return lesson;
  }

  async getLessonsByCategory(category: string): Promise<Lesson[]> {
    return Array.from(this.lessons.values()).filter(lesson => lesson.category === category);
  }

  async getUserProgress(userId: string): Promise<UserProgress[]> {
    return Array.from(this.userProgress.values()).filter(progress => progress.userId === userId);
  }

  async createUserProgress(insertProgress: InsertUserProgress): Promise<UserProgress> {
    const id = randomUUID();
    const progress: UserProgress = { 
      ...insertProgress, 
      id,
      completedAt: insertProgress.completed ? new Date() : null
    };
    this.userProgress.set(id, progress);
    return progress;
  }

  async updateUserProgress(id: string, updates: Partial<UserProgress>): Promise<UserProgress | undefined> {
    const progress = this.userProgress.get(id);
    if (!progress) return undefined;
    
    const updatedProgress = { 
      ...progress, 
      ...updates,
      completedAt: updates.completed ? new Date() : progress.completedAt
    };
    this.userProgress.set(id, updatedProgress);
    return updatedProgress;
  }

  async createVoiceAnalysis(insertAnalysis: InsertVoiceAnalysis): Promise<VoiceAnalysis> {
    const id = randomUUID();
    const analysis: VoiceAnalysis = { 
      ...insertAnalysis, 
      id,
      createdAt: new Date()
    };
    this.voiceAnalysis.set(id, analysis);
    return analysis;
  }

  async getUserVoiceAnalysis(userId: string): Promise<VoiceAnalysis[]> {
    return Array.from(this.voiceAnalysis.values()).filter(analysis => analysis.userId === userId);
  }

  async createWritingSample(insertSample: InsertWritingSample): Promise<WritingSample> {
    const id = randomUUID();
    const sample: WritingSample = { 
      ...insertSample, 
      id,
      createdAt: new Date()
    };
    this.writingSamples.set(id, sample);
    return sample;
  }

  async getUserWritingSamples(userId: string): Promise<WritingSample[]> {
    return Array.from(this.writingSamples.values()).filter(sample => sample.userId === userId);
  }

  async getWritingSample(id: string): Promise<WritingSample | undefined> {
    return this.writingSamples.get(id);
  }

  async createChatSession(insertSession: InsertChatSession): Promise<ChatSession> {
    const id = randomUUID();
    const session: ChatSession = { 
      ...insertSession, 
      id,
      createdAt: new Date()
    };
    this.chatSessions.set(id, session);
    return session;
  }

  async getUserChatSessions(userId: string): Promise<ChatSession[]> {
    return Array.from(this.chatSessions.values()).filter(session => session.userId === userId);
  }

  async updateChatSession(id: string, messages: any[]): Promise<ChatSession | undefined> {
    const session = this.chatSessions.get(id);
    if (!session) return undefined;
    
    const updatedSession = { ...session, messages };
    this.chatSessions.set(id, updatedSession);
    return updatedSession;
  }

  async createPeerReview(insertReview: InsertPeerReview): Promise<PeerReview> {
    const id = randomUUID();
    const review: PeerReview = { 
      ...insertReview, 
      id,
      createdAt: new Date()
    };
    this.peerReviews.set(id, review);
    return review;
  }

  async getPeerReviewsForTarget(targetId: string): Promise<PeerReview[]> {
    return Array.from(this.peerReviews.values()).filter(review => review.targetId === targetId);
  }

  async getPendingReviews(limit: number = 10): Promise<(WritingSample | VoiceAnalysis)[]> {
    const writingSamples = Array.from(this.writingSamples.values()).slice(0, limit);
    const voiceAnalyses = Array.from(this.voiceAnalysis.values()).slice(0, limit);
    return [...writingSamples, ...voiceAnalyses].slice(0, limit);
  }

  async createAchievement(insertAchievement: InsertAchievement): Promise<Achievement> {
    const id = randomUUID();
    const achievement: Achievement = { 
      ...insertAchievement, 
      id,
      earnedAt: new Date()
    };
    this.achievements.set(id, achievement);
    return achievement;
  }

  async getUserAchievements(userId: string): Promise<Achievement[]> {
    return Array.from(this.achievements.values()).filter(achievement => achievement.userId === userId);
  }
}

export const storage = new MemStorage();
