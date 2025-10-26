import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import Editor from '@monaco-editor/react';
import FileExplorer from './FileExplorer';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

function App() {
  const [openFilePath, setOpenFilePath] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const editorRef = useRef<any>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (openFilePath) {
      fetch(`http://localhost:3001/files/content?path=${openFilePath}`)
        .then((res) => res.text())
        .then((data) => {
          setFileContent(data);
        })
        .catch((err) => console.error('Error fetching file content:', err));
    }
  }, [openFilePath]);

  useEffect(() => {
    if (terminalRef.current) {
      xtermRef.current = new Terminal({
        convertEol: true,
        fontFamily: `'Fira Mono', monospace`,
        fontSize: 14,
        theme: {
          background: '#1e1e1e',
          foreground: '#d4d4d4',
        },
      });
      fitAddonRef.current = new FitAddon();
      xtermRef.current.loadAddon(fitAddonRef.current);
      xtermRef.current.open(terminalRef.current);
      fitAddonRef.current.fit();

      wsRef.current = new WebSocket('ws://localhost:3001');

      wsRef.current.onopen = () => {
        console.log('Frontend: WebSocket connected');
      };

      wsRef.current.onmessage = (event) => {
        console.log('Frontend: Received from WebSocket:', event.data);
        xtermRef.current?.write(event.data);
      };

      xtermRef.current.onData((data) => {
        console.log('Frontend: Sending to WebSocket:', data);
        wsRef.current?.send(data);
      });

      return () => {
        xtermRef.current?.dispose();
        wsRef.current?.close();
      };
    }
  }, []);

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;
  };

  const handleSave = () => {
    if (openFilePath && editorRef.current) {
      const content = editorRef.current.getValue();
      fetch('http://localhost:3001/files/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ path: openFilePath, content }),
      })
        .then((res) => res.text())
        .then((message) => {
          console.log(message);
          alert(message);
        })
        .catch((err) => console.error('Error saving file:', err));
    }
  };

  return (
    <div className="App">
      <div className="main">
        <div className="sidebar">
          <FileExplorer onFileSelect={setOpenFilePath} />
        </div>
        <div className="editor-area">
          <div className="editor">
            {openFilePath ? (
              <Editor
                height="100%"
                language="javascript" // This should be dynamic based on file extension
                value={fileContent}
                theme="vs-dark"
                onMount={handleEditorDidMount}
              />
            ) : (
              <div style={{ padding: '20px', textAlign: 'center' }}>
                Select a file from the explorer to open it.
              </div>
            )}
          </div>
          <div className="terminal" ref={terminalRef}></div>
          <button onClick={handleSave} style={{ padding: '10px', margin: '5px' }}>
            Save File
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;