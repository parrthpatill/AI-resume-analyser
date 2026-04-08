import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { toast } from 'react-hot-toast';
import { HiOutlineCloudUpload, HiOutlineDocumentText, HiOutlineX } from 'react-icons/hi';
import { useResumeStore } from '../stores/resumeStore';
import { PageContainer } from '../components/layout/PageContainer';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function Upload() {
  const navigate = useNavigate();
  const uploadResume = useResumeStore((s) => s.uploadResume);
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const onDrop = useCallback((accepted, rejected) => {
    if (rejected.length > 0) {
      toast.error('Please upload a PDF file (max 10MB)');
      return;
    }
    const f = accepted[0];
    setFile(f);
    if (!name) {
      setName(f.name.replace(/\.pdf$/i, ''));
    }
  }, [name]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please select a PDF file');
      return;
    }
    setIsUploading(true);
    try {
      const resume = await uploadResume(file, name || 'Untitled Resume');
      toast.success('Resume uploaded successfully!');
      navigate(`/resumes/${resume.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <PageContainer
      title="Upload Resume"
      subtitle="Upload a PDF resume to get AI-powered feedback and scoring."
    >
      <form onSubmit={handleSubmit} className="max-w-xl">
        <Card className="mb-6">
          <Input
            label="Resume Name"
            placeholder="e.g., Software Engineer v2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mb-6"
          />

          <label className="block text-sm font-medium text-text mb-1.5">PDF File</label>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
              ${isDragActive ? 'border-primary bg-primary-light/30' : 'border-border hover:border-primary/50'}`}
          >
            <input {...getInputProps()} />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <HiOutlineDocumentText className="text-primary" size={24} />
                <div className="text-left flex-1 min-w-0">
                  <p className="font-medium text-text truncate">{file.name}</p>
                  <p className="text-xs text-text-secondary">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  className="p-1 rounded hover:bg-surface-alt text-text-secondary"
                >
                  <HiOutlineX size={18} />
                </button>
              </div>
            ) : (
              <>
                <HiOutlineCloudUpload className="mx-auto text-text-secondary/50" size={40} />
                <p className="mt-3 text-text-secondary">
                  {isDragActive ? 'Drop your PDF here' : 'Drag & drop a PDF, or click to browse'}
                </p>
                <p className="text-xs text-text-secondary/60 mt-1">Max file size: 10MB</p>
              </>
            )}
          </div>
        </Card>

        <Button type="submit" isLoading={isUploading} size="lg" className="w-full">
          Upload Resume
        </Button>
      </form>
    </PageContainer>
  );
}
