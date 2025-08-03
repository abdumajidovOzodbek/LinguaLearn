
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
import { MongoClient, Db, Collection, ObjectId } from "mongodb";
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

export class MongoStorage implements IStorage {
  private client: MongoClient;
  private db: Db;
  private users: Collection<User>;
  private lessons: Collection<Lesson>;
  private userProgress: Collection<UserProgress>;
  private voiceAnalysis: Collection<VoiceAnalysis>;
  private writingSamples: Collection<WritingSample>;
  private chatSessions: Collection<ChatSession>;
  private peerReviews: Collection<PeerReview>;
  private achievements: Collection<Achievement>;

  constructor(connectionString: string) {
    this.client = new MongoClient(connectionString);
    this.db = this.client.db("linguaai");
    this.users = this.db.collection("users");
    this.lessons = this.db.collection("lessons");
    this.userProgress = this.db.collection("userProgress");
    this.voiceAnalysis = this.db.collection("voiceAnalysis");
    this.writingSamples = this.db.collection("writingSamples");
    this.chatSessions = this.db.collection("chatSessions");
    this.peerReviews = this.db.collection("peerReviews");
    this.achievements = this.db.collection("achievements");
    
    this.connect();
  }

  private async connect() {
    try {
      await this.client.connect();
      console.log('Connected to MongoDB');
      await this.initializeSampleData();
    } catch (error) {
      console.error('Failed to connect to MongoDB:', error);
    }
  }

