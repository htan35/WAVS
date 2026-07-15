document.addEventListener('DOMContentLoaded', async () => {
  const downloadBtn = document.getElementById('downloadBtn');
  const formatSelect = document.getElementById('format');
  const statusDiv = document.getElementById('status');

  // Get current active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (tab && tab.url && tab.url.includes('youtube.com/watch')) {
    statusDiv.innerText = 'Ready to download!';
    downloadBtn.onclick = () => {
      const format = formatSelect.value;
      const url = tab.url;
      
      statusDiv.innerText = 'Initiating download...';
      downloadBtn.disabled = true;

      const jobId = Date.now().toString();
      const eventSource = new EventSource(`http://localhost:3000/progress?jobId=${jobId}`);
      
      eventSource.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.status === 'downloading') {
          statusDiv.innerText = `Downloading: ${data.percent} (Size: ${data.totalSize})`;
        } else if (data.status === 'converting') {
          statusDiv.innerText = `Converting to ${format.toUpperCase()}... Please wait.`;
        } else if (data.status === 'sending') {
          statusDiv.innerText = 'Sending file to browser...';
        } else if (data.status === 'done') {
          statusDiv.innerText = 'Download complete!';
          eventSource.close();
          setTimeout(() => { downloadBtn.disabled = false; }, 2000);
        } else if (data.status === 'error') {
          statusDiv.innerText = 'An error occurred during download.';
          eventSource.close();
          downloadBtn.disabled = false;
        }
      };

      eventSource.onerror = (err) => {
        console.error('SSE Error:', err);
        eventSource.close();
        downloadBtn.disabled = false;
      };

      // Open the local backend download URL in a new background tab
      // This will trigger the file download from the server
      const videoTitle = tab.title ? tab.title.replace(/ - YouTube$/, '') : 'youtube_audio';
      const backendUrl = `http://localhost:3000/download?url=${encodeURIComponent(url)}&format=${format}&jobId=${jobId}&title=${encodeURIComponent(videoTitle)}`;
      chrome.tabs.create({ url: backendUrl, active: false });
    };
  } else {
    statusDiv.innerText = 'Please open a YouTube video page.';
    downloadBtn.disabled = true;
  }
});
