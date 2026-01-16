# Boondock Echo - Self-Hosted Edition

This is the **fully unlocked, self-hosted version** of Boondock Echo that removes all dependencies on cloud services and licensing requirements.

## What's Different from the Original?

### Removed:
- ❌ Cloud registration and licensing checks
- ❌ Dependency on boondockecho.com servers
- ❌ Hardcoded WiFi credentials
- ❌ User ID validation requirements

### Added:
- ✅ Complete local infrastructure stack
- ✅ Docker Compose setup for all services
- ✅ Web dashboard for viewing recordings
- ✅ Configurable server addresses
- ✅ Security vulnerability fixes

### Fixed:
- ✅ Buffer overflow vulnerabilities in command processor
- ✅ Assignment operator bug in network.cpp
- ✅ Wrong variable bugs in commandProcessor.cpp
- ✅ Removed hardcoded WiFi credentials

---

## Architecture

```
┌─────────────────┐
│  ESP32 Device   │
│ (Boondock Echo) │
└────────┬────────┘
         │
         ├──MQTT──────> mosquitto:1883 (commands & status)
         ├──HTTP──────> upload-api:3000 (audio uploads)
         └──HTTP──────> cdn:8080 (firmware & system files)
                               │
                               v
                        ┌──────────────┐
                        │  Dashboard   │
                        │   :8000      │
                        └──────────────┘
```

---

## Quick Start

### Prerequisites

- Docker & Docker Compose installed
- ESP32 device with Boondock Echo hardware
- PlatformIO (for flashing firmware)

### Step 1: Start the Self-Hosted Services

```bash
cd self-hosted
docker-compose up -d
```

This starts:
- **MQTT Broker** on port 1883 (device commands)
- **CDN Server** on port 8080 (firmware & system files)
- **Upload API** on port 3000 (audio file uploads)
- **Dashboard** on port 8000 (web interface)

### Step 2: Configure Your Network

Create a `network_config.json` file for your ESP32's SD card:

```json
{
  "ssid": "YourWiFiSSID",
  "password": "YourWiFiPassword",
  "ssid1": "",
  "password1": "",
  "ssid2": "",
  "password2": "",
  "useStatic": 0,
  "ip": "",
  "gateway": "",
  "subnet": "",
  "primaryDNS": "8.8.8.8",
  "secondaryDNS": "8.8.4.4"
}
```

### Step 3: Flash the Modified Firmware

```bash
cd ../esp32-device
pio run -t upload
```

### Step 4: Configure Server Address

**Option 1: Edit config.cpp before flashing (Recommended)**

In `esp32-device/src/config.cpp`, change line 49:

```cpp
char BOONDOCK_DOMAIN[] = "192.168.1.100";  // Your server IP address
```

**Option 2: Use mDNS**

If your server supports mDNS (Linux, macOS, Avahi):

```cpp
char BOONDOCK_DOMAIN[] = "boondock.local";
```

Then configure your server hostname to resolve to `boondock.local`.

**Option 3: Via MQTT command**

After the device is connected, send MQTT commands to configure domains (future feature).

### Step 5: Access the Dashboard

Open your browser to: `http://your-server-ip:8000`

You'll see:
- Total recordings count
- Storage usage
- Device list
- Audio player for each recording

---

## Directory Structure

```
self-hosted/
├── docker-compose.yml          # Main orchestration file
├── mosquitto/                  # MQTT broker config
│   └── config/
│       └── mosquitto.conf
├── upload-service/             # File upload API
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app.py
├── dashboard/                  # Web UI
│   ├── Dockerfile
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── nginx.conf
├── cdn/                        # CDN files (create this)
│   ├── system/                 # System audio files
│   └── firmware/               # Firmware binaries
└── recordings/                 # Uploaded audio (auto-created)
    └── <device-mac>/
        └── *.wav
```

---

## Configuration Details

### Server Addresses

The ESP32 firmware constructs URLs using these patterns:

