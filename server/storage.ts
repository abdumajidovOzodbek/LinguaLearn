import { MongoClient, Db, ObjectId } from 'mongodb';
import bcrypt from 'bcrypt';
import { insertUserSchema, insertWritingSampleSchema, insertVoiceAnalysisSchema, insertChatSessionSchema } from '@shared/schema';

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  level: number;
  streak: number;
  totalPoints: number;
  weeklyGoal: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  content: string;
  duration: number;
  tags: string[];
  createdAt: Date;
}

export interface WritingSample {
  id: string;
  userId: string;
  content: string;
  prompt: string | null;
  aiFeedback: any;
  grammarScore: number;
  wordCount: number;
  createdAt: Date;
}

export interface VoiceAnalysis {
  id: string;
  userId: string;
  transcript: string;
  pronunciationScore: number;
  fluencyScore: number;
  feedback: string;
  audioUrl: string | null;
  createdAt: Date;
}

export interface ChatSession {
  id: string;
  userId: string;
  messages: any[];
  context: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PeerReview {
  id: string;
  reviewerId: string;
  targetId: string;
  targetType: string;
  rating: number;
  comments: string;
  helpful: boolean;
  createdAt: Date;
}

class MongoStorage {
  private client: MongoClient;
  private db: Db | null = null;

  get database() {
    return this.db;
  }

  constructor(uri: string) {
    this.client = new MongoClient(uri);
    this.connect();
  }

  async connect() {
    try {
      await this.client.connect();
      this.db = this.client.db('lingua-ai');
      console.log('Connected to MongoDB');

      // Initialize with sample data if collections are empty
      await this.initializeSampleData();
    } catch (error) {
      console.error('MongoDB connection error:', error);
    }
  }

