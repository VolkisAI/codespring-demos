```markdown
## Feature: Send Text to OpenAI

### Overview
The "Send Text to OpenAI" feature is designed to take the extracted text from a user's uploaded resume and send it to the OpenAI API for analysis. The purpose of this feature is to generate a comprehensive feedback report that scores the resume based on clarity, skills, formatting, and impact. This feedback not only highlights the strengths of the resume but also provides suggestions for improvement, including a score out of 10.

### User Stories & Requirements
- As a user, I want to receive an analysis of my resume so that I can understand its strengths and weaknesses.
  - **Acceptance Criteria:**
    - The system sends extracted resume text to OpenAI with a predefined prompt.
    - The system successfully retrieves and stores the AI-generated feedback.

### Technical Implementation

#### Database Schema
We will store the AI feedback in a new table that holds the analysis result along with its associated score.

```typescript
// /db/schema/openai-feedback-schema.ts
import { pgTable, text, uuid, integer } from 'drizzle-orm';

export const openAIFeedbackTable = pgTable('openai_feedback', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').index(),
  resumeText: text('resume_text').notNull(),
  feedback: text('feedback').notNull(),
  score: integer('score').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
```

#### API Endpoints / Server Actions
A server action will be created to handle the interaction with the OpenAI API. This action will format the prompt accordingly before sending the request.

```typescript
// /actions/sendTextToOpenAI.ts
import { openAIFeedbackTable } from '../db/schema/openai-feedback-schema';
import { supabase } from '../lib/supabaseClient';

export async function sendTextToOpenAI(resumeText: string, userId: string) {
  const prompt = `Analyze the following resume text and provide feedback. Score it out of 10 based on clarity, skills, formatting, and impact:
  ${resumeText}`;
  
  const openAiResponse = await fetch(process.env.OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ prompt })
  });

  if (!openAiResponse.ok) {
    throw new Error('Failed to fetch OpenAI response');
  }

  const responseData = await openAiResponse.json();
  const feedback = responseData.choices[0].text; // Adjust based on actual OpenAI response format
  const score = convertFeedbackToScore(feedback); // Implement this function based on feedback

  // Store the result in Supabase
  await supabase.from(openAIFeedbackTable).insert({
    userId,
    resumeText,
    feedback,
    score
  });
}
```

#### Components Structure
The components related to this feature might fit into the existing "Receive & Display Analysis" feature.

```
/components/openai-feedback/
├── feedback-display.tsx
└── feedback-summary.tsx
```

#### State Management
State management will primarily be handled through React state for user feedback display, while server actions will manage data fetching from external APIs and storing results. We will use hooks to handle the lifecycle of the server action call and display loading states as necessary.

### Dependencies & Integrations
- **Interactions:**
  - This feature relies on the output from the OCR extraction process to provide the text needed for analysis.
  - It uses Drizzle ORM to persist AI responses and feedback in the database.
  
- **External APIs:**
  - OpenAI API for generating feedback on the resume text.

- **Required npm packages:**
  - `dotenv` for managing environment variables.
  - `@supabase/supabase-js` for interacting with Supabase.

### Implementation Steps
1. Create the database schema for storing AI feedback.
2. Implement the server action to call the OpenAI API with the structured prompt.
3. Design the prompt template for scoring the resume.
4. Ensure AI responses are correctly parsed and formatted.
5. Store the AI response in Supabase via Drizzle ORM.
6. Implement error handling for API calls and database operations.
7. Test the feature with various sample resumes.

### Edge Cases & Error Handling
- Consider cases where the OpenAI API might fail (timeouts, invalid API keys).
  - Implement retries and exponential backoff.
  - Provide user feedback if analysis fails.
- Handle edge cases where the resume text might be too short or in a non-readable format.

### Testing Approach
- **Unit Tests:**
  - Test the server action for different input scenarios, verifying the API response handling and database interaction.
  
- **Integration Tests:**
  - Validate end-to-end functionality by simulating a complete flow from text extraction to receiving and storing the analysis.
  
- **User Acceptance Test Cases:**
  - Users should be able to upload a resume, and after processing, they should see a detailed analysis and score displayed.
```