```cpp
// MQTT Broker
mqtt://boondock.local:1883

// CDN Server
http://boondock.local:8080/system/B00.wav

// Upload API
http://boondock.local:3000/upload1.php?f=filename.wav&t=line&d=10&m=AA:BB:CC:DD:EE:FF
```

### Port Mapping

| Service | Internal Port | External Port | Protocol |
|---------|---------------|---------------|----------|
| MQTT | 1883 | 1883 | TCP |
| MQTT WebSocket | 9001 | 9001 | WebSocket |
| CDN | 80 | 8080 | HTTP |
| Upload API | 3000 | 3000 | HTTP |
| Dashboard | 80 | 8000 | HTTP |

### System Audio Files

The device expects these audio files in `cdn/system/`:

```
B00.wav - WiFi setup prompt
B01.wav - Registration prompt (not used in self-hosted)
B02.wav - Registration instructions (not used)
B03.wav - Registration success (not used)
B04.wav - License code prompt (not used)
B04B.wav - License code repeat (not used)
B04C.wav - License code final (not used)
B05.wav - Development firmware warning
B06.wav - Firmware update available
```

**Note:** You can extract these from the original Boondock Echo SD card, or create your own.

---

## Accessing Recordings

### Via Web Dashboard

1. Open `http://your-server-ip:8000`
2. Browse recordings by device
3. Click play to listen

### Via Filesystem

Recordings are stored in:
```
self-hosted/recordings/<device-mac>/YYYY-MM-DDTHH-MM-SS.wav
```

Each recording has a metadata file:
```
YYYY-MM-DDTHH-MM-SS.meta.txt
```

Containing:
```
Filename: 2026-01-16T12-30-45.wav
Trigger: line
Duration: 12.5s
Device: AA-BB-CC-DD-EE-FF
Uploaded: 2026-01-16T12:30:57.123456
Size: 200000 bytes
```

---

## MQTT Topics

The device publishes and subscribes to these topics:

### Device Publishes (Status Updates)

```
boondock/<device-id>/status
boondock/<device-id>/event
boondock/<device-id>/error
```

### Device Subscribes (Commands)

```
boondock/<device-id>/command
boondock/broadcast/command
```

### Example Commands

```bash
# Set device name
mosquitto_pub -h localhost -t "boondock/AA-BB-CC-DD-EE-FF/command" -m "name=My Radio"

# Enable speaker
mosquitto_pub -h localhost -t "boondock/AA-BB-CC-DD-EE-FF/command" -m "spkr_on=1"

# Set sensitivity (0-100)
mosquitto_pub -h localhost -t "boondock/AA-BB-CC-DD-EE-FF/command" -m "recorder_sensitivity=85"

# Reboot device
mosquitto_pub -h localhost -t "boondock/AA-BB-CC-DD-EE-FF/command" -m "restart=1"
```

---

## Advanced Configuration

### Enable MQTT Authentication

1. Create password file:
```bash
cd self-hosted/mosquitto/config
mosquitto_passwd -c passwd boondock
```

2. Edit `mosquitto.conf`:
```
allow_anonymous false
password_file /mosquitto/config/passwd
```

3. Update firmware `config.cpp`:
```cpp
char mqttUser[] = "boondock";
char mqttPassword[] = "your-password";
```

### Enable HTTPS/TLS

1. Generate certificates
2. Update nginx configs
3. Modify firmware to use HTTPS URLs

### Remote Access via VPN

Instead of exposing ports to the internet, use a VPN:

1. Set up WireGuard/OpenVPN on your server
2. Connect ESP32 to VPN
3. Access services via VPN

---

## Troubleshooting

### Device Can't Connect to MQTT

**Check network connectivity:**
```bash
# From server, verify MQTT is running
docker ps | grep mosquitto

# View MQTT logs
docker logs boondock-mqtt
```

**Check firewall:**
```bash
# Allow MQTT port
sudo ufw allow 1883/tcp
```

**Verify device can reach server:**
- Check ESP32 serial output for connection attempts
- Verify server IP address is correct in firmware

