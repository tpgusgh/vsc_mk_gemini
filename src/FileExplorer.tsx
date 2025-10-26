import React, { useEffect, useState } from 'react';

interface FileEntry {
  name: string;
  isDirectory: boolean;
}

interface FileExplorerProps {
  onFileSelect: (filePath: string) => void;
}

const FileExplorer: React.FC<FileExplorerProps> = ({ onFileSelect }) => {
  const [files, setFiles] = useState<FileEntry[]>([]);

  useEffect(() => {
    fetch('http://localhost:3001/files')
      .then((res) => res.json())
      .then((data: FileEntry[]) => {
        setFiles(data);
      })
      .catch((err) => console.error('Error fetching files:', err));
  }, []);

  const renderFileEntry = (file: FileEntry) => (
    <li key={file.name} style={{ cursor: file.isDirectory ? 'default' : 'pointer' }}>
      {file.isDirectory ? (
        <>📁 {file.name}</>
      ) : (
        <span onClick={() => onFileSelect(file.name)}>📄 {file.name}</span>
      )}
    </li>
  );

  return (
    <div style={{ padding: '10px' }}>
      <h3>File Explorer</h3>
      <ul>{files.map(renderFileEntry)}</ul>
    </div>
  );
};

export default FileExplorer;