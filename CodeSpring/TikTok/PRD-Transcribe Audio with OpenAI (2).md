## Feature: Transcribe Audio with OpenAI

### Overview
This feature allows for the conversion of audio or speech content to text using the OpenAI API. Its primary purpose is to enhance accessibility and enable indexing of the audio content extracted from TikTok videos, providing users the ability to search and retrieve audio transcripts efficiently.

### User Stories & Requirements
- As a **user**, I want to **transcribe the audio of downloaded TikTok videos** so that **I can have an accessible text format of the spoken content**.
- Acceptance Criteria:
  - The system should successfully transcribe audio files after they are converted to MP3.
  - The generated transcript should be stored in the Supabase database.
  - The transcription process should return an error message if the file is too large or if the transcription API fails.

### Technical Implementation

#### Database Schema
Provide the Drizzle ORM schema for tables needed by this feature:

```typescript
// /db/schema/transcription-schema.ts
import { pgTable, uuid, varchar } from 'drizzle-orm/pg-core';

export const transcriptionsTable = pgTable('transcriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id'), // Reference to the user
  audioFileUrl: varchar('audio_file_url'), // Link to the MP3 file
  transcriptText: varchar('transcript_text'), // The transcription result
  createdAt: timestamp('created_at').defaultNow(), // Timestamp for record keeping
});
```

#### API Endpoints / Server Actions
List the server actions this feature requires:

```typescript
// /actions/transcribe-audio-actions.ts
import { supabase } from '../lib/supabaseClient';
import openai from 'openai-sdk'; // Import the OpenAI SDK

export async function transcribeAudio(audioFileUrl: string) {
  // Fetch the audio file from Supabase
  const { data, error } = await supabase.storage.from('audio-files').download(audioFileUrl);
  if (error) throw new Error('Error downloading file: ' + error.message);

  // Ensure data is a Blob or Buffer for processing
  const audioBlob = new Blob([data], { type: 'audio/mpeg' });

  // Call OpenAI API for transcription
  const transcriptionResponse = await openai.transcriptions.create({
    model: 'whisper-1',
    audio: audioBlob,
  });

  // Store the result back to Supabase
  const { error: storeError } = await supabase
    .from('transcriptions')
    .insert([{ audioFileUrl, transcriptText: transcriptionResponse.text }]);

  if (storeError) throw new Error('Error storing transcription: ' + storeError.message);

  return transcriptionResponse.text;
}
```

#### Components Structure
Describe the component hierarchy and key components:

```
/components/transcribe-audio/
├── transcribe-button.tsx       // Button to trigger the transcription
├── transcription-result.tsx     // Display the resulting transcription
└── loading-spinner.tsx          // Loading indicator while transcription is processing
```

#### State Management
State for managing the transcription process will be handled using:
- React state for managing loading, success, and error states during the transcription process.
- Server-side state for handling the resulting transcript, which can be fetched once stored in Supabase.

### Dependencies & Integrations
- This feature relies on the MP3 conversion step to be completed successfully before transcription can occur.
- Integration with OpenAI for utilizing the transcription API.
- Requires the `openai` npm package to be installed for API communications.

### Implementation Steps
1. **Create database schema**: Set up the table for transcriptions in the Drizzle ORM.
2. **Generate queries**: Write queries to fetch and store data in Supabase.
3. **Implement server actions**: Create the transcription logic as described above using the OpenAI SDK.
4. **Build UI components**: Develop the necessary React components to trigger transcription and display results.
5. **Connect frontend to backend**: Ensure the UI components properly call the server actions.
6. **Add error handling**: Implement error handling logic for API failures and file size limitations.
7. **Test the feature**: Ensure that all user stories and edge cases are tested.

### Edge Cases & Error Handling
- Handle cases where the audio file is too large for the OpenAI API by implementing size checks before sending.
- Manage timeouts when waiting for the OpenAI transcription response.
- Provide user feedback on errors during transcription attempts via toast notifications or alerts.

### Testing Approach
- **Unit tests** for the server action logic to ensure correct handling of API responses and database interactions.
- **Integration test scenarios** to validate the entire flow from audio fetching to transcription storage.
- **User acceptance test cases** to verify that the transcription is usable, displays correctly, and meets user expectations after the video is processed.