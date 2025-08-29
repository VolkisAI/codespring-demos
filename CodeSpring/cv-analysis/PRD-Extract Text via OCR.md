```markdown
## Feature: Extract Text via OCR

### Overview
This feature enables users to upload a PDF resume, which is then sent to the OCR.Space API to extract all textual content. The extracted text will subsequently be stored in the database, making it available for further AI analysis and feedback generation.

### User Stories & Requirements
- As a user, I want to upload my resume PDF so that it can be analyzed for content.
  - **Acceptance Criteria**: 
    - User can upload a PDF file without exceeding size limits.
    - The system provides feedback if the upload fails due to invalid formats or size constraints.

- As a system, I want to call the OCR.Space API to process the uploaded PDF and extract text so that I can provide analysis based on its content.
  - **Acceptance Criteria**:
    - The system successfully calls the OCR API and retrieves the extracted text.
    - Error handling occurs if the API response indicates a failure.

- As a system, I want to save the extracted text into the Supabase database to keep a record of users' resumes for subsequent analysis.
  - **Acceptance Criteria**:
    - Extracted text is successfully saved in the designated database table.
    - The system logs any errors that occur during the save operation.

### Technical Implementation

#### Database Schema
```typescript
// /db/schema/ocr-text-schema.ts
import { pgTable, uuid, text } from "drizzle-orm";

export const extractedTextTable = pgTable('extracted_text', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  resumeId: uuid('resume_id').notNull(),
  extractedText: text('extracted_text').notNull(),
  createdAt: timestamp('created_at').defaultNow()
});
```

#### API Endpoints / Server Actions
```typescript
// /actions/extract-text-actions.ts
import { NextResponse } from 'next/server';
import { supabase } from '../lib/supabaseClient';

export async function extractTextFromUrl(fileUrl: string, userId: string, resumeId: string) {
  const apiKey = process.env.OCR_SPACE_API_KEY;
  const response = await fetch('https://api.ocr.space/parse/image', {
    method: 'POST',
    headers: {
      'apikey': apiKey,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      url: fileUrl,
      isOverlayRequired: 'false',
      language: 'eng'
    }),
  });

  const data = await response.json();

  if (data.OCRExitCode === "1") {
    const extractedText = data.ParsedResults.map(result => result.ParsedText).join('\n');
    await supabase.from('extracted_text').insert([
      { userId, resumeId, extractedText }
    ]);
    return NextResponse.json({ message: 'Text extracted successfully', extractedText });
  } else {
    throw new Error(data.ErrorMessage || 'Failed to extract text.');
  }
}
```

#### Components Structure
```
/components/extract-text/
├── extract-text-form.tsx
└── extract-text-result.tsx
```

#### State Management
- The component will manage state using React state hooks for handling form inputs and submission states.
- The server action will handle the API communication and response state, storing the extracted text in Supabase.

### Dependencies & Integrations
- **Supabase**: For saving the extracted text into the database.
- **OCR.Space API**: For extracting text from the uploaded PDF.
- **dotenv**: Required to manage sensitive API keys in a secure manner.

### Implementation Steps
1. Create the `extracted_text` schema in the database.
2. Implement the `extractTextFromUrl` server action to call the OCR.Space API with the uploaded file URL.
3. Validate the OCR API response to ensure proper extraction of text.
4. Save the extracted text into Supabase using Drizzle ORM.
5. Implement the UI component for users to initiate the text extraction process.
6. Add error handling to log any issues that arise during API calls or database operations.
7. Test the feature thoroughly to ensure all acceptance criteria are met.

### Edge Cases & Error Handling
- **File Size Exceeded**: Detect and alert users when uploaded files are too large for OCR processing.
- **OCR Service Failure**: Implement a retry mechanism if the OCR API fails due to network issues or service downtime.
- **Parsing Failure**: Handle cases where the returned data from the OCR API does not contain the expected structure.

### Testing Approach
- **Unit Tests**: For the server action to validate the API call and response parsing.
- **Integration Tests**: To confirm the interaction between the frontend component and the OCR API.
- **User Acceptance Tests**: Scenarios where a user uploads a PDF and verifies that the extracted text is correctly displayed and saved.

```