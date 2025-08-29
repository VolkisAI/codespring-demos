## Feature: Public Page Preview

### Overview
The Public Page Preview feature allows users to view their live link tree exactly as it will appear to their followers. It enhances the user experience by providing a simple and intuitive way for users to assess their link layouts and branding before sharing them.

### User Stories & Requirements
- As a **link tree user**, I want to click a preview button so that I can open my public link tree in a new tab and see what my followers will view.
  
#### Acceptance Criteria:
1. **Trigger Preview**: A preview button is rendered on the admin dashboard, which when clicked opens the public link tree.
2. **Display Data**: The public page displays all active links and the current theme settings as saved in Supabase.
3. **Open New Tab**: The public link tree opens in a new browser tab.
4. **Access Control**: Only authenticated users can view their own public page.

### Technical Implementation

#### Database Schema
No new tables are required for this feature; existing link and theme data will be utilized.

#### API Endpoints / Server Actions
```typescript
// /actions/getPublicLinkTree.ts
import { supabase } from '@/lib/supabaseClient';

export async function getPublicLinkTree(userId: string) {
  const { data, error } = await supabase
    .from('links')
    .select('*')
    .eq('user_id', userId)
    .order('position', { ascending: true });

  if (error) {
    throw new Error('Error fetching links: ' + error.message);
  }

  return data;
}
```

#### Components Structure
```
/components/PublicPagePreview/
├── PublicPagePreview.tsx
└── LinkItem.tsx
```

- **PublicPagePreview.tsx**: This component renders the entire public link tree page.
- **LinkItem.tsx**: This component styles and displays individual link items.

#### State Management
State management will leverage React's built-in state for any local UI states. Data will be fetched from the server actions via direct calls upon the component's render lifecycle using Next.js's App Router functionalities.

### Dependencies & Integrations
- Depends on Supabase for retrieving user's saved links and theme settings.
- Requires Vercel for hosting the public page.
- Interacts with the Live Preview feature to ensure data consistency.
- Ensure Clerk.dev is configured for user authentication.

### Implementation Steps
1. **Define Public Route**:
   - Create `app/public/[userId]/page.tsx` for rendering the public page.
   
2. **Fetch Data**:
   - Use the `getPublicLinkTree` server action to retrieve data for the current user based on their user ID.

3. **Style Page**:
   - Use Tailwind CSS and ShadCN UI components to style the public link tree page consistently with user preferences.

4. **Implement Preview Button**:
   - Add a button in the admin dashboard that navigates to the public page URL.

5. **Connect Frontend to Backend**:
   - Ensure that the data-fetching logic correctly populates the public link tree based on user authentication.

6. **Add Error Handling**:
   - Implement error handling for data fetching errors and display user-friendly messages if links cannot be retrieved.

7. **Test the Feature**:
   - Verify that the preview opens correctly and displays the expected links and styles.

### Edge Cases & Error Handling
- **Edge Cases**: 
  - If a user has no links, the public page should display a friendly message indicating that there are no links to preview.
  - Handle scenarios where the user is not authenticated by redirecting them to a login page.

- **Error Scenarios**: 
  - If there is an error fetching links, log the error and optionally display a notification to the user with retry options.

### Testing Approach
- **Unit Tests**:
  - Test the `getPublicLinkTree` function separately for return values based on different user conditions.

- **Integration Test Scenarios**:
  - Test the complete flow from clicking the preview button to rendering the public link tree.

- **User Acceptance Test Cases**:
  - Create a checklist to ensure that the public link tree correctly displays all active links and theme settings, and opens without issues in a new tab.