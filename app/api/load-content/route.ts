import { NextResponse } from 'next/server';
import mammoth from 'mammoth';
import fs from 'fs/promises';
import path from 'path';

const SAMPLE_QUESTIONS = `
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

Question 3 - Objective: Configure external Delta Lake tables
All tables in the Lakehouse should be configured as external, unmanaged Delta Lake tables.
Which approach ensures this requirement?
A) Use the LOCATION keyword when creating tables ✓
B) Use the EXTERNAL keyword in CREATE TABLE statements
C) Mount external cloud object storage in workspace configuration
D) Use LOCATION and UNMANAGED keywords when creating tables

Question 4 - Objective: Describe permission controls for Databricks Jobs
Which statement correctly describes permission controls for Databricks Jobs?
A) The creator always has "Owner" privileges that cannot be changed
B) Jobs must have exactly one owner; "Owner" privileges cannot be assigned to groups ✓
C) Only individual users can be granted privileges on Jobs
D) Only workspace administrators can grant "Owner" privileges to groups

Question 5 - Objective: Install Python packages at notebook level
A data engineer needs to install a Python package on all nodes in the currently active cluster at notebook level.
Which method accomplishes this?
A) Use %pip install in a notebook cell ✓
B) Use %sh pip install in a notebook cell
C) Run source env/bin/activate in a notebook setup script
D) Install libraries from PyPI using the cluster UI
`;

const TOPIC_DISTRIBUTION = `
DATABRICKS DATA ENGINEER PROFESSIONAL CERTIFICATION TOPIC WEIGHTAGE:

1. Databricks Tooling – 20%
   - Notebooks, Repos, Jobs, Workflows
   - Cluster configuration and management
   - Libraries and package management
   - Databricks CLI and APIs

2. Data Processing – 30% (HIGHEST WEIGHT)
   - Spark DataFrames and SQL
   - ETL/ELT pipelines
   - Streaming with Structured Streaming
   - Performance optimization
   - Auto Loader

3. Data Modeling – 20%
   - Delta Lake architecture and features
   - Table design and partitioning
   - Schema evolution and enforcement
   - Medallion architecture (Bronze, Silver, Gold)

4. Security and Governance – 10%
   - Access controls and permissions
   - Data governance and lineage
   - Encryption and compliance

5. Monitoring and Logging – 10%
   - Job monitoring and alerting
   - Performance metrics
   - Logging and debugging

6. Testing and Deployment – 10%
   - CI/CD for data pipelines
   - Testing strategies
   - Environment management
`;

export async function GET() {
  try {
    // Read Study Notes Word document
    const studyNotesPath = path.join(process.cwd(), 'data', 'databricks-notes.docx');
    const studyNotesBuffer = await fs.readFile(studyNotesPath);
    const studyNotesResult = await mammoth.extractRawText({ buffer: studyNotesBuffer });
    
    return NextResponse.json({ 
      studyNotes: {
        content: studyNotesResult.value,
        preview: studyNotesResult.value.substring(0, 500) + '...',
        filename: 'databricks-notes.docx',
        length: studyNotesResult.value.length
      },
      sampleQuestions: {
        content: SAMPLE_QUESTIONS,
        preview: 'Sample certification questions showing format and style...',
        filename: 'sample-questions.txt',
        length: SAMPLE_QUESTIONS.length
      },
      topicDistribution: {
        content: TOPIC_DISTRIBUTION,
        preview: 'Certification topic weightage: Data Processing 30%, Databricks Tooling 20%...',
        filename: 'topic-weightage.txt',
        length: TOPIC_DISTRIBUTION.length
      },
      success: true 
    });
  } catch (error) {
    console.error('Error loading content:', error);
    return NextResponse.json(
      { 
        error: 'Failed to load study materials. Make sure databricks-notes.docx is in the data/ folder.',
        success: false 
      },
      { status: 500 }
    );
  }
}