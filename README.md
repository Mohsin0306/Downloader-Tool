# Downloader-Tool

Backend API for the Video Downloader tool. Fetches and streams video downloads from YouTube, Instagram, TikTok, Facebook, and 1000+ sites using yt-dlp.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Install yt-dlp** (required for video extraction):
   - Windows: `winget install yt-dlp` or download from [yt-dlp releases](https://github.com/yt-dlp/yt-dlp/releases)
   - macOS: `brew install yt-dlp`
   - Linux: `pip install yt-dlp` or use your package manager

3. **Run the server:**
   ```bash
   npm start
   ```

Server runs on `http://localhost:3001`.

## API Endpoints

- `GET /api/video/info?url=...` - Fetch video/carousel metadata
- `GET /api/video/download?url=...&format=...` - Stream video download
- `GET /api/video/thumbnail?url=...` - Proxy thumbnail (for CORS)
