# Boondock Echo - Self-Hosted Quick Start

This repository now includes a **fully unlocked, self-hosted version** that operates independently without cloud services.

## 🚀 Quick Start (5 Minutes)

### 1. Start the Self-Hosted Stack

```bash
cd self-hosted
docker-compose up -d
```

### 2. Configure Your ESP32

Edit `esp32-device/src/config.cpp` line 49:

```cpp
char BOONDOCK_DOMAIN[] = "192.168.1.100";  // Change to your server IP
```

### 3. Flash the Firmware

```bash
cd esp32-device
pio run -t upload
```

### 4. Create SD Card Config

Create `network_config.json` on your SD card:

```json
{
  "ssid": "YourWiFi",
  "password": "YourPassword",
  "ssid1": "",
  "password1": "",
  "ssid2": "",
  "password2": "",
  "useStatic": 0
}
```

### 5. Access Dashboard

Open: `http://your-server-ip:8000`

---

## 🎯 What's Different?

### Removed ❌
- Cloud registration & licensing
- Dependency on boondockecho.com
- Hardcoded WiFi credentials

### Added ✅
- Local MQTT broker
- Local upload API
- Web dashboard
- Configurable domains

### Fixed 🔧
- Buffer overflow vulnerabilities
- Assignment operator bugs
- Security issues

---

## 📚 Full Documentation

See `self-hosted/README.md` for complete documentation including:
- Architecture details
- MQTT commands
- Troubleshooting
- Security hardening
- Backup strategies

---

## 🐳 Services

| Service | Port | URL |
|---------|------|-----|
| Dashboard | 8000 | http://localhost:8000 |
| Upload API | 3000 | http://localhost:3000 |
| CDN | 8080 | http://localhost:8080 |
| MQTT | 1883 | mqtt://localhost:1883 |

---

## 🛠️ MQTT Commands

```bash
# Set device name
mosquitto_pub -h localhost -t "boondock/<device-id>/command" -m "name=My Radio"

# Enable speaker
mosquitto_pub -h localhost -t "boondock/<device-id>/command" -m "spkr_on=1"

# Set sensitivity (0-100)
mosquitto_pub -h localhost -t "boondock/<device-id>/command" -m "recorder_sensitivity=85"
```

---

## 🔒 Security Notes

This self-hosted version fixes several security vulnerabilities found in the original code:

1. **Buffer Overflows** - Fixed strlcpy() calls in commandProcessor.cpp
2. **Hardcoded Credentials** - Removed WiFi credentials from source code
3. **Command Injection** - Use MQTT authentication to prevent unauthorized commands

**Recommendation:** Enable MQTT authentication for production use (see full docs).

---

## 📁 File Locations

```
self-hosted/
├── recordings/          # Audio uploads (auto-created)
│   └── <device-mac>/
│       └── *.wav
├── cdn/                 # System files (you create)
│   └── system/
│       └── *.wav
└── mosquitto/           # MQTT broker data
    └── data/
```

---

## 🎤 Speech Recognition (Optional)

Want to transcribe recordings automatically? Add Whisper:

```bash
# Install Whisper
pip install openai-whisper

# Transcribe a recording
whisper self-hosted/recordings/<device-mac>/2026-01-16T12-30-45.wav --model base
```

Integration with the upload API is straightforward - see full docs.

---

## 🆘 Troubleshooting

**Device won't connect to MQTT?**
- Check server IP in config.cpp
- Verify firewall allows port 1883
- Check `docker logs boondock-mqtt`

**No recordings showing up?**
- Check `docker logs boondock-upload`
- Verify WiFi is configured on device
- Check ESP32 serial output for errors

**Dashboard shows "No recordings"?**
- Wait for first upload (trigger some audio)
- Check `ls self-hosted/recordings/`
- Verify volume mounts in docker-compose.yml

---

## 💡 Next Steps

1. **Configure your server domain** in config.cpp
2. **Enable MQTT authentication** for security
3. **Set up automated backups** for recordings
4. **Add speech-to-text** if needed
5. **Create your own system audio files**

---

For complete documentation, see: `self-hosted/README.md`
