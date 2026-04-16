import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface QueueItem {
  id: string;
  type: string;
  urgency: '日常' | '紧急' | '加急';
  deadline: string;
  status: '待处理' | '进行中' | '已完成' | '已驳回';
  progress: number;
  queueNumber: string;
  createdAt: number;
  rejectionReason?: string;
}

// In-memory database for demo purposes
let queue: QueueItem[] = [];
let counter = 1;

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = 3000;

  // API Routes
  app.get("/api/queue", (req, res) => {
    res.json(queue);
  });

  app.get("/api/queue/:id", (req, res) => {
    const item = queue.find(i => i.id === req.params.id);
    if (!item) return res.status(404).json({ error: "Not found" });
    
    // Calculate position in queue (only for '待处理' items)
    const pendingItems = queue.filter(i => i.status === '待处理').sort((a, b) => a.createdAt - b.createdAt);
    const position = pendingItems.findIndex(i => i.id === item.id) + 1;
    
    res.json({ ...item, position });
  });

  app.post("/api/queue", (req, res) => {
    const { type, urgency, deadline } = req.body;
    const newItem: QueueItem = {
      id: Math.random().toString(36).substring(2, 11),
      type,
      urgency,
      deadline,
      status: '待处理',
      progress: 0,
      queueNumber: `A${String(counter++).padStart(3, '0')}`,
      createdAt: Date.now(),
    };
    queue.push(newItem);
    res.status(201).json(newItem);
  });

  app.patch("/api/queue/:id", (req, res) => {
    const { status, progress, rejectionReason } = req.body;
    const index = queue.findIndex(i => i.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Not found" });

    queue[index] = { 
      ...queue[index], 
      ...(status && { status }), 
      ...(progress !== undefined && { progress }),
      ...(rejectionReason !== undefined && { rejectionReason })
    };
    res.json(queue[index]);
  });

  app.delete("/api/queue/:id", (req, res) => {
    queue = queue.filter(i => i.id !== req.params.id);
    res.status(204).send();
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
