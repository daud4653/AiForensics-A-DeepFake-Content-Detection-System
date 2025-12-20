// Google OAuth Configuration
// You need to get these from Google Cloud Console: https://console.cloud.google.com/

export const GOOGLE_CONFIG = {
  // Your Google Client ID
  CLIENT_ID: '188014477749-vob8gc88ju4vktc6j67gpak89pdvbagm.apps.googleusercontent.com',
  
  // Your domain (for production)
  DOMAIN: 'localhost:5173'
};

// Instructions to get Google Client ID:
// 1. Go to https://console.cloud.google.com/
// 2. Create a new project or select existing one
// 3. Enable Google+ API
// 4. Go to Credentials > Create Credentials > OAuth 2.0 Client ID
// 5. Choose "Web application"
// 6. Add authorized origins: http://localhost:5173
// 7. Copy the Client ID and replace 'YOUR_GOOGLE_CLIENT_ID_HERE' above
