export interface Question {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface QuizResult {
  score: number;
  total: number;
  percentage: number;
  weakTopics: string[];
  answers: { questionId: string; correct: boolean; topic: string }[];
}

export interface StudyMaterial {
  content: string;
  preview: string;
  filename: string;
  length: number;
}

export interface LoadContentResponse {
  studyNotes: StudyMaterial;
  sampleQuestions: StudyMaterial;
  topicDistribution: StudyMaterial;
  success: boolean;
  error?: string;
}