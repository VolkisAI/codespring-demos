```markdown
## Feature: Isolate Music & Identify with Shazam

### Overview
This feature isolates the music track from the vocal track of a provided MP3 file and identifies the song using the Shazam API. It enriches the user experience by allowing users to play the isolated audio tracks and view song metadata, including album art and direct links to the identified song.

### User Stories & Requirements
- As a **user**, I want to isolate the music track from a video so that I can identify the song using Shazam.
  - **Acceptance Criteria**:
    - The system processes the MP3 file and separates the music and vocal tracks.
    - The music track is sent to the Shazam API for identification, and the relevant metadata is returned.
  
- As a **user**, I want to see the identified song details, including the title and album art, after the identification process.
  - **Acceptance Criteria**:
    - The UI displays the song title, artist name, album cover, and a playable link to the song after identification.

### Technical Implementation

#### Database Schema
Provide the Drizzle ORM schema for the identified songs:

```typescript
// /db/schema/identified_song.ts
import { pgTable, uuid, varchar, json } from 'drizzle-orm';

export const identifiedSongTable = pgTable('identified_song', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }),
  artist: varchar('artist', { length: 255 }),
  albumCover: varchar('album_cover', { length: 255 }),
  shazamUrl: varchar('shazam_url', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
});
```

#### API Endpoints / Server Actions
Server action to isolate the music and identify it using Shazam:

```typescript
// /actions/isolate-and-identify.ts
import { identifySongWithShazam } from 'shazamio';
import { supabaseClient } from 'supabase-client';
import ffmpeg from '@ffmpeg/ffmpeg';

export async function isolateAndIdentifyMusic(mp3File: Blob): Promise<void> {
  // Use FFmpeg to process the MP3 for isolating the music track
  const { data, error } = await processMp3WithFFmpeg(mp3File);
  if (error) throw new Error('Error processing MP3: ' + error.message);
  
  // Send the isolated music track to Shazam
  const shazamResponse = await identifySongWithShazam(data);
  
  // Save results in Supabase
  await supabaseClient
    .from('identified_song')
    .insert([{ 
      title: shazamResponse.title,
      artist: shazamResponse.artist,
      albumCover: shazamResponse.albumCoverUrl,
      shazamUrl: shazamResponse.shazamUrl 
    }]);
}

async function processMp3WithFFmpeg(mp3File: Blob): Promise<{ data: Blob; error?: Error }> {
  // FFmpeg processing logic to isolate music track
  // Implementation details involve using filters like highpass, lowpass
}
```

#### Components Structure
Describe the component hierarchy for the UI related to this feature:

```
/components/isolate-music/
├── isolate-music-form.tsx        // Form for uploading MP3
├── isolated-music-display.tsx     // Component to display isolated tracks
└── shazam-identification-result.tsx // Component to show Shazam identification results
```

#### State Management
- Use React state to manage the uploaded MP3 file and the identification results.
- Use server-side state via server actions to handle the isolation and identification processes.

### Dependencies & Integrations
- Depends on the successful conversion of the TikTok video to MP3 format.
- Integrates with **shazamio** for song identification and **Supabase** for storing identified track details.
- External npm packages required:
  - `@ffmpeg/ffmpeg` for processing audio files
  - `shazamio` for interacting with the Shazam API

### Implementation Steps
1. Research FFmpeg filters for audio isolation (highpass, lowpass).
2. Create the Drizzle ORM schema for `identified_song`.
3. Implement the `isolateAndIdentifyMusic` server action.
4. Build the UI components: isolation form and result display components.
5. Connect the frontend form to the backend server action.
6. Add error handling in the server action to manage any processing errors.
7. Test the feature thoroughly across various use case scenarios.

### Edge Cases & Error Handling
- Ensure robust handling of scenarios where the MP3 cannot be processed.
- Handle cases where Shazam cannot identify the song (e.g., not found).
- Implement user feedback for errors during audio processing and identification.

### Testing Approach
- **Unit Tests**: Cover the `isolateAndIdentifyMusic` function, including error scenarios.
- **Integration Tests**: Validate the entire workflow from MP3 upload to Shazam identification.
- **User Acceptance Tests**: Gather feedback on the UI for displaying identified songs and user interaction flows.
```
