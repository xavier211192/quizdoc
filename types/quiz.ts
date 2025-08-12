export interface Question {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  topic: string;
  explanation?: string;
}

export interface QuizResult {
  score: number;
  totalQuestions: number;
  percentage: number;
  weakTopics: string[];
  correctAnswers: number[];
  userAnswers: number[];
}

export interface QuizState {
  questions: Question[];
  currentQuestionIndex: number;
  userAnswers: number[];
  showResults: boolean;
  quizStarted: boolean;
}