  private async initializeSampleData() {
    if (!this.db) return;

    // Check if lessons collection is empty and add sample lessons
    const lessonsCount = await this.db.collection('lessons').countDocuments();
    if (lessonsCount === 0) {
      const sampleLessons = [
        {
          _id: new ObjectId(),
          title: "Past Tense Mastery",
          description: "Learn regular and irregular past tense forms with interactive exercises",
          category: "grammar",
          difficulty: "intermediate",
          content: `# Past Tense Mastery

## Educational Video
<iframe width="560" height="315" src="https://www.youtube.com/embed/8LVOjJ7wA1Q" title="Past Tense - English Grammar Lesson" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>

## Learning Objectives
- Master regular and irregular past tense forms
- Understand when to use past tense
- Practice with real-world examples

## Regular Past Tense
Regular verbs form the past tense by adding -ed to the base form:
- walk → walked
- play → played
- study → studied

## Irregular Past Tense
Irregular verbs have unique past tense forms:
- go → went
- eat → ate
- see → saw
- buy → bought

## Practice Exercises
1. Convert these verbs to past tense: run, swim, write, dance
2. Complete the sentences with correct past tense forms
3. Identify regular vs irregular verbs in context

## Common Mistakes to Avoid
- Don't add -ed to irregular verbs
- Remember spelling changes (study → studied)
- Use past tense consistently in narratives`,
          duration: 20,
          tags: ["grammar", "past-tense", "verbs"],
          createdAt: new Date()
        },
        {
          _id: new ObjectId(),
          title: "Business Email Writing",
          description: "Professional communication skills for workplace success",
          category: "writing",
          difficulty: "advanced",
          content: `# Business Email Writing

## Educational Video
<iframe width="560" height="315" src="https://www.youtube.com/embed/DJdNhCTy3zs" title="Business Email Writing: How to Write Professional Emails" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>

## Professional Email Structure
Learn to write clear, concise, and professional emails that get results.

## Email Components
1. **Subject Line**: Clear and specific
2. **Greeting**: Professional salutation
3. **Body**: Main message with clear purpose
4. **Closing**: Professional sign-off
5. **Signature**: Contact information

## Best Practices
- Keep it concise and to the point
- Use professional language
- Proofread before sending
- Include clear call-to-action
- Use proper formatting

## Common Email Types
- Request emails
- Meeting invitations
- Follow-up messages
- Complaint resolution
- Thank you notes

## Templates and Examples
We'll practice with real business scenarios and templates you can use immediately.`,
          duration: 30,
          tags: ["business", "email", "professional"],
          createdAt: new Date()
        },
        {
          _id: new ObjectId(),
          title: "Pronunciation Fundamentals",
          description: "Master English sounds and improve your accent",
          category: "speaking",
          difficulty: "beginner",
          content: `# Pronunciation Fundamentals

## Educational Video
<iframe width="560" height="315" src="https://www.youtube.com/embed/dfoRdKuSZ5E" title="English Pronunciation Training | Improve Your Accent & Speak Clearly" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>

## Sound System Overview
English has 44 distinct sounds (phonemes) that combine to form words.

## Vowel Sounds
- Short vowels: /ɪ/, /e/, /æ/, /ʌ/, /ɒ/
- Long vowels: /iː/, /ɑː/, /ɔː/, /uː/, /ɜː/
- Diphthongs: /eɪ/, /aɪ/, /ɔɪ/, /aʊ/, /əʊ/

## Consonant Sounds
- Stops: /p/, /b/, /t/, /d/, /k/, /g/
- Fricatives: /f/, /v/, /θ/, /ð/, /s/, /z/
- Nasals: /m/, /n/, /ŋ/

## Practice Techniques
1. Listen and repeat exercises
2. Minimal pair practice
3. Recording and playback
4. Tongue twisters
5. Shadowing native speakers

## Common Pronunciation Challenges
- Th sounds (/θ/ and /ð/)
- R and L distinction
- Word stress patterns
- Sentence rhythm and intonation`,
          duration: 25,
          tags: ["pronunciation", "speaking", "accent"],
          createdAt: new Date()
        }
      ];

      await this.db.collection('lessons').insertMany(sampleLessons);
    }

    // Add sample writing samples for community reviews
    const writingSamplesCount = await this.db.collection('writingSamples').countDocuments();
    if (writingSamplesCount === 0) {
      const sampleWritings = [
        {
          _id: new ObjectId(),
          userId: "sample-user-1",
          content: "Climate change is one of the most pressing issues of our time. Rising temperatures and extreme weather patterns affect millions of people worldwide.",
          prompt: "Write about environmental issues",
          aiFeedback: { score: 85, suggestions: [] },
          grammarScore: 85,
          wordCount: 25,
          createdAt: new Date()
        },
        {
          _id: new ObjectId(),
          userId: "sample-user-2", 
          content: "Technology has revolutionized the way we communicate. Social media platforms connect people across the globe instantly.",
          prompt: "Discuss the impact of technology",
          aiFeedback: { score: 90, suggestions: [] },
          grammarScore: 90,
          wordCount: 20,
          createdAt: new Date()
        }
      ];

      await this.db.collection('writingSamples').insertMany(sampleWritings);
    }

    // Add sample voice analyses
    const voiceAnalysesCount = await this.db.collection('voiceAnalyses').countDocuments();
    if (voiceAnalysesCount === 0) {
      const sampleVoices = [
        {
          _id: new ObjectId(),
          userId: "sample-user-3",
          transcript: "The weather today is beautiful",
          pronunciationScore: 82,
          fluencyScore: 78,
          feedback: "Good pronunciation overall, work on word stress",
          audioUrl: null,
          createdAt: new Date()
        }
      ];

      await this.db.collection('voiceAnalyses').insertMany(sampleVoices);
    }
  }

