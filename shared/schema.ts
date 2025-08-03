
import { z } from "zod";
import { ObjectId } from "mongodb";

// MongoDB document interfaces
export interface User {
  _id?: ObjectId;
  id?: string;
  username: string;
  email: string;
  password: string;
  level: number;
  streak: number;
  totalPoints: number;
  weeklyGoal: number;
  createdAt: Date;
}

export interface Lesson {
  _id?: ObjectId;
  id?: string;
  title: string;
  content: string;
  difficulty: string; // beginner, intermediate, advanced
  category: string; // grammar, pronunciation, vocabulary
  duration: number; // in minutes
  rating: number;
}

export interface UserProgress {
  _id?: ObjectId;
  id?: string;
  userId: string;
  lessonId: string;
  score?: number;
  timeSpent?: number; // in seconds
  completed: boolean;
  completedAt?: Date;
}

export interface VoiceAnalysis {
  _id?: ObjectId;
  id?: string;
  userId: string;
  transcript?: string;
  pronunciationScore?: number;
  fluencyScore?: number;
  feedback?: string;
  audioUrl?: string;
  createdAt: Date;
}

export interface WritingSample {
  _id?: ObjectId;
  id?: string;
  userId: string;
  content: string;
  prompt?: string;
  aiFeedback?: any;
  grammarScore?: number;
  wordCount?: number;
  createdAt: Date;
}

export interface ChatSession {
  _id?: ObjectId;
  id?: string;
  userId: string;
  messages: any[]; // array of {sender, content, timestamp}
  context?: string; // conversation context/topic
  createdAt: Date;
}

export interface PeerReview {
  _id?: ObjectId;
  id?: string;
  reviewerId: string;
  targetId: string; // ID of writing sample or voice analysis
  targetType: string; // 'writing' or 'speaking'
  rating?: number;
  comments?: string;
  helpful: boolean;
  createdAt: Date;
}

export interface Achievement {
  _id?: ObjectId;
  id?: string;
  userId: string;
  type: string; // streak, grammar_master, community_helper, etc.
  title: string;
  description?: string;
  icon?: string;
  earnedAt: Date;
}

// Zod schemas for validation
export const insertUserSchema = z.object({
  username: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  level: z.number().default(1),
  streak: z.number().default(0),
  totalPoints: z.number().default(0),
  weeklyGoal: z.number().default(7),
});

export const insertLessonSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  difficulty: z.string(),
  category: z.string(),
  duration: z.number(),
  rating: z.number().default(0),
});

export const insertUserProgressSchema = z.object({
  userId: z.string(),
  lessonId: z.string(),
  score: z.number().optional(),
  timeSpent: z.number().optional(),
  completed: z.boolean().default(false),
});

export const insertVoiceAnalysisSchema = z.object({
  userId: z.string(),
  transcript: z.string().optional(),
  pronunciationScore: z.number().optional(),
  fluencyScore: z.number().optional(),
  feedback: z.string().optional(),
  audioUrl: z.string().optional(),
});

export const insertWritingSampleSchema = z.object({
  userId: z.string(),
  content: z.string(),
  prompt: z.string().optional(),
  aiFeedback: z.any().optional(),
  grammarScore: z.number().optional(),
  wordCount: z.number().optional(),
});

export const insertChatSessionSchema = z.object({
  userId: z.string(),
  messages: z.array(z.any()),
  context: z.string().optional(),
});

export const insertPeerReviewSchema = z.object({
  reviewerId: z.string(),
  targetId: z.string(),
  targetType: z.string(),
  rating: z.number().optional(),
  comments: z.string().optional(),
  helpful: z.boolean().default(false),
});

export const insertAchievementSchema = z.object({
  userId: z.string(),
  type: z.string(),
  title: z.string(),
  description: z.string().optional(),
  icon: z.string().optional(),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertLesson = z.infer<typeof insertLessonSchema>;
export type InsertUserProgress = z.infer<typeof insertUserProgressSchema>;
export type InsertVoiceAnalysis = z.infer<typeof insertVoiceAnalysisSchema>;
export type InsertWritingSample = z.infer<typeof insertWritingSampleSchema>;
export type InsertChatSession = z.infer<typeof insertChatSessionSchema>;
export type InsertPeerReview = z.infer<typeof insertPeerReviewSchema>;
export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
