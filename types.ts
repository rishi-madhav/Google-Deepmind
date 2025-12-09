export enum Sender {
  USER = 'user',
  BOT = 'bot'
}

export enum Severity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  EMERGENCY = 'emergency'
}

export type DoctorPersona = 'female' | 'male' | 'neutral';

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: number;
  image?: string; // Base64 string
}

export interface MedicalReport {
  summary: string;
  potentialConditions: string[];
  severity: Severity;
  recommendations: string[];
  disclaimer: string;
}

export interface Consultation {
  id: string;
  date: string; // ISO string
  messages: Message[];
  report?: MedicalReport;
}

export interface ChatResponse {
  text: string;
  isEmergency: boolean;
}

export type Language = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr' | 'gu' | 'kn' | 'ml' | 'pa';