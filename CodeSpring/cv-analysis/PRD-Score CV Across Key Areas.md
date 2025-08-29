```markdown
## Feature: Score CV Across Key Areas

### Overview
This feature calculates scores for the clarity, skills, formatting, and impact of a CV based on feedback provided by OpenAI. The scores are extracted from the AI response and displayed alongside textual feedback, facilitating a clear evaluation of the submitted resume.

### User Stories & Requirements
- As a **user**, I want to see numerical scores for my CV so that I can understand areas of strength and improvement.
- As a **user**, I want the scores to be updated automatically after the CV analysis is completed to have real-time feedback.

#### Acceptance Criteria
1. The system should successfully parse the AI response to extract the numeric score fields for clarity, skills, formatting, and impact.
2. The extracted scores should be accurately stored in the Supabase database using Drizzle ORM.
3. The scores must be visualized on the frontend using components such as charts or progress bars.
4. The feature should handle various formats of AI responses without errors.

### Technical Implementation

#### Database Schema
Provide the Drizzle ORM schema for the scores table:

```typescript
// /db/schema/cv_scores-schema.ts
export const cvScoresTable = pgTable('cv_scores', {
  id: uuid('id').primaryKey().defaultRandom(),
  clarityScore: integer('clarity_score').notNull(),
  skillsScore: integer('skills_score').notNull(),
  formattingScore: integer('formatting_score').notNull(),
  impactScore: integer('impact_score').notNull(),
  userId: uuid('user_id').notNull().references(() => userTable.id), // Assuming a user table exists
  createdAt: timestamp('created_at').defaultNow()
});
```

#### API Endpoints / Server Actions
The necessary server action to process and store the CV scores:

```typescript
// /actions/score-cv-actions.ts
import { cvScoresTable } from '../db/schema/cv_scores-schema';
import { supabase } from '../utils/supabaseClient';

export async function scoreCV(cvAnalysisResponse: any, userId: string) {
  const { clarity, skills, formatting, impact } = extractScores(cvAnalysisResponse);

  // Save scores to the database
  const { data, error } = await supabase
    .from(cvScoresTable)
    .insert([{ clarityScore: clarity, skillsScore: skills, formattingScore: formatting, impactScore: impact, userId }]);

  if (error) {
    console.error('Error storing scores:', error);
    throw new Error('Failed to store CV scores');
  }

  return data;
}

function extractScores(response: any) {
  return {
    clarity: response.clarityScore || 0,
    skills: response.skillsScore || 0,
    formatting: response.formattingScore || 0,
    impact: response.impactScore || 0,
  };
}
```

#### Components Structure
The component structure for displaying the CV scores:

```
/components/score-cv/
├── ScoreDashboard.tsx
├── ScoreChart.tsx
└── ProgressBar.tsx
```

#### State Management
State for the scores will be managed using React hooks within the ScoreDashboard component. When the user submits their CV for analysis, the scores will be fetched from the database and stored in the local state, allowing reactivity in the UI.

### Dependencies & Integrations
- **OpenAI:** To receive feedback that includes score metrics.
- **Supabase:** For storing and retrieving CV scores.
- **Drizzle ORM:** Used for type-safe database operations.

### Implementation Steps
1. Create database schema for cv_scores.
2. Implement `extractScores` function to parse the AI response.
3. Create the `scoreCV` server action to store scores in Supabase.
4. Build UI components for displaying scores (ScoreDashboard, ScoreChart, ProgressBar).
5. Connect frontend components to the API to fetch and display score data.
6. Implement error handling for parsing and database operations.
7. Test the feature with varied AI outputs to ensure robustness.

### Edge Cases & Error Handling
- **Edge Cases:** 
  - Inconsistent score formats in AI responses.
  - Missing fields in the AI response.
  - Database connection issues.

- **Error Handling:**
  - Log errors when storing scores and show user-friendly messages.
  - Validate AI response structure before parsing to prevent TypeErrors.

### Testing Approach
- **Unit Tests:**
  - Test `extractScores` for various AI response formats.
  - Test the `scoreCV` action for success and failure scenarios.

- **Integration Test Scenarios:**
  - Verify that scores are accurately saved in the database after analyzing a CV.
  - Ensure that scores are correctly retrieved and displayed in the frontend.

- **User Acceptance Test Cases:**
  - Check that users can see scores immediately after CV analysis is complete.
  - Validate that scores update correctly if a user alters their CV and re-analyzes.
```