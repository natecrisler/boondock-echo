// Boondock Echo Dashboard - JavaScript

const API_URL = 'http://localhost:3000';
let allRecordings = [];

// Load statistics
async function loadStats() {
    try {
        const response = await fetch(`${API_URL}/stats`);
        const data = await response.json();

        document.getElementById('totalRecordings').textContent = data.total_recordings || 0;
        document.getElementById('totalSize').textContent = `${data.total_size_mb || 0} MB`;
        document.getElementById('deviceCount').textContent = data.devices || 0;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load recordings from the filesystem
async function loadRecordings() {
    const recordingsList = document.getElementById('recordingsList');
    recordingsList.innerHTML = '<p class="loading">Loading recordings...</p>';

    try {
        // Try to fetch directory listing
        // Note: This requires the nginx server to have directory listing enabled
        // or a custom API endpoint that lists recordings

        // For now, we'll scan the local recordings directory
        // In production, you'd want to implement a proper API endpoint
        const response = await fetch('/recordings/');
        const html = await response.text();

        // Parse HTML to extract .wav files
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const links = doc.querySelectorAll('a');

        allRecordings = [];

        links.forEach(link => {
            const href = link.getAttribute('href');
            if (href && href.endsWith('.wav')) {
                const filename = decodeURIComponent(href);
                const parts = filename.split('/');
                const deviceId = parts[0] || 'unknown';
                const audioFile = parts[parts.length - 1];

                allRecordings.push({
                    filename: audioFile,
                    device: deviceId,
                    path: `/recordings/${href}`,
                    timestamp: extractTimestamp(audioFile)
                });
            }
        });

        // Sort by timestamp (newest first)
        allRecordings.sort((a, b) => b.timestamp - a.timestamp);

        displayRecordings(allRecordings);

        // Update last upload time
        if (allRecordings.length > 0) {
            const lastTime = new Date(allRecordings[0].timestamp);
            document.getElementById('lastUpload').textContent = formatTimeAgo(lastTime);
        } else {
            document.getElementById('lastUpload').textContent = 'Never';
        }

    } catch (error) {
        console.error('Error loading recordings:', error);
        recordingsList.innerHTML = `
            <div class="no-recordings">
                <h3>No recordings found</h3>
                <p>Recordings will appear here once your devices start uploading.</p>
                <p style="margin-top: 10px; font-size: 0.9em;">Make sure to configure your ESP32 device to point to this server.</p>
            </div>
        `;
    }
}

// Display recordings in the UI
function displayRecordings(recordings) {
    const recordingsList = document.getElementById('recordingsList');

    if (recordings.length === 0) {
        recordingsList.innerHTML = `
            <div class="no-recordings">
                <h3>No recordings found</h3>
                <p>Recordings will appear here once your devices start uploading.</p>
            </div>
        `;
        return;
    }

    recordingsList.innerHTML = recordings.map(rec => {
        const date = new Date(rec.timestamp);
        const formattedDate = date.toLocaleString();
        const timeAgo = formatTimeAgo(date);

        return `
            <div class="recording-item">
                <div class="recording-header">
                    <span class="recording-title">📻 ${rec.filename}</span>
                    <span class="recording-time">${timeAgo}</span>
                </div>
                <div class="recording-meta">
                    <span>📅 ${formattedDate}</span>
                    <span>📱 Device: ${rec.device}</span>
                </div>
                <audio controls preload="metadata">
                    <source src="${rec.path}" type="audio/wav">
                    Your browser does not support the audio element.
                </audio>
            </div>
        `;
    }).join('');
}

// Extract timestamp from filename (format: YYYY-MM-DDTHH-MM-SS.wav)
function extractTimestamp(filename) {
    try {
        const dateStr = filename.replace('.wav', '').replace(/-/g, ':');
        const parts = dateStr.split('T');
        if (parts.length === 2) {
            const datePart = parts[0];
            const timePart = parts[1];
            const isoString = `${datePart}T${timePart}`;
            return new Date(isoString).getTime();
        }
    } catch (error) {
        console.error('Error parsing timestamp:', error);
    }
    return Date.now();
}

// Format time ago (e.g., "2 hours ago")
function formatTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);

    const intervals = {
        year: 31536000,
        month: 2592000,
        week: 604800,
        day: 86400,
        hour: 3600,
        minute: 60
    };

    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
        const interval = Math.floor(seconds / secondsInUnit);
        if (interval >= 1) {
            return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
        }
    }

    return 'Just now';
}

// Filter recordings based on search input
function filterRecordings() {
    const searchTerm = document.getElementById('searchBox').value.toLowerCase();
    const filtered = allRecordings.filter(rec =>
        rec.filename.toLowerCase().includes(searchTerm) ||
        rec.device.toLowerCase().includes(searchTerm)
    );
    displayRecordings(filtered);
}

// Refresh recordings
function refreshRecordings() {
    loadStats();
    loadRecordings();
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    loadRecordings();

    // Auto-refresh every 30 seconds
    setInterval(() => {
        loadStats();
        loadRecordings();
    }, 30000);
});
