import express from 'express';
import cors from 'cors';
import http from 'http';
import WebSocket from 'ws';
import pty from 'node-pty';
import fs from 'fs';
import path from 'path';

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const port = 3001;

// File System API
app.get('/files', (req, res) => {
    const dirPath = path.join(__dirname, '..', '..'); // Project root
    fs.readdir(dirPath, { withFileTypes: true }, (err, files) => {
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
    const filePath = req.query.path as string;
    const fullPath = path.join(__dirname, '..', '..', filePath);
    fs.readFile(fullPath, 'utf8', (err, data) => {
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
    const fullPath = path.join(__dirname, '..', '..', filePath);
    fs.writeFile(fullPath, content, 'utf8', (err) => {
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
    const term = pty.spawn(shell, [], {
        name: 'xterm-color',
        cols: 80,
        rows: 30,
        cwd: process.env.HOME,
        env: process.env
    });

    term.on('data', (data: any) => {
        console.log('Backend: Sending PTY data to WebSocket:', data);
        ws.send(data);
    });

    ws.on('message', (message: any) => {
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