"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const http_1 = __importDefault(require("http"));
const ws_1 = __importDefault(require("ws"));
const node_pty_1 = __importDefault(require("node-pty"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
const server = http_1.default.createServer(app);
const wss = new ws_1.default.Server({ server });
const port = 3001;
// File System API
app.get('/files', (req, res) => {
    const dirPath = path_1.default.join(__dirname, '..', '..'); // Project root
    fs_1.default.readdir(dirPath, { withFileTypes: true }, (err, files) => {
        if (err) {
            console.error('Backend: Error reading directory:', err);
            res.status(500).send('Error reading directory');
            return;
        }
        const fileData = files.map(file => ({
            name: file.name,
            isDirectory: file.isDirectory(),
        }));
        res.json(fileData);
    });
});
app.get('/files/content', (req, res) => {
    const filePath = req.query.path;
    const fullPath = path_1.default.join(__dirname, '..', '..', filePath);
    fs_1.default.readFile(fullPath, 'utf8', (err, data) => {
        if (err) {
            console.error('Backend: Error reading file:', err);
            res.status(500).send('Error reading file');
            return;
        }
        res.send(data);
    });
});
app.post('/files/save', (req, res) => {
    const { path: filePath, content } = req.body;
    const fullPath = path_1.default.join(__dirname, '..', '..', filePath);
    fs_1.default.writeFile(fullPath, content, 'utf8', (err) => {
        if (err) {
            console.error('Backend: Error saving file:', err);
            res.status(500).send('Error saving file');
            return;
        }
        res.send('File saved successfully');
    });
});
// Terminal WebSocket
const shell = process.platform === 'win32' ? 'powershell.exe' : 'bash';
wss.on('connection', (ws) => {
    console.log('Backend: WebSocket client connected');
    const term = node_pty_1.default.spawn(shell, [], {
        name: 'xterm-color',
        cols: 80,
        rows: 30,
        cwd: process.env.HOME,
        env: process.env
    });
    term.on('data', (data) => {
        console.log('Backend: Sending PTY data to WebSocket:', data);
        ws.send(data);
    });
    ws.on('message', (message) => {
        console.log('Backend: Received from WebSocket:', message.toString());
        term.write(message);
    });
    ws.on('close', () => {
        console.log('Backend: WebSocket client disconnected');
        term.kill();
    });
});
server.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
