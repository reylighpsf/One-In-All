import { useRef, useState, type DragEvent } from "react";

interface FileDropzoneProps {
  accept: string;
  title: string;
  metaText: string;
  buttonLabel?: string;
  multiple?: boolean;
  onSelectFile?: (file: File | undefined) => void;
  onSelectFiles?: (files: File[]) => void;
}

export function FileDropzone({
  accept,
  title,
  metaText,
  buttonLabel = "Pilih Berkas",
  multiple = false,
  onSelectFile,
  onSelectFiles,
}: FileDropzoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function dispatchFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    if (onSelectFiles) {
      onSelectFiles(Array.from(fileList));
    } else if (onSelectFile) {
      onSelectFile(fileList[0]);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragOver(false);
    dispatchFiles(event.dataTransfer.files);
  }

  return (
    <div
      className={`dropzone${isDragOver ? " is-dragover" : ""}`}
      tabIndex={0}
      role="region"
      aria-label="Area unggah berkas dokumen"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        id="file-input"
        type="file"
        className="sr-only"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          dispatchFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <div className="dropzone-content">
        <div>
          <p className="dropzone-title">{title}</p>
          <p className="dropzone-meta">{metaText}</p>
        </div>
        <button
          type="button"
          id="pick-file-btn"
          className="btn-secondary"
          onClick={() => inputRef.current?.click()}
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}
