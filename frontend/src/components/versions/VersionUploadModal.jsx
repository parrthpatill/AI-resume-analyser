import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'react-hot-toast';
import { HiOutlineUpload, HiOutlineX, HiOutlineDocumentText } from 'react-icons/hi';
import { useResumeStore } from '../../stores/resumeStore';
import { Button } from '../ui/Button';

export function VersionUploadModal({ resumeId, onClose, onUploaded }) {
  const { uploadVersion, isUploading } = useResumeStore();
  const [file, setFile] = useState(null);
  const [changeNote, setChangeNote] = useState('');

  const onDrop = useCallback((accepted) => {
    if (accepted.length > 0) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
  });

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a PDF file');
      return;
    }
    try {
      await uploadVersion(resumeId, file, changeNote.trim() || null);
      toast.success('New version uploaded!');
      onUploaded?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Upload failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-surface rounded-2xl border border-border shadow-xl w-full max-w-md p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text">Upload New Version</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-surface-alt text-text-secondary transition-colors"
          >
            <HiOutlineX size={18} />
          </button>
        </div>

        {/* Drop zone */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
            ${isDragActive
              ? 'border-primary bg-primary-light/20'
              : file
                ? 'border-success/50 bg-success/5'
                : 'border-border hover:border-primary/50 hover:bg-surface-alt/50'
            }`}
        >
          <input {...getInputProps()} />
          {file ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                <HiOutlineDocumentText className="text-success" size={24} />
              </div>
              <p className="font-medium text-text text-sm">{file.name}</p>
              <p className="text-xs text-text-secondary">
                {(file.size / 1024).toFixed(0)} KB &middot; Click or drop to replace
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center">
                <HiOutlineUpload className="text-primary" size={24} />
              </div>
              <p className="font-medium text-text text-sm">
                {isDragActive ? 'Drop your PDF here' : 'Drag & drop your updated resume'}
              </p>
              <p className="text-xs text-text-secondary">PDF only</p>
            </div>
          )}
        </div>

        {/* Change note */}
        <div>
          <label className="block text-sm font-medium text-text mb-1.5">
            What changed?
          </label>
          <input
            type="text"
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            placeholder="e.g. Updated skills section, added new project..."
            className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-text text-sm
              placeholder:text-text-secondary/60
              focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleUpload} isLoading={isUploading} disabled={!file}>
            <HiOutlineUpload size={16} />
            Upload Version
          </Button>
        </div>
      </div>
    </div>
  );
}
