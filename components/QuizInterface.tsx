'use client';

import React, { useState } from 'react';
import { Question, QuizResult } from '../lib/types';

interface QuizInterfaceProps {
  questions: Question[];
  onComplete: (result: QuizResult) => void;
}

export default function QuizInterface({ questions, onComplete }: QuizInterfaceProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<{ questionId: string; answer: number; correct: boolean; topic: string }[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const handleAnswer = (selectedAnswerIndex: number) => {
    if (showFeedback) return; // Prevent multiple clicks
    
    setSelectedAnswer(selectedAnswerIndex);
    setShowFeedback(true);
    
    const question = questions[currentQuestion];
    const isCorrect = selectedAnswerIndex === question.correct;
    
    const newAnswer = {
      questionId: question.id,
      answer: selectedAnswerIndex,
      correct: isCorrect,
      topic: question.topic
    };
    
    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);
  };

  const handleNextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
    } else {
      // Quiz complete, calculate results
      const score = answers.filter(a => a.correct).length + (selectedAnswer === questions[currentQuestion].correct ? 1 : 0);
      const total = questions.length;
      const percentage = Math.round((score / total) * 100);
      const weakTopics = [...new Set([...answers, {
        questionId: questions[currentQuestion].id,
        answer: selectedAnswer!,
        correct: selectedAnswer === questions[currentQuestion].correct,
        topic: questions[currentQuestion].topic
      }].filter(a => !a.correct).map(a => a.topic))];
      
      const result: QuizResult = {
        score,
        total,
        percentage,
        weakTopics,
        answers: [...answers, {
          questionId: questions[currentQuestion].id,
          correct: selectedAnswer === questions[currentQuestion].correct,
          topic: questions[currentQuestion].topic
        }].map(a => ({
          questionId: a.questionId,
          correct: a.correct,
          topic: a.topic
        }))
      };
      
      onComplete(result);
    }
  };

  const question = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-600">
              Question {currentQuestion + 1} of {questions.length}
            </span>
            <span className="text-sm font-medium text-gray-600">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        <h2 className="text-xl font-bold text-gray-800 mb-6">{question.question}</h2>
        
        <div className="space-y-3">
          {question.options.map((option, index) => {
            let buttonClass = "w-full p-4 text-left border-2 rounded-lg transition-colors ";
            let circleClass = "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium mr-3 ";
            
            if (showFeedback) {
              if (index === question.correct) {
                // Correct answer
                buttonClass += "border-green-500 bg-green-50 ";
                circleClass += "bg-green-500 text-white ";
              } else if (index === selectedAnswer) {
                // User's wrong answer
                buttonClass += "border-red-500 bg-red-50 ";
                circleClass += "bg-red-500 text-white ";
              } else {
                // Other options
                buttonClass += "border-gray-200 bg-gray-50 ";
                circleClass += "bg-gray-300 text-gray-700 ";
              }
            } else {
              // Normal state
              buttonClass += "border-gray-200 hover:border-blue-400 hover:bg-blue-50 group ";
              circleClass += "bg-gray-300 group-hover:bg-blue-500 text-gray-700 group-hover:text-white ";
            }
            
            return (
              <button
                key={index}
                onClick={() => handleAnswer(index)}
                disabled={showFeedback}
                className={buttonClass}
              >
                <div className="flex items-center">
                  <span className={circleClass}>
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className={showFeedback && index === question.correct ? "text-green-800 font-medium" : 
                                   showFeedback && index === selectedAnswer ? "text-red-800" : "text-gray-800"}>
                    {option}
                  </span>
                  {showFeedback && index === question.correct && (
                    <span className="ml-2 text-green-600 font-bold">✓</span>
                  )}
                  {showFeedback && index === selectedAnswer && index !== question.correct && (
                    <span className="ml-2 text-red-600 font-bold">✗</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Feedback Section */}
        {showFeedback && (
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="mb-3">
              {selectedAnswer === question.correct ? (
                <div className="flex items-center text-green-700">
                  <span className="text-2xl mr-2">🎉</span>
                  <span className="font-semibold">Correct!</span>
                </div>
              ) : (
                <div className="flex items-center text-red-700">
                  <span className="text-2xl mr-2">❌</span>
                  <span className="font-semibold">Incorrect. The correct answer is {String.fromCharCode(65 + question.correct)}.</span>
                </div>
              )}
            </div>
            
            <div className="mb-4">
              <h4 className="font-semibold text-gray-800 mb-2">Explanation:</h4>
              <p className="text-gray-700 text-sm leading-relaxed">{question.explanation}</p>
            </div>
            
            <button
              onClick={handleNextQuestion}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
            >
              {currentQuestion < questions.length - 1 ? 'Next Question' : 'Complete Quiz'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}