# 🔧 PM2 Process Manager - Quick Reference

PM2 is now managing the driver simulator for persistent, auto-restarting execution.

## 📋 **Common Commands**

### **View Status**
```bash
pm2 status
# or
pm2 list
```

### **View Logs (Live)**
```bash
pm2 logs fleet-simulator
```

### **View Last 50 Lines**
```bash
pm2 logs fleet-simulator --lines 50 --nostream
```

### **Restart Simulator**
```bash
pm2 restart fleet-simulator
```

### **Stop Simulator**
```bash
pm2 stop fleet-simulator
```

### **Start Simulator (if stopped)**
```bash
pm2 start fleet-simulator
```

### **Remove from PM2**
```bash
pm2 delete fleet-simulator
```

### **Monitor All Processes (with CPU/Memory)**
```bash
pm2 monit
```

---

## 🚀 **Auto-Start on System Reboot**

To make PM2 start automatically when you restart your Mac, run:

```bash
pm2 startup
```

Then copy and run the command it outputs (you'll need to use `sudo`).

After that, save your current processes:

```bash
pm2 save
```

---

## 📊 **View Detailed Info**

```bash
pm2 show fleet-simulator
```

---

## 🔄 **If Simulator Crashes**

PM2 automatically restarts crashed processes. Check logs:

```bash
pm2 logs fleet-simulator --err
```

---

## 🛑 **Stop All PM2 Processes**

```bash
pm2 stop all
pm2 delete all
```

---

## 📝 **Useful PM2 Commands**

| Command | Description |
|---------|-------------|
| `pm2 start <file>` | Start a process |
| `pm2 restart <name>` | Restart a process |
| `pm2 reload <name>` | Reload without downtime |
| `pm2 stop <name>` | Stop a process |
| `pm2 delete <name>` | Remove from PM2 |
| `pm2 logs <name>` | View logs |
| `pm2 monit` | Monitor dashboard |
| `pm2 list` | List all processes |
| `pm2 save` | Save process list |
| `pm2 startup` | Enable auto-start |
| `pm2 kill` | Kill PM2 daemon |

---

## ✅ **Current Setup**

Your `fleet-simulator` is now:
- ✅ Running persistently (won't stop if you close terminal)
- ✅ Auto-restarts if it crashes
- ✅ Logs to PM2 log files
- ✅ Can be managed with simple `pm2` commands

---

## 🔍 **Troubleshooting**

### **Simulator not sending data?**
```bash
pm2 logs fleet-simulator --lines 20
```

### **Want to restart it?**
```bash
pm2 restart fleet-simulator
```

### **Check if it's using too much CPU/memory?**
```bash
pm2 monit
```

### **Want to see crash logs?**
```bash
pm2 logs fleet-simulator --err
```

---

**Now your simulator will keep running even if you:**
- Close the terminal
- Restart your Mac (if you ran `pm2 startup`)
- Accidentally kill the process (PM2 auto-restarts it)

🎉 **No more "drivers stopped" issues!**
