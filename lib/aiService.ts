import OpenAI from 'openai';
import { Question } from './types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface GenerateQuizParams {
  studyNotesContent: string;
  sampleQuestionsContent?: string;
  topicDistributionContent?: string;
  focusTopics?: string[];
  numQuestions?: number;
}

export async function generateQuiz({
  studyNotesContent,
  sampleQuestionsContent,
  topicDistributionContent,
  focusTopics = [],
  numQuestions = 3
}: GenerateQuizParams): Promise<Question[]> {
  try {
    // Limit content to prevent token limits
    const studyContent = studyNotesContent.substring(0, 6000);
    
    // Create focus instruction based on whether this is a focused quiz
    const isFocusedQuiz = focusTopics.length > 0;
    let focusInstruction: string;
    
    if (isFocusedQuiz) {
      focusInstruction = `FOCUSED QUIZ MODE: Generate ${numQuestions} questions emphasizing these weak areas: ${focusTopics.join(', ')}
- Allocate 60-70% of questions to: ${focusTopics.join(', ')}
- Make these questions more challenging
- Include detailed explanations for weak area questions`;
    } else {
      focusInstruction = `GENERAL QUIZ MODE: Follow normal topic distribution
- Focus on practical Databricks topics: Delta Lake, Spark optimization, Medallion architecture, Auto Loader, SQL
- Follow the topic distribution weightings provided`;
    }
    
    // Include sample questions and topic distribution if available
    const sampleSection = sampleQuestionsContent 
      ? `\n\nSAMPLE QUESTIONS (for style reference):\n${sampleQuestionsContent.substring(0, 2000)}`
      : '';
    
    const topicSection = topicDistributionContent
      ? `\n\nTOPIC DISTRIBUTION (weight your questions accordingly):\n${topicDistributionContent.substring(0, 1000)}`
      : '';

    const prompt = `Based on these Databricks study materials, generate ${numQuestions} multiple choice questions:

STUDY NOTES:
${studyContent}${sampleSection}${topicSection}

${focusInstruction}

Requirements:
- Create realistic certification-level questions SIMILAR to the sample questions format above
- Use information from the study notes and follow the topic weightings if provided
- ${isFocusedQuiz ? 'PRIORITIZE weak areas but maintain some balance' : 'Follow normal topic distribution'}
- Focus on practical application, not just theory
- Include topics like: Delta Lake, Spark optimization, Medallion architecture, Auto Loader, SQL
- Each question should have 4 options (A, B, C, D format)
- Provide detailed explanations that reference the source material
- Questions should test understanding, not just memorization
- Follow the exact style and difficulty level shown in sample questions
- ${isFocusedQuiz ? 'Make weak area questions MORE CHALLENGING to ensure deep understanding' : 'Maintain appropriate difficulty progression'}

Return ONLY a JSON array with this exact structure:
[
  {
    "id": "1",
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct": 0,
    "explanation": "Detailed explanation referencing source material",
    "topic": "Topic name",
    "difficulty": "medium"
  }
]

Make sure the JSON is valid and parseable. The correct field should be the index (0-3) of the correct option.`;

    // Adjust max_tokens based on number of questions (roughly 200 tokens per question)
    const maxTokens = Math.min(4000, Math.max(2000, numQuestions * 250));
    
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are an expert Databricks certification instructor. Generate high-quality, practical exam questions based on study materials. Always return valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: maxTokens,
      temperature: 0.7,
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error('No response from OpenAI');
    }

    // Parse the JSON response
    let questions: Question[];
    try {
      // Clean up the response in case there are markdown code blocks and trailing commas
      let cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      // Remove trailing commas before closing brackets/braces
      cleanResponse = cleanResponse.replace(/,(\s*[}\]])/g, '$1');
      questions = JSON.parse(cleanResponse);
    } catch (parseError) {
      console.error('Failed to parse OpenAI response:', response);
      throw new Error('Failed to parse AI response. Please try again.');
    }

    // Validate the questions structure
    if (!Array.isArray(questions)) {
      throw new Error('Invalid response format from AI');
    }

    // Validate each question has required fields
    const validatedQuestions = questions.map((q, index) => ({
      id: q.id || `${index + 1}`,
      question: q.question || 'Question not provided',
      options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'],
      correct: typeof q.correct === 'number' && q.correct >= 0 && q.correct <= 3 ? q.correct : 0,
      explanation: q.explanation || 'Explanation not provided',
      topic: q.topic || 'General',
      difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium'
    })) as Question[];

    return validatedQuestions;

  } catch (error) {
    console.error('Error generating quiz:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        throw new Error('OpenAI API key not configured. Please add your API key to .env.local');
      }
      if (error.message.includes('rate limit')) {
        throw new Error('API rate limit exceeded. Please try again in a few minutes.');
      }
      throw error;
    }
    
    throw new Error('Failed to generate quiz. Please try again.');
  }
}