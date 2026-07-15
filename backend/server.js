const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const ytDlp = require('yt-dlp-exec');
const ffmpegPath = require('ffmpeg-static');

const app = express();
app.use(cors());

const PORT = 3000;
const DOWNLOAD_DIR = path.join(__dirname, 'downloads');

// Ensure downloads directory exists
if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
}

const sseClients = {};

app.get('/progress', (req, res) => {
    const jobId = req.query.jobId;
    if (!jobId) return res.status(400).send('Job ID required');

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    sseClients[jobId] = res;
    res.write(`data: ${JSON.stringify({ status: 'connected' })}\n\n`);

    req.on('close', () => {
        delete sseClients[jobId];
    });
});

app.get('/download', (req, res) => {
    const videoUrl = req.query.url;
    const format = req.query.format === 'wav' ? 'wav' : 'mp3';
    const jobId = req.query.jobId;

    if (!videoUrl || !videoUrl.includes('youtube.com/watch')) {
        return res.status(400).send('Invalid YouTube URL');
    }
    
    const timestamp = Date.now();
    const outputTemplate = path.join(DOWNLOAD_DIR, `audio_${timestamp}.%(ext)s`);

    console.log(`\n[${new Date().toISOString()}] Starting download: ${videoUrl}`);
    console.log(`Format: ${format.toUpperCase()}`);

    // yt-dlp arguments utilizing the locally installed self-contained ffmpeg
    const args = {
        extractAudio: true,
        audioFormat: format,
        audioQuality: 0,
        output: outputTemplate,
        ffmpegLocation: ffmpegPath,
        noCheckCertificates: true,
        noWarnings: true
    };

    const ytProcess = ytDlp.exec(videoUrl, args);
    
    ytProcess.stdout.on('data', (data) => {
        const text = data.toString();
        const progressMatch = text.match(/\[download\]\s+([\d\.]+)%\s+of\s+([~\d\.\w]+)/);
        
        if (progressMatch && jobId && sseClients[jobId]) {
            sseClients[jobId].write(`data: ${JSON.stringify({
                status: 'downloading',
                percent: progressMatch[1] + '%',
                totalSize: progressMatch[2].replace('~', '')
            })}\n\n`);
        } else if (text.includes('[ExtractAudio]') || text.includes('Extracting audio')) {
            if (jobId && sseClients[jobId]) {
                sseClients[jobId].write(`data: ${JSON.stringify({
                    status: 'converting'
                })}\n\n`);
            }
        }
    });

    ytProcess.then(() => {
        console.log('Download and conversion successful. Sending file to client...');
        if (jobId && sseClients[jobId]) {
            sseClients[jobId].write(`data: ${JSON.stringify({ status: 'sending' })}\n\n`);
        }
        
        // Find the generated file (it should match the timestamp and extension)
        fs.readdir(DOWNLOAD_DIR, (err, files) => {
            if (err) {
                console.error('Error reading directory:', err);
                return res.status(500).send('Error reading directory');
            }
            
            const downloadedFile = files.find(f => f.startsWith(`audio_${timestamp}`) && f.endsWith(`.${format}`));
            
            if (downloadedFile) {
                const filePath = path.join(DOWNLOAD_DIR, downloadedFile);
                
                // Get and sanitize requested filename
                const clientTitle = req.query.title ? req.query.title.replace(/[\\/:*?"<>|]/g, '_') : 'youtube_audio';
                const filename = `${clientTitle}.${format}`;
                
                // Send file to browser
                res.download(filePath, filename, (err) => {
                    if (err) {
                        console.error("Error sending file to client:", err);
                    } else {
                        console.log(`File successfully sent to client: ${filename}`);
                    }
                    if (jobId && sseClients[jobId]) {
                        sseClients[jobId].write(`data: ${JSON.stringify({ status: 'done' })}\n\n`);
                        sseClients[jobId].end();
                    }
                    // Clean up file after sending
                    fs.unlink(filePath, (unlinkErr) => {
                        if (unlinkErr) console.error("Error deleting temp file:", unlinkErr);
                    });
                });
            } else {
                console.error('File not found after yt-dlp completion.');
                res.status(500).send('Downloaded file not found on server.');
            }
        });
    })
    .catch((error) => {
        console.error(`yt-dlp process failed:`, error);
        if (jobId && sseClients[jobId]) {
            sseClients[jobId].write(`data: ${JSON.stringify({ status: 'error' })}\n\n`);
            sseClients[jobId].end();
        }
        res.status(500).send('Download or conversion failed.');
    });
});

app.listen(PORT, '127.0.0.1', () => {
    console.log(`===============================================`);
    console.log(`Backend server running on http://127.0.0.1:${PORT}`);
    console.log(`===============================================`);
    console.log(`Self-contained packages loaded! (yt-dlp & ffmpeg are built-in).`);
    console.log(`Ready for requests from the extension!`);
});
