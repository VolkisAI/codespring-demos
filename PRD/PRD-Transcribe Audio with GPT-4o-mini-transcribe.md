## Feature: Transcribe Audio with GPT-4o-mini-transcribe

### Overview
The "Transcribe Audio with GPT-4o-mini-transcribe" feature enables users to send an MP3 file to OpenAI's GPT-4o-mini-transcribe model to generate a human-readable text transcript. This feature is essential as it transforms audio content extracted from videos into valuable text, enhancing the usability and accessibility of audio information within the Bop It application.

### User Stories & Requirements
- As a **user**, I want to upload an MP3 file for transcription so that I can convert audio content into text for easier reference.
- As a **user**, I want to view the generated transcript immediately after the transcription process is complete, so I can read the output directly.

#### Acceptance Criteria
1. **User uploads the MP3 file**:
   - Given that the MP3 file is available,
   - When the upload action is triggered,
   - Then the MP3 should be sent to the OpenAI API for transcription.

2. **Transcription action completes successfully**:
   - Given that the MP3 file has been sent to the OpenAI API,
   - When the transcription is received,
   - Then the transcript should be saved in Supabase, and the user should be able to view it instantly.

3. **Error handling**:
   - Given that there is an error during the transcription process,
   - When the error is caught,
   - Then a user-friendly error message should be displayed.

### Technical Implementation

#### Database Schema
```typescript
// /db/schema/transcription-schema.ts
import { pgTable, uuid, text, timestamp } from 'drizzle-orm';

export const transcriptionTable = pgTable('transcriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  mp3Url: text('mp3_url').notNull(),
  transcript: text('transcript').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
```

#### API Endpoints / Server Actions
```typescript
// /actions/transcribe-audio-action.ts
import { OpenAI } from 'openai';
import { supabase } from '../lib/supabase';
import { transcriptionTable } from '../db/schema/transcription-schema';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function transcribeAudio(mp3Url: string) {
  try {
    const response = await openai.transcriptions.create({
      model: "gpt-4o-mini-transcribe",
      file: mp3Url,
    });

    const transcript = response.data.text;

    // Save the transcript to Supabase
    await supabase
      .from(transcriptionTable)
      .insert({
        mp3Url: mp3Url,
        transcript: transcript,
      });

    return transcript;
  } catch (error) {
    console.error("Transcription error:", error);
    throw new Error("Transcription failed, please try again.");
  }
}
```

#### Components Structure
```
/components/transcription/
├── transcription-form.tsx
├── transcription-view.tsx
└── transcription-error.tsx
```

#### State Management
State will be managed using React state hooks within the transcription form component. The state will track the MP3 URL, loading status, and the resulting transcript to provide immediate feedback to the user.

### Dependencies & Integrations
- This feature integrates with the **OpenAI Node.js Client** for calling the transcription API.
- It requires the MP3 file to be available and processed before triggering this action.
- Supabase will be used to store the transcripts.

### Implementation Steps
1. Create the `transcription-schema.ts` to define the transcription database schema.
2. Implement the `transcribe-audio-action.ts` server action to handle the OpenAI API call and save the result in the database.
3. Build the UI components:
   - Create `transcription-form.tsx` for uploading MP3 and triggering the transcription process.
   - Create `transcription-view.tsx` for displaying the resulting transcript.
   - Create `transcription-error.tsx` for handling and displaying errors.
4. Connect the frontend components to call the `transcribeAudio` server action.
5. Implement error handling and user notifications.
6. Test the feature for functionality and error scenarios.

### Edge Cases & Error Handling
- **Invalid MP3 file format**: Validate file type before sending it to the server action; display an error message if invalid.
- **OpenAI API failure**: Handle failed requests gracefully and show a user-friendly error message.
- **Network issues**: Retry the transcription request on network failure.
- **No MP3 available**: Ensure that users cannot initiate the transcription process without a valid MP3.

### Testing Approach
- **Unit tests** for the `transcribe-audio-action` function to ensure correct data handling and error responses.
- **Integration tests** for the transcription components to validate UI interactions and server responses.
- **User acceptance test cases**:
  - Test successful transcription with valid MP3 files.
  - Test error handling with intentionally faulty API credentials and invalid MP3s.