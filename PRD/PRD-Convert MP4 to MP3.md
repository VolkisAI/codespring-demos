```markdown
## Feature: Convert MP4 to MP3

### Overview
This feature converts the downloaded MP4 video to an MP3 audio file for transcription. The resulting MP3 file will be sent to OpenAI's GPT-4o-mini-transcribe model to generate a transcript.

### User Stories & Requirements
- As a user, I want the downloaded MP4 file to be converted to MP3 format so that I can easily transcribe the audio content.
  - **Acceptance Criteria**:
    - The MP4 file must be successfully transcoded to MP3.
    - The MP3 file must be stored in Supabase Storage.
    - A job status entry in the database must be updated to reflect the completion of the transcoding.

### Technical Implementation

#### Database Schema
Provide the Drizzle ORM schema for the transcript job tracking:

```typescript
// /db/schema/transcript-job-schema.ts
import { pgTable, uuid, varchar, timestamp, json } from 'drizzle-orm';

export const transcriptJobsTable = pgTable('transcript_jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  mp4_url: varchar('mp4_url'),
  mp3_url: varchar('mp3_url'),
  status: varchar('status'), // e.g., "pending", "in_progress", "completed", "failed"
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});
```

#### API Endpoints / Server Actions
Define the server action needed to handle the conversion:

```typescript
// /actions/convert-mp4-to-mp3.ts
import { exec } from 'child_process';
import { supabase } from '../utils/supabaseClient'; // Import the Supabase client
import { transcriptJobsTable } from '../db/schema/transcript-job-schema';
import { drizzle } from 'drizzle-orm';

export async function convertMp4ToMp3(mp4Url: string, id: string) {
    const mp3Url = `${mp4Url.replace('.mp4', '.mp3')}`;
    
    exec(`ffmpeg -i ${mp4Url} -q:a 0 -map a ${mp3Url}`, async (error, stdout, stderr) => {
        if (error) {
            console.error(`Error transcoding file: ${stderr}`);
            await drizzle(transcriptJobsTable).update(id, { status: 'failed' });
            throw new Error(`Conversion failed: ${stderr}`);
        }

        // Store MP3 file URL in Supabase Storage
        const { error: storageError } = await supabase.storage.from('audio_files').upload(mp3Url, mp3Url);
        
        if (storageError) {
            console.error(`Error uploading MP3 to Supabase: ${storageError.message}`);
            await drizzle(transcriptJobsTable).update(id, { status: 'failed' });
            throw new Error(`Upload to Supabase failed: ${storageError.message}`);
        }

        // Update job status to completed
        await drizzle(transcriptJobsTable).update(id, { status: 'completed', mp3_url: mp3Url });
    });
}
```

#### Components Structure
Outline the component hierarchy related to this feature:

```
/components/convert-mp4-to-mp3/
├── convert.tsx
└── status-notification.tsx
```

#### State Management
State will be managed using React's useState for local component state tracking while monitoring the conversion status via a server action. 

### Dependencies & Integrations
- This feature interacts with the Download Video and Transcribe Audio features.
- Requires the FFmpeg binary to be installed on the server.
- Supabase Storage for storing the resulting MP3 file.
- Internal logging setup to track executing FFmpeg commands and handle errors.

### Implementation Steps
1. Create the database schema for transcript jobs.
2. Implement the FFmpeg transcoding script in the server action.
3. Handle transcoding errors and retries.
4. Update the transcript job record status in Supabase.
5. Build UI components for the job status updates.
6. Add comprehensive error handling.
7. Test the feature for various edge cases and performance.

### Edge Cases & Error Handling
- Edge cases include:
  - MP4 file does not exist.
  - Insufficient disk space for the transcoded MP3 file.
  - FFmpeg binary is not accessible or fails due to incorrect format.
  
- Error scenarios:
  - Log the specific error messages to a logging service to help identify issues quickly.
  - Retry mechanism in place for transient errors (like temporary storage failures).

### Testing Approach
- Unit tests for the `convertMp4ToMp3` function to ensure proper handling of inputs, outputs, and errors.
- Integration tests ensuring successful transitions between downloading, converting, and entering the job status in the database.
- User acceptance tests to confirm the end-to-end flow from MP4 conversion to audio transcription.
```