  // User methods
  async createUser(userData: any): Promise<User> {
    if (!this.db) throw new Error('Database not connected');

    const hashedPassword = await bcrypt.hash(userData.password, 12);
    const user = {
      _id: new ObjectId(),
      username: userData.username,
      email: userData.email,
      password: hashedPassword,
      level: 1,
      streak: 0,
      totalPoints: 0,
      weeklyGoal: 5,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await this.db.collection('users').insertOne(user);
    return {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      password: user.password,
      level: user.level,
      streak: user.streak,
      totalPoints: user.totalPoints,
      weeklyGoal: user.weeklyGoal,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  async getUserByEmail(email: string): Promise<User | null> {
    if (!this.db) throw new Error('Database not connected');

    const user = await this.db.collection('users').findOne({ email });
    if (!user) return null;

    return {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      password: user.password,
      level: user.level || 1,
      streak: user.streak || 0,
      totalPoints: user.totalPoints || 0,
      weeklyGoal: user.weeklyGoal || 5,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  async getUser(id: string): Promise<User | null> {
    if (!this.db) throw new Error('Database not connected');

    const user = await this.db.collection('users').findOne({ _id: new ObjectId(id) });
    if (!user) return null;

    return {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      password: user.password,
      level: user.level || 1,
      streak: user.streak || 0,
      totalPoints: user.totalPoints || 0,
      weeklyGoal: user.weeklyGoal || 5,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    if (!this.db) throw new Error('Database not connected');

    const result = await this.db.collection('users').findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...updates, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    if (!result) return null;

    return {
      id: result._id.toString(),
      username: result.username,
      email: result.email,
      password: result.password,
      level: result.level,
      streak: result.streak,
      totalPoints: result.totalPoints,
      weeklyGoal: result.weeklyGoal,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt
    };
  }

  // Lesson methods
  async getAllLessons(): Promise<Lesson[]> {
    if (!this.db) throw new Error('Database not connected');

    const lessons = await this.db.collection('lessons').find().toArray();
    return lessons.map(lesson => ({
      id: lesson._id.toString(),
      title: lesson.title,
      description: lesson.description,
      category: lesson.category,
      difficulty: lesson.difficulty,
      content: lesson.content,
      duration: lesson.duration,
      tags: lesson.tags || [],
      createdAt: lesson.createdAt
    }));
  }

  async getLessonsByCategory(category: string): Promise<Lesson[]> {
    if (!this.db) throw new Error('Database not connected');

    const lessons = await this.db.collection('lessons').find({ category }).toArray();
    return lessons.map(lesson => ({
      id: lesson._id.toString(),
      title: lesson.title,
      description: lesson.description,
      category: lesson.category,
      difficulty: lesson.difficulty,
      content: lesson.content,
      duration: lesson.duration,
      tags: lesson.tags || [],
      createdAt: lesson.createdAt
    }));
  }

  // Writing methods
  async createWritingSample(data: any): Promise<WritingSample> {
    if (!this.db) throw new Error('Database not connected');

    const sample = {
      _id: new ObjectId(),
      userId: data.userId,
      content: data.content,
      prompt: data.prompt,
      aiFeedback: data.aiFeedback,
      grammarScore: data.grammarScore,
      wordCount: data.wordCount,
      createdAt: new Date()
    };

    await this.db.collection('writingSamples').insertOne(sample);

    // Award XP points for writing completion
    await this.updateUserPoints(data.userId, 25);

    return {
      id: sample._id.toString(),
      userId: sample.userId,
      content: sample.content,
      prompt: sample.prompt,
      aiFeedback: sample.aiFeedback,
      grammarScore: sample.grammarScore,
      wordCount: sample.wordCount,
      createdAt: sample.createdAt
    };
  }

  async getUserWritingSamples(userId: string): Promise<WritingSample[]> {
    if (!this.db) throw new Error('Database not connected');

    const samples = await this.db.collection('writingSamples').find({ userId }).sort({ createdAt: -1 }).toArray();
    return samples.map(sample => ({
      id: sample._id.toString(),
      userId: sample.userId,
      content: sample.content,
      prompt: sample.prompt,
      aiFeedback: sample.aiFeedback,
      grammarScore: sample.grammarScore,
      wordCount: sample.wordCount,
      createdAt: sample.createdAt
    }));
  }

  // Voice analysis methods
  async createVoiceAnalysis(data: any): Promise<VoiceAnalysis> {
    if (!this.db) throw new Error('Database not connected');

    const analysis = {
      _id: new ObjectId(),
      userId: data.userId,
      transcript: data.transcript,
      pronunciationScore: data.pronunciationScore,
      fluencyScore: data.fluencyScore,
      feedback: data.feedback,
      audioUrl: data.audioUrl,
      createdAt: new Date()
    };

    await this.db.collection('voiceAnalyses').insertOne(analysis);

    // Award XP points for speaking completion
    await this.updateUserPoints(data.userId, 30);

    return {
      id: analysis._id.toString(),
      userId: analysis.userId,
      transcript: analysis.transcript,
      pronunciationScore: analysis.pronunciationScore,
      fluencyScore: analysis.fluencyScore,
      feedback: analysis.feedback,
      audioUrl: analysis.audioUrl,
      createdAt: analysis.createdAt
    };
  }

  async getUserVoiceAnalysis(userId: string): Promise<VoiceAnalysis[]> {
    if (!this.db) throw new Error('Database not connected');

    const analyses = await this.db.collection('voiceAnalyses').find({ userId }).sort({ createdAt: -1 }).toArray();
    return analyses.map(analysis => ({
      id: analysis._id.toString(),
      userId: analysis.userId,
      transcript: analysis.transcript,
      pronunciationScore: analysis.pronunciationScore,
      fluencyScore: analysis.fluencyScore,
      feedback: analysis.feedback,
      audioUrl: analysis.audioUrl,
      createdAt: analysis.createdAt
    }));
  }

  // Chat methods
  async createChatSession(data: any): Promise<ChatSession> {
    if (!this.db) throw new Error('Database not connected');

    const session = {
      _id: new ObjectId(),
      userId: data.userId,
      messages: data.messages,
      context: data.context,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await this.db.collection('chatSessions').insertOne(session);

    // Award XP points for chat interaction (smaller amount)
    await this.updateUserPoints(data.userId, 10);

    return {
      id: session._id.toString(),
      userId: session.userId,
      messages: session.messages,
      context: session.context,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt
    };
  }

  async updateChatSession(id: string, messages: any[]): Promise<ChatSession | null> {
    if (!this.db) throw new Error('Database not connected');

    const result = await this.db.collection('chatSessions').findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { messages, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    if (!result) return null;

    return {
      id: result._id.toString(),
      userId: result.userId,
      messages: result.messages,
      context: result.context,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt
    };
  }

  async getUserChatSessions(userId: string): Promise<ChatSession[]> {
    if (!this.db) throw new Error('Database not connected');

    const sessions = await this.db.collection('chatSessions').find({ userId }).sort({ updatedAt: -1 }).toArray();
    return sessions.map(session => ({
      id: session._id.toString(),
      userId: session.userId,
      messages: session.messages,
      context: session.context,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt
    }));
  }

  // Community/Peer review methods
  async getPendingReviews(limit: number = 10): Promise<any[]> {
    if (!this.db) throw new Error('Database not connected');

    // Get recent writing samples with user information
    const writingSamples = await this.db.collection('writingSamples')
      .aggregate([
        { $sort: { createdAt: -1 } },
        { $limit: Math.floor(limit / 2) },
        {
          $addFields: {
            userObjectId: {
              $cond: {
                if: { $type: "$userId" },
                then: { 
                  $cond: {
                    if: { $eq: [{ $type: "$userId" }, "objectId"] },
                    then: "$userId",
                    else: { $toObjectId: "$userId" }
                  }
                },
                else: null
              }
            }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'userObjectId',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } }
      ]).toArray();

    // Get recent voice analyses with user information
    const voiceAnalyses = await this.db.collection('voiceAnalyses')
      .aggregate([
        { $sort: { createdAt: -1 } },
        { $limit: Math.floor(limit / 2) },
        {
          $addFields: {
            userObjectId: {
              $cond: {
                if: { $type: "$userId" },
                then: { 
                  $cond: {
                    if: { $eq: [{ $type: "$userId" }, "objectId"] },
                    then: "$userId",
                    else: { $toObjectId: "$userId" }
                  }
                },
                else: null
              }
            }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: 'userObjectId',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } }
      ]).toArray();

    const reviews = [
      ...writingSamples.map(sample => ({
        id: sample._id.toString(),
        userId: sample.userId,
        content: sample.content,
        type: 'writing',
        createdAt: sample.createdAt,
        username: sample.user?.username || 'Anonymous User'
      })),
      ...voiceAnalyses.map(analysis => ({
        id: analysis._id.toString(),
        userId: analysis.userId,
        transcript: analysis.transcript,
        type: 'speaking',
        createdAt: analysis.createdAt,
        username: analysis.user?.username || 'Anonymous User'
      }))
    ];

    return reviews.slice(0, limit);
  }

  async createPeerReview(data: any): Promise<PeerReview> {
    if (!this.db) throw new Error('Database not connected');

    const review = {
      _id: new ObjectId(),
      reviewerId: data.reviewerId,
      targetId: data.targetId,
      targetType: data.targetType,
      rating: data.rating,
      comments: data.comments,
      helpful: data.helpful || false,
      createdAt: new Date()
    };

    await this.db.collection('peerReviews').insertOne(review);
    return {
      id: review._id.toString(),
      reviewerId: review.reviewerId,
      targetId: review.targetId,
      targetType: review.targetType,
      rating: review.rating,
      comments: review.comments,
      helpful: review.helpful,
      createdAt: review.createdAt
    };
  }

  // Progress and achievements
  async getUserProgress(userId: string): Promise<any> {
    if (!this.db) throw new Error('Database not connected');

    const writingSamples = await this.db.collection('writingSamples').countDocuments({ userId });
    const voiceAnalyses = await this.db.collection('voiceAnalyses').countDocuments({ userId });
    const chatSessions = await this.db.collection('chatSessions').countDocuments({ userId });

    return {
      totalLessons: writingSamples + voiceAnalyses + chatSessions,
      completedLessons: writingSamples + voiceAnalyses,
      writingPractices: writingSamples,
      speakingPractices: voiceAnalyses,
      chatSessions,
      streak: 0,
      weeklyGoal: 5
    };
  }

  async getUserAchievements(userId: string): Promise<any[]> {
    if (!this.db) throw new Error('Database not connected');

    const [writingCount, speakingCount, chatCount, reviewCount] = await Promise.all([
      this.getUserWritingSampleCount(userId),
      this.getUserVoiceAnalysisCount(userId),
      this.getUserChatSessionCount(userId),
      this.getUserPeerReviewCount(userId)
    ]);

    const achievements = [];

    if (writingCount >= 1) {
      achievements.push({
        id: 'first-writing',
        type: 'writing',
        title: 'First Steps',
        description: 'Completed your first writing practice',
        icon: 'star',
        earnedAt: new Date().toISOString()
      });
    }

    if (speakingCount >= 1) {
      achievements.push({
        id: 'first-speaking',
        type: 'speaking',
        title: 'Breaking the Ice',
        description: 'Completed your first speaking practice',
        icon: 'medal',
        earnedAt: new Date().toISOString()
      });
    }

    if (writingCount >= 5) {
      achievements.push({
        id: 'grammar-master',
        type: 'writing',
        title: 'Grammar Master',
        description: 'Completed 5 writing exercises',
        icon: 'star',
        earnedAt: new Date().toISOString()
      });
    }

    if (speakingCount >= 7) {
      achievements.push({
        id: 'speaking-streak',
        type: 'speaking',
        title: 'Speaking Streak',
        description: '7 days of speaking practice',
        icon: 'flame',
        earnedAt: new Date().toISOString()
      });
    }

    if (reviewCount >= 10) {
      achievements.push({
        id: 'community-helper',
        type: 'community',
        title: 'Community Helper',
        description: 'Helped 10 peers with reviews',
        icon: 'heart',
        earnedAt: new Date().toISOString()
      });
    }

    return achievements;
  }

  // Count methods for dashboard stats
  async getUserVoiceAnalysisCount(userId: string): Promise<number> {
    if (!this.db) throw new Error('Database not connected');
    return await this.db.collection('voiceAnalyses').countDocuments({ userId });
  }

  async getUserWritingSampleCount(userId: string): Promise<number> {
    if (!this.db) throw new Error('Database not connected');
    return await this.db.collection('writingSamples').countDocuments({ userId });
  }

  async getUserChatSessionCount(userId: string): Promise<number> {
    if (!this.db) throw new Error('Database not connected');
    return await this.db.collection('chatSessions').countDocuments({ userId });
  }

  async getUserPeerReviewCount(userId: string): Promise<number> {
    if (!this.db) throw new Error('Database not connected');
    return await this.db.collection('peerReviews').countDocuments({ reviewerId: userId });
  }

  // XP and leveling methods
  async updateUserPoints(userId: string, points: number): Promise<void> {
    if (!this.db) throw new Error('Database not connected');

    const user = await this.getUser(userId);
    if (!user) return;

    const newTotalPoints = user.totalPoints + points;
    const newLevel = Math.floor(newTotalPoints / 5000) + 1; // Level up every 5000 XP

    await this.db.collection('users').updateOne(
      { _id: new ObjectId(userId) },
      { 
        $set: { 
          totalPoints: newTotalPoints,
          level: newLevel,
          updatedAt: new Date()
        }
      }
    );
  }
}

const MONGODB_URI = "mongodb+srv://ozod:1234ozod@cluster0.51dlocb.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
export const storage = new MongoStorage(MONGODB_URI);