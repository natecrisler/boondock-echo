#!/usr/bin/env python3
"""
Boondock Echo - Self-Hosted Upload API
Receives audio recordings from ESP32 devices
"""

from flask import Flask, request, jsonify
import os
from datetime import datetime
from werkzeug.utils import secure_filename
import logging

app = Flask(__name__)

# Configuration
UPLOAD_PATH = os.environ.get('UPLOAD_PATH', '/data/recordings')
ALLOWED_EXTENSIONS = {'wav', 'mp3', 'ogg'}

# Ensure upload directory exists
os.makedirs(UPLOAD_PATH, exist_ok=True)

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/upload1.php', methods=['POST'])
def upload_file():
    """
    Main upload endpoint - matches the original Boondock API
    Query parameters:
      - f: filename
      - t: trigger type (line/mic)
      - d: duration in seconds
      - m: MAC address
    """
    try:
        # Get query parameters
        filename = request.args.get('f', '')
        trigger = request.args.get('t', 'unknown')
        duration = request.args.get('d', '0')
        mac_addr = request.args.get('m', 'unknown')

        # Get uploaded file
        if 'audioFile' not in request.files:
            logger.warning("No audioFile in request")
            return "No file part", 400

        file = request.files['audioFile']

        if file.filename == '':
            logger.warning("Empty filename")
            return "No selected file", 400

        # Use provided filename or generate one
        if filename:
            safe_filename = secure_filename(filename)
        else:
            timestamp = datetime.now().strftime('%Y-%m-%dT%H-%M-%S')
            safe_filename = f"{timestamp}.wav"

        # Create device directory based on MAC address
        device_dir = os.path.join(UPLOAD_PATH, mac_addr.replace(':', '-'))
        os.makedirs(device_dir, exist_ok=True)

        # Save file
        filepath = os.path.join(device_dir, safe_filename)
        file.save(filepath)

        # Log upload details
        file_size = os.path.getsize(filepath)
        logger.info(f"Upload successful: {safe_filename} ({file_size} bytes, {duration}s, trigger={trigger}, device={mac_addr})")

        # Create metadata file
        metadata_path = filepath.replace('.wav', '.meta.txt')
        with open(metadata_path, 'w') as meta:
            meta.write(f"Filename: {safe_filename}\n")
            meta.write(f"Trigger: {trigger}\n")
            meta.write(f"Duration: {duration}s\n")
            meta.write(f"Device: {mac_addr}\n")
            meta.write(f"Uploaded: {datetime.now().isoformat()}\n")
            meta.write(f"Size: {file_size} bytes\n")

        return "OK", 200

    except Exception as e:
        logger.error(f"Upload error: {str(e)}")
        return f"Upload failed: {str(e)}", 500


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'service': 'boondock-upload-api',
        'timestamp': datetime.now().isoformat()
    })


@app.route('/stats', methods=['GET'])
def get_stats():
    """Get upload statistics"""
    try:
        total_files = 0
        total_size = 0
        devices = []

        # Walk through recordings directory
        for device_dir in os.listdir(UPLOAD_PATH):
            device_path = os.path.join(UPLOAD_PATH, device_dir)
            if os.path.isdir(device_path):
                devices.append(device_dir)
                for filename in os.listdir(device_path):
                    if filename.endswith('.wav'):
                        total_files += 1
                        total_size += os.path.getsize(os.path.join(device_path, filename))

        return jsonify({
            'total_recordings': total_files,
            'total_size_mb': round(total_size / (1024*1024), 2),
            'devices': len(devices),
            'device_list': devices
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    logger.info(f"Starting Boondock Upload API on port 3000")
    logger.info(f"Upload directory: {UPLOAD_PATH}")
    app.run(host='0.0.0.0', port=3000, debug=False)
