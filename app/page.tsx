'use client';

import { useState } from 'react';
import { QuizResult, LoadContentResponse, StudyMaterial, Question } from '@/lib/types';
import QuizInterface from '@/components/QuizInterface';
import { Brain, FileText, BookOpen, CheckCircle, AlertCircle, Loader2, Sparkles } from 'lucide-react';

export default function HomePage() {
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [studyNotes, setStudyNotes] = useState<StudyMaterial | null>(null);
  const [sampleQuestions, setSampleQuestions] = useState<StudyMaterial | null>(null);
  const [topicDistribution, setTopicDistribution] = useState<StudyMaterial | null>(null);
  const [contentLoaded, setContentLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentQuiz, setCurrentQuiz] = useState<Question[] | null>(null);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [numQuestions, setNumQuestions] = useState(5);

  const handleQuizComplete = (result: QuizResult) => {
    setQuizResult(result);
    setShowQuiz(false);
  };

  const startQuiz = () => {
    if (currentQuiz) {
      setQuizResult(null);
      setShowQuiz(true);
    }
  };

  const generateAIQuiz = async (focusTopics: string[] = []) => {
    setGeneratingQuiz(true);
    setError(null);
    
    try {
      // Create AbortController for timeout (longer for more questions)
      const controller = new AbortController();
      const timeoutMs = Math.max(30000, numQuestions * 2000); // Base 30s + 2s per question
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          numQuestions,
          focusTopics
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setCurrentQuiz(data.quiz.questions);
        setError(null);
        // Clear previous results and start the new quiz
        setQuizResult(null);
        setShowQuiz(true);
      } else {
        setError(data.error || 'Failed to generate AI quiz');
      }
    } catch (err) {
      if (err instanceof Error) {
        if (err.name === 'AbortError') {
          setError('Quiz generation timed out. Please try again with fewer questions or different topics.');
        } else {
          setError(err.message || 'Failed to connect to AI service. Please try again.');
        }
      } else {
        setError('Failed to connect to AI service. Please try again.');
      }
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleFocusedQuiz = (topics: string[]) => {
    generateAIQuiz(topics);
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600';
    if (percentage >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Topic weightage mapping for certification focus
  const getTopicWeightage = (topic: string): number => {
    const weightageMap: Record<string, number> = {
      'Data Processing': 30,
      'Databricks Tooling': 20,
      'Data Modeling': 20,
      'Security and Governance': 10,
      'Monitoring and Logging': 10,
      'Testing and Deployment': 10,
      // Common topic variations
      'Delta Lake': 20,
      'Spark': 30,
      'Structured Streaming': 30,
      'Auto Loader': 30,
      'Medallion Architecture': 20,
      'ETL': 30,
      'Performance': 30
    };
    
    // Find best match for topic
    for (const [key, weight] of Object.entries(weightageMap)) {
      if (topic.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(topic.toLowerCase())) {
        return weight;
      }
    }
    return 15; // Default for unmatched topics
  };

  const getPriorityTopics = (weakTopics: string[]) => {
    return weakTopics
      .map(topic => ({ topic, weight: getTopicWeightage(topic) }))
      .sort((a, b) => b.weight - a.weight);
  };

  const loadStudyMaterials = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/load-content');
      const data: LoadContentResponse = await response.json();
      
      if (data.success) {
        setStudyNotes(data.studyNotes);
        setSampleQuestions(data.sampleQuestions);
        setTopicDistribution(data.topicDistribution);
        setContentLoaded(true);
      } else {
        setError(data.error || 'Failed to load study materials');
      }
    } catch (err) {
      setError('Failed to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            🧠 Databricks Quiz Coach
          </h1>
          <p className="text-lg text-gray-600">
            AI-Generated Quizzes from Your Study Materials
          </p>
        </div>

        {/* Start Screen */}
        {!showQuiz && !quizResult && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="text-center">
              <Brain className="mx-auto h-16 w-16 text-blue-500 mb-6" />
              
              {/* Feature Cards */}
              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <div className="p-4">
                  <div className="text-2xl mb-3">📚</div>
                  <h3 className="text-lg font-semibold mb-2">Expert Questions</h3>
                  <p className="text-gray-600 text-sm">Curated questions covering key Databricks concepts and best practices</p>
                </div>
                
                <div className="p-4">
                  <div className="text-2xl mb-3">⚡</div>
                  <h3 className="text-lg font-semibold mb-2">Instant Feedback</h3>
                  <p className="text-gray-600 text-sm">Get immediate explanations for each answer to reinforce your learning</p>
                </div>
                
                <div className="p-4">
                  <div className="text-2xl mb-3">📊</div>
                  <h3 className="text-lg font-semibold mb-2">Progress Tracking</h3>
                  <p className="text-gray-600 text-sm">Track your progress and identify areas that need more attention</p>
                </div>
              </div>

              {/* Study Materials Section */}
              {!contentLoaded && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
                  <h3 className="text-xl font-semibold mb-3 text-blue-800">📚 Load Your Study Materials</h3>
                  <p className="text-blue-700 mb-4">
                    Load your personal study notes to create custom quizzes tailored to your materials.
                  </p>
                  
                  {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center text-red-700">
                        <AlertCircle className="mr-2" size={16} />
                        <span className="text-sm">{error}</span>
                      </div>
                    </div>
                  )}
                  
                  <button
                    onClick={loadStudyMaterials}
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin mr-2" size={16} />
                        Loading Materials...
                      </>
                    ) : (
                      <>
                        <FileText className="mr-2" size={16} />
                        Load Study Materials
                      </>
                    )}
                  </button>
                  
                  <p className="text-xs text-blue-600 mt-2">
                    Make sure databricks-notes.docx is in the data/ folder
                  </p>
                </div>
              )}

              {/* Loaded Materials Display */}
              {contentLoaded && studyNotes && sampleQuestions && topicDistribution && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-8">
                  <h3 className="text-xl font-semibold mb-4 text-green-800 flex items-center">
                    <CheckCircle className="mr-2" size={20} />
                    Study Materials Loaded Successfully
                  </h3>
                  
                  <div className="grid md:grid-cols-1 gap-4 mb-4">
                    <div className="bg-white rounded-lg p-4 border border-green-200">
                      <div className="flex items-center mb-2">
                        <FileText className="mr-2 text-blue-600" size={16} />
                        <span className="font-medium text-sm">{studyNotes.filename}</span>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{studyNotes.length.toLocaleString()} characters</p>
                      <p className="text-xs text-gray-700 bg-gray-50 p-2 rounded">{studyNotes.preview}</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-white rounded-lg p-4 border border-green-200">
                      <div className="flex items-center mb-2">
                        <Brain className="mr-2 text-purple-600" size={16} />
                        <span className="font-medium text-sm">{sampleQuestions.filename}</span>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">Sample certification questions for AI style guidance</p>
                      <p className="text-xs text-gray-700 bg-gray-50 p-2 rounded">{sampleQuestions.preview}</p>
                    </div>
                    
                    <div className="bg-white rounded-lg p-4 border border-green-200">
                      <div className="flex items-center mb-2">
                        <Sparkles className="mr-2 text-orange-600" size={16} />
                        <span className="font-medium text-sm">{topicDistribution.filename}</span>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">Certification topic weightings to guide question generation</p>
                      <p className="text-xs text-gray-700 bg-gray-50 p-2 rounded">{topicDistribution.preview}</p>
                    </div>
                  </div>
                  
                  <p className="text-green-700 text-sm">
                    ✅ Ready to generate custom quizzes based on your study materials with AI style guidance!
                  </p>
                </div>
              )}

              {/* Topic Distribution Summary */}
              {contentLoaded && topicDistribution && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
                  <h3 className="text-xl font-semibold mb-3 text-blue-800 flex items-center">
                    📊 Certification Topic Weightage
                  </h3>
                  <p className="text-blue-700 mb-4">
                    AI quiz generation follows these official certification topic weights:
                  </p>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center bg-white p-3 rounded-lg">
                        <span className="font-medium text-gray-800">Data Processing</span>
                        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">30%</span>
                      </div>
                      <div className="flex justify-between items-center bg-white p-3 rounded-lg">
                        <span className="font-medium text-gray-800">Databricks Tooling</span>
                        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">20%</span>
                      </div>
                      <div className="flex justify-between items-center bg-white p-3 rounded-lg">
                        <span className="font-medium text-gray-800">Data Modeling</span>
                        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">20%</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center bg-white p-3 rounded-lg">
                        <span className="font-medium text-gray-800">Security & Governance</span>
                        <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">10%</span>
                      </div>
                      <div className="flex justify-between items-center bg-white p-3 rounded-lg">
                        <span className="font-medium text-gray-800">Monitoring & Logging</span>
                        <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">10%</span>
                      </div>
                      <div className="flex justify-between items-center bg-white p-3 rounded-lg">
                        <span className="font-medium text-gray-800">Testing & Deployment</span>
                        <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">10%</span>
                      </div>
                    </div>
                  </div>
                  
                  <p className="text-blue-600 text-sm mt-4">
                    💡 Focused quizzes will emphasize topics where you need improvement while maintaining some balance
                  </p>
                </div>
              )}

              {/* AI Quiz Generation */}
              {contentLoaded && (
                <div className="bg-gradient-to-br from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-6 mb-8">
                  <h3 className="text-xl font-semibold mb-3 text-purple-800 flex items-center">
                    <Sparkles className="mr-2" size={20} />
                    Generate AI Quiz from Your Materials
                  </h3>
                  <p className="text-purple-700 mb-4">
                    Create personalized certification questions based on your study notes using AI.
                  </p>
                  
                  {!currentQuiz && (
                    <div className="space-y-4">
                      {/* Question Count Selector */}
                      <div className="flex justify-center">
                        <div className="bg-white rounded-lg p-4 border border-purple-200">
                          <label className="block text-sm font-medium text-gray-700 mb-2 text-center">
                            Number of Questions
                          </label>
                          <div className="flex space-x-2">
                            {[5, 10, 20].map((count) => (
                              <button
                                key={count}
                                onClick={() => setNumQuestions(count)}
                                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                  numQuestions === count
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                              >
                                {count}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => generateAIQuiz()}
                        disabled={generatingQuiz}
                        className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center mx-auto"
                      >
                        {generatingQuiz ? (
                          <>
                            <Loader2 className="animate-spin mr-2" size={16} />
                            Generating {numQuestions} AI Questions...
                          </>
                        ) : (
                          <>
                            <Sparkles className="mr-2" size={16} />
                            Generate {numQuestions} AI Questions
                          </>
                        )}
                      </button>
                      
                      <div className="text-center">
                        <p className="text-xs text-purple-600">
                          AI will analyze your study notes to create {numQuestions} personalized questions
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {currentQuiz && (
                    <div className="bg-white rounded-lg p-4 border border-purple-200">
                      <div className="text-center mb-4">
                        <CheckCircle className="mx-auto text-green-500 mb-2" size={24} />
                        <h4 className="font-semibold text-green-800">AI Quiz Ready!</h4>
                        <p className="text-sm text-gray-600">
                          Generated {currentQuiz.length} questions from your study materials
                        </p>
                      </div>
                      
                      <div className="flex justify-center space-x-4">
                        <button
                          onClick={startQuiz}
                          className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                        >
                          ▶️ Start AI Quiz
                        </button>
                        
                        <button
                          onClick={() => generateAIQuiz()}
                          disabled={generatingQuiz}
                          className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                        >
                          {generatingQuiz ? (
                            <>
                              <Loader2 className="animate-spin mr-2" size={16} />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Sparkles className="mr-2" size={16} />
                              Generate New Quiz
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <p className="text-sm text-gray-500">Quiz powered by QuizDoc - Interactive learning made easy</p>
            </div>
          </div>
        )}

        {/* Quiz Interface */}
        {showQuiz && currentQuiz && <QuizInterface questions={currentQuiz} onComplete={handleQuizComplete} />}

        {/* Results Screen */}
        {quizResult && (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <h2 className="text-3xl font-bold mb-4">Quiz Complete!</h2>
            <div className={`text-6xl font-bold mb-4 ${getScoreColor(quizResult.percentage)}`}>
              {quizResult.percentage}%
            </div>
            <p className="text-xl text-gray-600 mb-6">
              {quizResult.score} out of {quizResult.total} questions correct
            </p>
            
            {quizResult.weakTopics.length > 0 && (
              <div className="bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg p-6 mb-6">
                <h3 className="font-semibold text-yellow-800 mb-3">🎯 Priority Focus Areas (based on certification weightage)</h3>
                
                {(() => {
                  const priorityTopics = getPriorityTopics(quizResult.weakTopics);
                  const highPriority = priorityTopics.filter(t => t.weight >= 20);
                  const normalPriority = priorityTopics.filter(t => t.weight < 20);
                  
                  return (
                    <div className="space-y-4">
                      {highPriority.length > 0 && (
                        <div>
                          <p className="text-orange-800 font-medium mb-2">🔥 High Priority (high exam weight):</p>
                          <div className="flex flex-wrap gap-2 mb-3">
                            {highPriority.map(({ topic, weight }, index) => (
                              <span 
                                key={index} 
                                className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm font-medium"
                              >
                                {topic} ({weight}% of exam)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {normalPriority.length > 0 && (
                        <div>
                          <p className="text-yellow-700 font-medium mb-2">📚 Additional Review Needed:</p>
                          <div className="flex flex-wrap gap-2">
                            {normalPriority.map(({ topic, weight }, index) => (
                              <span 
                                key={index} 
                                className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium"
                              >
                                {topic} ({weight}% of exam)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {quizResult.weakTopics.length > 0 && (
                <button
                  onClick={() => handleFocusedQuiz(quizResult.weakTopics)}
                  disabled={generatingQuiz}
                  className="bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center"
                >
                  {generatingQuiz ? (
                    <>
                      <Loader2 className="animate-spin mr-2" size={16} />
                      Generating Focused Quiz... (may take {Math.max(10, numQuestions * 2)} seconds)
                    </>
                  ) : (
                    <>
                      🎯 Focus on Weak Areas
                    </>
                  )}
                </button>
              )}
              
              <button
                onClick={() => generateAIQuiz()}
                disabled={generatingQuiz}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center"
              >
                {generatingQuiz ? (
                  <>
                    <Loader2 className="animate-spin mr-2" size={16} />
                    Generating Quiz...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2" size={16} />
                    Generate New Quiz
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}