# Google Maps Integration Setup

## Overview
The Communities page now features an interactive Google Maps view showing real community locations with clickable markers that open detailed community profiles.

## Setup Required

To enable the Google Maps feature, you need to add your Google Maps API key:

1. **Get a Google Maps API Key:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one
   - Enable "Maps JavaScript API"
   - Create credentials (API Key)
   - Restrict the key to your domain for production

2. **Add the API Key:**
   - Open `/components/pages/CommunitiesPageEnhanced.tsx`
   - Find line 75: `script.src = 'https://maps.googleapis.com/maps/api/js?key=YOUR_GOOGLE_MAPS_API_KEY';`
   - Replace `YOUR_GOOGLE_MAPS_API_KEY` with your actual API key

## Features

### Interactive Map
- **Dark Theme:** Custom dark styling matching the Blue Voice aesthetic
- **Real Locations:** Communities plotted at actual coordinates
- **Color-Coded Markers:** 
  - 🟢 Green = Active communities
  - 🔵 Blue = Growing communities
  - 🟣 Purple = Development stage communities
- **Clickable Nodes:** Click any marker to view detailed community profile

### Community Profiles
Each community profile includes:
- **Overview:** Name, location, status, member count, pods
- **Focus Areas:** Key initiatives and areas of work
- **AI Insights:** 5 intelligent observations about community health
- **Growth Analytics:** Line charts showing member and activity trends
- **Economic Impact:** Circulation, transactions, retention metrics
- **Value Distribution:** Pie chart of resource allocation
- **Active Pods:** Grid of sub-communities with activity levels
- **Recent Activity:** Timeline of notable events

### Search & Filtering
- **Text Search:** Find communities by name or location
- **Status Filter:** All / Active / Growing / Development
- **Size Range:** Filter by member count (0-300)
- **Growth Rate:** Minimum growth percentage
- **Clear All:** Reset all filters with one click

## Map Customization

The map styling is defined in the `CommunitiesPageEnhanced.tsx` component (lines 85-163). The dark theme includes:
- Black base color (#0a0a0a)
- Subtle grid lines
- Dark blue water (#0f172a)
- Muted labels for better readability

You can customize colors, zoom level, and initial center point in the map initialization code.

## Fallback
If the Google Maps API is not loaded, the component displays a loading state and falls back gracefully. The rest of the page (stats, search, filtering, community list) works independently of the map.

## Performance
- Maps only loads when the Network visualization is expanded
- Markers are efficiently managed and only rendered for filtered communities
- Component uses React state to prevent duplicate initialization
