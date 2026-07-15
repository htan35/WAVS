# WAVS

**High-Fidelity YouTube Audio Downloader**

WAVS is a powerful browser extension and lightweight Node.js backend designed to seamlessly download and convert YouTube videos into high-quality audio formats. With real-time progress tracking and self-contained processing using `yt-dlp` and `ffmpeg`, WAVS offers a premium, uninterrupted experience for saving your favorite tracks in 320kbps MP3 or Lossless WAV.

---

## Key Features

- **Instant Audio Extraction:** Download any YouTube video as an audio file named exactly after the video's original title with a single click.
- **Premium Formats:** Choose between High-Quality MP3 (320kbps) for optimized storage or Lossless WAV for pure, uncompressed audio.
- **Real-Time Progress Tracking:** Monitor exact download percentages, file sizes, and conversion statuses directly within the extension popup via Server-Sent Events (SSE).
- **Self-Contained Processing:** Built with `yt-dlp-exec` and `ffmpeg-static`, meaning no external system dependencies are required. The backend handles everything out of the box.
- **Clean UI/UX:** A sleek, dark-themed glassmorphism-inspired extension popup designed for ease of use.

---

## System Architecture & Data Flow

### System Component Diagram
The diagram below details the components of WAVS and how they interact:

```mermaid
graph TD
    subgraph Client ["Browser Extension"]
        Popup["Popup UI (HTML/CSS/JS)"]
        ActiveTab["Active YouTube Tab"]
    end

    subgraph Server ["Node.js Backend (Port 3000)"]
        Express["Express App"]
        SSE["SSE Endpoint (/progress)"]
        API["Download API (/download)"]
    end

    subgraph Processing ["Audio Processing Engine"]
        YTDLP["yt-dlp (Video Download)"]
        FFMPEG["ffmpeg (Audio Conversion)"]
    end

    ActiveTab -->|Read URL| Popup
    Popup -->|1. Connect SSE| SSE
    Popup -->|2. Trigger Download| API
    
    API -->|Execute| YTDLP
    YTDLP -->|Progress stdout| SSE
    SSE -->|Live Updates| Popup
    
    YTDLP -->|Pipe to| FFMPEG
    FFMPEG -->|Convert & Save| Server
    Server -->|Serve File| Client
```

### Download Sequence
The request-response lifecycle for audio extraction and download:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Popup as Extension Popup
    participant Server as Backend Server
    participant YTDLP as yt-dlp & ffmpeg
    participant Browser as Browser Download Manager

    User->>Popup: Clicks "Download Audio"
    Popup->>Server: Connect to /progress (SSE)
    Popup->>Server: Open background tab to /download?url=...
    Server->>YTDLP: Spawn yt-dlp process
    
    loop Real-Time Progress
        YTDLP-->>Server: stdout (Downloading X%)
        Server-->>Popup: SSE Event (Downloading: X%, Size: Y)
        Popup-->>User: Update UI Status
    end
    
    YTDLP-->>Server: stdout (Extracting Audio)
    Server-->>Popup: SSE Event (Converting format...)
    YTDLP-->>Server: Conversion Complete
    Server->>Browser: res.download(file)
    Server-->>Popup: SSE Event (Download complete!)
    Browser-->>User: Save File to Local Disk
```

---

## Repository Directory Structure

```text
WAVS/
├── backend/                        # Node.js processing server
│   ├── downloads/                  # Temporary storage for processing files
│   ├── install-service.js          # Registers backend as a background Windows Service
│   ├── uninstall-service.js        # Stops and removes the Windows Service
│   ├── node_modules/               # Backend dependencies
│   ├── package.json                # Server execution scripts and deps
│   └── server.js                   # Express server with SSE & yt-dlp logic
├── extension/                      # Chrome browser extension
│   ├── icon.png                    # Extension icon
│   ├── manifest.json               # Chrome extension manifest V3
│   ├── popup.html                  # Extension UI structure and styling
│   └── popup.js                    # Extension logic and SSE client
├── .gitignore                      # Git ignore rules for node_modules and daemon files
└── README.md                       # Project documentation
```

---

## Tech Stack

- **Client:** Chrome Extension Manifest V3, HTML5, Vanilla JavaScript, CSS3
- **Backend:** Node.js, Express.js
- **Real-Time Communication:** Server-Sent Events (SSE)
- **Processing Binaries:** `yt-dlp-exec`, `ffmpeg-static`

---

## Getting Started

### 1. Prerequisites
Ensure you have Node.js (v16 or higher) and `npm` installed.

### 2. Installation & Backend Setup

First, navigate to the `backend` directory and install the dependencies:

```bash
cd backend
npm install
```

Choose one of the two methods to run the backend server:

#### Option A: Run as a Background Windows Service (Recommended)
This installs the backend as a local Windows service that runs silently in the background and starts automatically when your PC boots.
1. Run the installer script:
   ```bash
   node install-service.js
   ```
2. Accept the Windows User Account Control (UAC) prompt to allow the service registration.
3. The server is now running in the background. To uninstall it at any point, run:
   ```bash
   node uninstall-service.js
   ```

#### Option B: Run Manually (Standard)
Start the server in your active terminal:
```bash
npm start
```
*Note: You must keep this terminal window open while using the extension.*

---

### 3. Extension Setup

1. Open Google Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** in the top right corner.
3. Click **Load unpacked** in the top left.
4. Select the `extension/` directory from this project folder.
5. The WAVS extension icon should now appear in your browser toolbar.

### 4. Usage
1. Make sure the backend server is running (either via Option A or Option B).
2. Navigate to any YouTube video in Chrome.
3. Click the WAVS extension icon.
4. Select your preferred format (MP3 or WAV) and click "Download Audio".
5. Watch the real-time progress in the popup as your high-fidelity audio is processed and downloaded!

---

## Security Note

- The backend dynamically handles video parsing and extraction. Ensure the backend server is run in a trusted local environment, as it directly executes `yt-dlp` commands on the host machine.
- No personal YouTube data or login credentials are required or accessed by this extension. 

---

*WAVS: Your favorite tracks. Highest fidelity. Zero wait.*
