import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import fs from 'fs/promises';
import path from 'path';
import { generateQuiz } from '@/lib/aiService';

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const { focusTopics = [], numQuestions = 3 } = await request.json();

    // Validate input
    if (numQuestions < 1 || numQuestions > 20) {
      return NextResponse.json(
        { error: 'Number of questions must be between 1 and 20' },
        { status: 400 }
      );
    }

    // Read Study Notes Word document
    const studyNotesPath = path.join(process.cwd(), 'data', 'databricks-notes.docx');
    const studyNotesBuffer = await fs.readFile(studyNotesPath);
    const studyNotesResult = await mammoth.extractRawText({ buffer: studyNotesBuffer });

    // Include sample questions and topic distribution for AI style guidance
    const sampleQuestionsContent = `
SAMPLE DATABRICKS CERTIFICATION QUESTIONS:

Question 1 - Objective: Identify the results of running a command on a Delta Lake table
A Delta Lake table was created with: CREATE TABLE dev.my_table USING DELTA LOCATION "/mnt/dev/my_table"
Then executed: ALTER TABLE dev.my_table RENAME TO dev.our_table
Which result will occur?
A) The table name change is recorded in the Delta transaction log
B) The table reference in the metastore is updated and all data files are moved
C) The table reference in the metastore is updated and no data is changed ✓
D) A new Delta transaction log is created for the renamed table

Question 2 - Objective: Deduplicate data against previously processed records
A data engineer needs to deduplicate data against previously processed records as it is inserted into a Delta table.
Which approach allows this?
A) VACUUM the Delta table after each batch completes
B) Rely on Delta Lake schema enforcement to prevent duplicate records
C) Set the configuration delta.deduplicate = true
D) Perform an insert-only merge with a matching condition on a unique key ✓
`;

    const topicDistributionContent = `
DATABRICKS DATA ENGINEER PROFESSIONAL CERTIFICATION TOPIC WEIGHTAGE:

1. Databricks Tooling – 20%
   - Notebooks, Repos, Jobs, Workflows
   - Cluster configuration and management
   
2. Data Processing – 30% (HIGHEST WEIGHT)
   - Spark DataFrames and SQL
   - ETL/ELT pipelines
   - Streaming with Structured Streaming
   - Performance optimization
   
3. Data Modeling – 20%
   - Delta Lake architecture and features
   - Table design and partitioning
   - Medallion architecture (Bronze, Silver, Gold)
`;

    // Generate AI quiz
    const questions = await generateQuiz({
      studyNotesContent: studyNotesResult.value,
      sampleQuestionsContent,
      topicDistributionContent,
      focusTopics: Array.isArray(focusTopics) ? focusTopics : [],
      numQuestions: Math.min(Math.max(numQuestions, 1), 20)
    });

    // Create quiz object
    const quiz = {
      id: `quiz-${Date.now()}`,
      questions,
      focusTopics: focusTopics,
      generatedAt: new Date().toISOString(),
      totalQuestions: questions.length
    };

    const isFocusedQuiz = Array.isArray(focusTopics) && focusTopics.length > 0;
    const message = isFocusedQuiz 
      ? `Generated ${questions.length} focused AI questions emphasizing: ${focusTopics.join(', ')}`
      : `Generated ${questions.length} AI questions based on your study materials`;

    return NextResponse.json({
      success: true,
      quiz,
      message,
      isFocused: isFocusedQuiz
    });

  } catch (error) {
    console.error('Error generating quiz:', error);

    // Handle specific error types
    if (error instanceof Error) {
      // File not found errors
      if (error.message.includes('ENOENT')) {
        return NextResponse.json(
          { 
            error: 'Study materials not found. Please make sure databricks-notes.docx is in the data/ folder.',
            success: false 
          },
          { status: 404 }
        );
      }

      // OpenAI API errors
      if (error.message.includes('API key')) {
        return NextResponse.json(
          { 
            error: 'OpenAI API key not configured. Please add your API key to .env.local file.',
            success: false 
          },
          { status: 500 }
        );
      }

      if (error.message.includes('rate limit')) {
        return NextResponse.json(
          { 
            error: 'API rate limit exceeded. Please try again in a few minutes.',
            success: false 
          },
          { status: 429 }
        );
      }

      // Return specific error message
      return NextResponse.json(
        { 
          error: error.message,
          success: false 
        },
        { status: 500 }
      );
    }

    // Generic error
    return NextResponse.json(
      { 
        error: 'Failed to generate quiz. Please check your study materials and try again.',
        success: false 
      },
      { status: 500 }
    );
  }
}