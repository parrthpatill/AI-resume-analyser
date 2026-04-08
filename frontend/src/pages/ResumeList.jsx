import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineDocumentText, HiOutlineTrash, HiOutlineCloudUpload } from 'react-icons/hi';
import { toast } from 'react-hot-toast';
import { useResumeStore } from '../stores/resumeStore';
import { PageContainer } from '../components/layout/PageContainer';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

function getScoreVariant(score) {
  if (score >= 75) return 'success';
  if (score >= 50) return 'warning';
  return 'error';
}

export function ResumeList() {
  const { resumes, isLoading, fetchResumes, deleteResume } = useResumeStore();

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const handleDelete = async (e, id, name) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await deleteResume(id);
      toast.success('Resume deleted');
    } catch {
      toast.error('Failed to delete resume');
    }
  };

  return (
    <PageContainer
      title="My Resumes"
      subtitle={`${resumes.length} resume${resumes.length !== 1 ? 's' : ''}`}
      actions={
        <Link to="/upload">
          <Button>
            <HiOutlineCloudUpload size={18} />
            Upload
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin h-8 w-8 border-3 border-primary border-t-transparent rounded-full" />
        </div>
      ) : resumes.length === 0 ? (
        <Card className="text-center py-16">
          <HiOutlineDocumentText className="mx-auto text-text-secondary/40" size={48} />
          <p className="mt-4 text-text-secondary">No resumes yet</p>
          <p className="text-sm text-text-secondary mt-1">Upload your first resume to get started.</p>
          <Link to="/upload">
            <Button className="mt-4">Upload Resume</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {resumes.map((resume) => (
            <Link key={resume.id} to={`/resumes/${resume.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                  <HiOutlineDocumentText className="text-primary" size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-text truncate">{resume.name}</h3>
                  <p className="text-sm text-text-secondary">
                    {resume.original_filename} &middot; {new Date(resume.created_at).toLocaleDateString()}
                  </p>
                </div>
                {resume.latest_score != null && (
                  <Badge variant={getScoreVariant(resume.latest_score)}>
                    Score: {resume.latest_score}
                  </Badge>
                )}
                <button
                  onClick={(e) => handleDelete(e, resume.id, resume.name)}
                  className="p-2 rounded-lg text-text-secondary hover:text-error hover:bg-error/10 transition-colors shrink-0"
                  title="Delete resume"
                >
                  <HiOutlineTrash size={18} />
                </button>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
