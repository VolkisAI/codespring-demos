## Feature: Download Video

### Overview
This feature downloads the MP4 video from the provided URL to the server for further processing, specifically for transcription. Upon user input of a valid video URL, a server action is triggered to fetch and save the video file using the `yt-dlp` library. The downloaded file will be stored temporarily in Supabase Storage for later use in the transcription process.

### User Stories & Requirements
- As a user, I want to submit a video URL so that the app can download the corresponding video for later transcription.
  - **Acceptance Criteria**:
    - The URL must be validated before initiating the download.
    - Upon successful download, the system should save the MP4 file in Supabase Storage and return a success message.
    - If the download fails, an error message should be displayed.

### Technical Implementation

#### Database Schema
The following schema outlines the table required to track download job status.

```typescript
// /db/schema/download-schema.ts
export const downloadJob = pgTable('download_job', {
  id: uuid('id').primaryKey().defaultRandom(),
  url: text('url').notNull(),
  status: enum('status', ['pending', 'in_progress', 'completed', 'failed']).default('pending'),
  createdAt: timestamp('created_at').defaultCurrent(),
  updatedAt: timestamp('updated_at').defaultCurrent().onUpdateCurrent(),
});
```

#### API Endpoints / Server Actions
The server action for downloading the video file is outlined below.

```typescript
// /actions/download-actions.ts
import { DownloadJob } from '../db/schema/download-schema';
import { StorageClient } from '@supabase/supabase-js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);
const supabase = new StorageClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

export async function downloadVideo(url: string) {
  if (!url) throw new Error('No URL provided');
  
  // Create a new download job
  const { data: job, error } = await DownloadJob.insert({ url, status: 'in_progress' });
  if (error) throw new Error('Failed to create download job');

  try {
    // Using yt-dlp to download the video
    const outputPath = `./downloads/${job.id}.mp4`;
    await execPromise(`yt-dlp -o ${outputPath} ${url}`);

    // Upload to Supabase Storage
    const { data, error: uploadError } = await supabase.storage.from('videos').upload(`downloads/${job.id}.mp4`, outputPath);
    if (uploadError) throw new Error('Failed to upload video');

    // Update job status
    await DownloadJob.update({ status: 'completed' }, { id: job.id });
    
    return { success: true, message: 'Video downloaded successfully', data };
  } catch (e) {
    // Update job status on error
    await DownloadJob.update({ status: 'failed' }, { id: job.id });
    throw new Error(`Download failed: ${e.message}`);
  }
}
```

#### Components Structure
The following structure outlines the components related to the video download feature.

```
/components/download-video/
├── download-form.tsx
└── download-status.tsx
```

#### State Management
State will be managed using React's built-in state management. The status of the download will be handled using local state within the `download-form.tsx` component and propagated to `download-status.tsx` for user feedback.

### Dependencies & Integrations
- **Dependencies**:
  - `yt-dlp`: For fetching the video file from the provided URL.
  - `@supabase/supabase-js`: For storing the downloaded video in Supabase Storage.
  
- **Integrations**:
  - This feature interacts primarily with the "Enter Video URL" feature to validate input and initiate the download process.

### Implementation Steps
1. Create the database schema for download job tracking.
2. Implement the server action to download the video using `yt-dlp`.
3. Integrate Supabase Storage to store the downloaded video file.
4. Implement UI components for user input and download status display.
5. Connect the frontend form to the backend server action.
6. Ensure proper error handling for all stages of the download process.
7. Test the complete feature through unit and integration tests.

### Edge Cases & Error Handling
- Invalid URL Format: Return an error message if the entered URL is not supported.
- Download Failure: Catch any errors from `yt-dlp` and log the failure status in the database.
- Supabase Upload Failure: Handle errors if the video cannot be stored, and notify the user accordingly.

### Testing Approach
- **Unit Tests**: Test individual functions in `download-actions.ts` to ensure proper handling of success and error cases.
- **Integration Tests**: Simulate the download process end-to-end to verify that the system correctly updates the job status and uploads the video.
- **User Acceptance Testing**: Verify that users can enter a URL and receive feedback on the download status within an acceptable timeframe. 

This concludes the PRD for the "Download Video" feature in the Bop It application.