```markdown
## Feature: Enter Video URL

### Overview
This feature provides an input form for users to paste a TikTok, YouTube Short, or Instagram video link to initiate the processing of the video. It is crucial for the workflow as it acts as the entry point for extracting audio scripts from video URLs.

### User Stories & Requirements
- As a logged-in user, I want to input a valid video URL so that I can start the process of audio extraction.
- As a system, I want to validate the URL format to ensure it meets the requirements before processing.
- As a logged-in user, I want to receive feedback on the status of my submission (success or error message).

**Acceptance Criteria:**
1. The URL input form must be displayed on the homepage.
2. The form must validate the URL format upon submission.
3. Valid submissions must trigger a server action that logs the URL in Supabase.
4. Users should see a confirmation message upon successful submission or an error message in case of failure.

### Technical Implementation

#### Database Schema
Create a table `url_submissions` for logging:

```typescript
// /db/schema/url-submissions-schema.ts
import { pgTable, uuid, varchar, timestamp, json } from 'drizzle-orm';

export const urlSubmissions = pgTable('url_submissions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: varchar('user_id'), // Foregin Key to User
  url: varchar('url'),
  createdAt: timestamp('created_at').defaultCurrentTimestamp(),
  status: varchar('status'), // e.g., success, error
  errorMessage: varchar('error_message').nullable(),
});
```

#### API Endpoints / Server Actions
Implement a server action to handle URL submission:

```typescript
// /actions/enter-video-url.ts
import { db } from '../db'; // Import your DB instance
import { urlSubmissions } from '../schema/url-submissions-schema';

export async function submitVideoUrl(url: string, userId: string) {
  // URL validation logic
  const urlRegex = /^(https?:\/\/)?(www\.)?(tiktok\.com|youtu\.be|youtube\.com|instagram\.com)\/.+$/;
  if (!urlRegex.test(url)) {
    throw new Error("Invalid URL format");
  }
  
  // Log URL to database
  await db.insert(urlSubmissions).values({
    userId,
    url,
    status: 'pending',
  });

  // Trigger download-video action (to be implemented)
}
```

#### Components Structure
Component hierarchy for the URL input form:

```
/components/enter-video-url/
├── url-input-form.tsx
└── url-confirmation.tsx
```

#### State Management
State will be managed using local React state for handling form input and submission status. Server actions will provide feedback on submission success or failure.

### Dependencies & Integrations
- Integrated with Clerk.dev for user authentication
- Uses Supabase for logging URL submissions
- Triggers subsequent actions (e.g., download video) upon successful submission

### Implementation Steps
1. Create the database schema for URL submissions.
2. Implement the server action to validate and log the URL.
3. Build the URL input form using ShadCN UI components.
4. Integrate form handling with React state for local management.
5. Connect the frontend with the backend server action.
6. Add validation for the URL input and error handling.
7. Test the feature comprehensively.

### Edge Cases & Error Handling
- Invalid URL formats should be handled gracefully with user-friendly messages.
- If the database logging fails due to connectivity issues, display an error message indicating the failure.
- Handle rate limits or excess submissions from a single user.

### Testing Approach
- **Unit Tests:** 
  - Test URL validation logic.
  - Test server action for log submissions.
- **Integration Tests:**
  - Ensure the entire submission workflow from input to logging works seamlessly.
- **User Acceptance Tests:**
  - Confirm that users can use the form, provide valid/invalid URLs, and receive appropriate feedback.
```