### Audio Files Not Uploading

**Check upload API logs:**
```bash
docker logs boondock-upload
```

**Verify network config:**
- Ensure device has WiFi configured
- Check `network_config.json` on SD card

**Check API is accessible:**
```bash
curl http://your-server-ip:3000/health
```

### Dashboard Shows No Recordings

**Check recordings directory:**
```bash
ls -la self-hosted/recordings/
```

**Verify volume mounts in docker-compose.yml:**
```yaml
volumes:
  - ./recordings:/usr/share/nginx/html/recordings:ro
```

**Check nginx directory listing:**
```bash
curl http://localhost:8000/recordings/
```

---

## Backup Strategy

### Automated Backups

Create a backup script:

```bash
#!/bin/bash
# backup-recordings.sh

BACKUP_DIR="/backup/boondock-$(date +%Y%m%d)"
mkdir -p "$BACKUP_DIR"

# Copy recordings
cp -r self-hosted/recordings/* "$BACKUP_DIR/"

# Create archive
tar -czf "$BACKUP_DIR.tar.gz" "$BACKUP_DIR"
rm -rf "$BACKUP_DIR"

echo "Backup complete: $BACKUP_DIR.tar.gz"
```

Add to cron:
```bash
0 2 * * * /path/to/backup-recordings.sh
```

---

## Performance Tuning

### For Many Devices (10+ units)

1. **Increase MQTT connection limit:**
```
max_connections -1
max_queued_messages 10000
```

2. **Add Redis for caching:**
```yaml
redis:
  image: redis:alpine
  ports:
    - "6379:6379"
```

3. **Use PostgreSQL for metadata:**
Instead of .meta.txt files, store in database.

---

## Security Hardening

### Recommended Steps:

1. **Enable MQTT authentication** (see above)
2. **Use TLS/SSL** for all connections
3. **Firewall rules** - only allow necessary ports
4. **Regular updates** - keep Docker images updated
5. **Separate networks** - use Docker networks for isolation
6. **Fail2ban** - block brute force attempts
7. **Backup encryption** - encrypt backups at rest

---

## Development

### Running in Development Mode

```bash
# Start with logs
docker-compose up

# Rebuild after changes
docker-compose build
docker-compose up -d
```

### Testing Upload API

```bash
# Create test WAV file
ffmpeg -f lavfi -i "sine=frequency=1000:duration=5" test.wav

# Upload to API
curl -X POST "http://localhost:3000/upload1.php?f=test.wav&t=line&d=5&m=AA:BB:CC:DD:EE:FF" \
  -F "audioFile=@test.wav"
```

---

## Contributing

This self-hosted version was created to provide full control over the Boondock Echo infrastructure. Feel free to:

- Add features to the dashboard
- Improve the upload API
- Add speech-to-text integration
- Create mobile apps
- Enhance security

---

## License

This is a modified version of the original Boondock Echo firmware with all cloud dependencies and licensing removed for self-hosted deployment.

---

## Support

For issues with this self-hosted version:
- Check the troubleshooting section above
- Review Docker logs
- Verify network connectivity
- Check ESP32 serial output

For hardware issues, refer to the original Boondock Echo documentation.

---

## Changelog

### Version 1.0.0 (Self-Hosted Edition)

**Removed:**
- Cloud registration requirement
- Licensing validation
- Hardcoded boondockecho.com domains
- Hardcoded WiFi credentials

**Fixed:**
- Buffer overflow vulnerabilities in commandProcessor.cpp
- Assignment operator bug in network.cpp (shouldsaveConfig == false)
- Wrong variable assignments in upload_line_in and upload_ptt_recording commands

**Added:**
- Complete Docker Compose infrastructure
- Web dashboard for viewing recordings
- Upload API with metadata tracking
- Configurable server addresses
- Comprehensive documentation

**Security:**
- Fixed strlcpy buffer overflows using sizeof() instead of param.length()
- Removed exposed WiFi credentials
- Added configuration options for MQTT authentication