  private async initializeSampleData() {
    const lessonCount = await this.lessons.countDocuments();
    if (lessonCount === 0) {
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
  }

  private convertToDocument(doc: any): any {
    if (doc && doc._id) {
      return { ...doc, id: doc._id.toString() };
    }
    return doc;
  }

  async getUser(id: string): Promise<User | undefined> {
    const user = await this.users.findOne({ _id: new ObjectId(id) });
    return user ? this.convertToDocument(user) : undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const user = await this.users.findOne({ username });
    return user ? this.convertToDocument(user) : undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const user = await this.users.findOne({ email });
    return user ? this.convertToDocument(user) : undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const user = { 
      ...insertUser, 
      password: hashedPassword,
      level: insertUser.level || 1,
      streak: insertUser.streak || 0,
      totalPoints: insertUser.totalPoints || 0,
      weeklyGoal: insertUser.weeklyGoal || 7,
      createdAt: new Date()
    };
    const result = await this.users.insertOne(user);
    return this.convertToDocument({ ...user, _id: result.insertedId });
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const result = await this.users.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: updates },
      { returnDocument: 'after' }
    );
    return result ? this.convertToDocument(result) : undefined;
  }

  async getAllLessons(): Promise<Lesson[]> {
    const lessons = await this.lessons.find({}).toArray();
    return lessons.map(lesson => this.convertToDocument(lesson));
  }

  async getLesson(id: string): Promise<Lesson | undefined> {
    const lesson = await this.lessons.findOne({ _id: new ObjectId(id) });
    return lesson ? this.convertToDocument(lesson) : undefined;
  }

  async createLesson(insertLesson: InsertLesson): Promise<Lesson> {
    const lesson = { ...insertLesson };
    const result = await this.lessons.insertOne(lesson);
    return this.convertToDocument({ ...lesson, _id: result.insertedId });
  }

  async getLessonsByCategory(category: string): Promise<Lesson[]> {
    const lessons = await this.lessons.find({ category }).toArray();
    return lessons.map(lesson => this.convertToDocument(lesson));
  }

  async getUserProgress(userId: string): Promise<UserProgress[]> {
    const progress = await this.userProgress.find({ userId }).toArray();
    return progress.map(p => this.convertToDocument(p));
  }

  async createUserProgress(insertProgress: InsertUserProgress): Promise<UserProgress> {
    const progress = { 
      ...insertProgress,
      completed: insertProgress.completed || false,
      completedAt: insertProgress.completed ? new Date() : undefined
    };
    const result = await this.userProgress.insertOne(progress);
    return this.convertToDocument({ ...progress, _id: result.insertedId });
  }

  async updateUserProgress(id: string, updates: Partial<UserProgress>): Promise<UserProgress | undefined> {
    const updateDoc = { 
      ...updates,
      completedAt: updates.completed ? new Date() : undefined
    };
    const result = await this.userProgress.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: updateDoc },
      { returnDocument: 'after' }
    );
    return result ? this.convertToDocument(result) : undefined;
  }

  async createVoiceAnalysis(insertAnalysis: InsertVoiceAnalysis): Promise<VoiceAnalysis> {
    const analysis = { 
      ...insertAnalysis,
      createdAt: new Date()
    };
    const result = await this.voiceAnalysis.insertOne(analysis);
    return this.convertToDocument({ ...analysis, _id: result.insertedId });
  }

  async getUserVoiceAnalysis(userId: string): Promise<VoiceAnalysis[]> {
    const analyses = await this.voiceAnalysis.find({ userId }).toArray();
    return analyses.map(analysis => this.convertToDocument(analysis));
  }

  async createWritingSample(insertSample: InsertWritingSample): Promise<WritingSample> {
    const sample = { 
      ...insertSample,
      createdAt: new Date()
    };
    const result = await this.writingSamples.insertOne(sample);
    return this.convertToDocument({ ...sample, _id: result.insertedId });
  }

  async getUserWritingSamples(userId: string): Promise<WritingSample[]> {
    const samples = await this.writingSamples.find({ userId }).toArray();
    return samples.map(sample => this.convertToDocument(sample));
  }

  async getWritingSample(id: string): Promise<WritingSample | undefined> {
    const sample = await this.writingSamples.findOne({ _id: new ObjectId(id) });
    return sample ? this.convertToDocument(sample) : undefined;
  }

  async createChatSession(insertSession: InsertChatSession): Promise<ChatSession> {
    const session = { 
      ...insertSession,
      createdAt: new Date()
    };
    const result = await this.chatSessions.insertOne(session);
    return this.convertToDocument({ ...session, _id: result.insertedId });
  }

  async getUserChatSessions(userId: string): Promise<ChatSession[]> {
    const sessions = await this.chatSessions.find({ userId }).toArray();
    return sessions.map(session => this.convertToDocument(session));
  }

  async updateChatSession(id: string, messages: any[]): Promise<ChatSession | undefined> {
    const result = await this.chatSessions.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { messages } },
      { returnDocument: 'after' }
    );
    return result ? this.convertToDocument(result) : undefined;
  }

  async createPeerReview(insertReview: InsertPeerReview): Promise<PeerReview> {
    const review = { 
      ...insertReview,
      helpful: insertReview.helpful || false,
      createdAt: new Date()
    };
    const result = await this.peerReviews.insertOne(review);
    return this.convertToDocument({ ...review, _id: result.insertedId });
  }

  async getPeerReviewsForTarget(targetId: string): Promise<PeerReview[]> {
    const reviews = await this.peerReviews.find({ targetId }).toArray();
    return reviews.map(review => this.convertToDocument(review));
  }

  async getPendingReviews(limit: number = 10): Promise<(WritingSample | VoiceAnalysis)[]> {
    const writingSamples = await this.writingSamples.find({}).limit(limit).toArray();
    const voiceAnalyses = await this.voiceAnalysis.find({}).limit(limit).toArray();
    const combined = [...writingSamples, ...voiceAnalyses].slice(0, limit);
    return combined.map(item => this.convertToDocument(item));
  }

  async createAchievement(insertAchievement: InsertAchievement): Promise<Achievement> {
    const achievement = { 
      ...insertAchievement,
      earnedAt: new Date()
    };
    const result = await this.achievements.insertOne(achievement);
    return this.convertToDocument({ ...achievement, _id: result.insertedId });
  }

  async getUserAchievements(userId: string): Promise<Achievement[]> {
    const achievements = await this.achievements.find({ userId }).toArray();
    return achievements.map(achievement => this.convertToDocument(achievement));
  }
}

// Initialize MongoDB connection
const MONGODB_URI = "mongodb+srv://ozod:1234ozod@cluster0.51dlocb.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
export const storage = new MongoStorage(MONGODB_URI);
