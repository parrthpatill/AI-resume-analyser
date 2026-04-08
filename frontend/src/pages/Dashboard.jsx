import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineCloudUpload, HiOutlineDocumentText, HiOutlineTrendingUp } from 'react-icons/hi';
import { useAuthStore } from '../stores/authStore';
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

export function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const { resumes, isLoading, fetchResumes } = useResumeStore();

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const resumesWithScores = resumes.filter((r) => r.latest_score != null);
  const avgScore = resumesWithScores.length
    ? Math.round(resumesWithScores.reduce((sum, r) => sum + r.latest_score, 0) / resumesWithScores.length)
    : null;

  return (
    <PageContainer
      title={`Welcome back, ${user?.full_name?.split(' ')[0] || 'there'}!`}
      subtitle="Here's an overview of your resumes and scores."
    >
      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center">
            <HiOutlineDocumentText className="text-primary" size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold font-mono text-text">{resumes.length}</p>
            <p className="text-sm text-text-secondary">Resumes</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center">
            <HiOutlineTrendingUp className="text-primary" size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold font-mono text-text">{resumesWithScores.length}</p>
            <p className="text-sm text-text-secondary">Scored</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center">
            <HiOutlineTrendingUp className="text-primary" size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold font-mono text-text">{avgScore ?? '--'}</p>
            <p className="text-sm text-text-secondary">Avg Score</p>
          </div>
        </Card>
      </div>

      {/* Quick upload CTA */}
      <div className="mb-8">
        <Link to="/upload">
          <Card className="border-dashed border-2 border-primary/30 hover:border-primary/60 transition-colors cursor-pointer flex items-center justify-center gap-3 py-8">
            <HiOutlineCloudUpload className="text-primary" size={28} />
            <div>
              <p className="font-medium text-text">Upload a new resume</p>
              <p className="text-sm text-text-secondary">PDF files up to 10MB</p>
            </div>
          </Card>
        </Link>
      </div>

      {/* Recent resumes */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text">Recent Resumes</h2>
          {resumes.length > 0 && (
            <Link to="/resumes">
              <Button variant="ghost" size="sm">View all</Button>
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-3 border-primary border-t-transparent rounded-full" />
          </div>
        ) : resumes.length === 0 ? (
          <Card className="text-center py-12">
            <HiOutlineDocumentText className="mx-auto text-text-secondary/40" size={48} />
            <p className="mt-4 text-text-secondary">No resumes yet</p>
            <p className="text-sm text-text-secondary mt-1">Upload your first resume to get started.</p>
            <Link to="/upload">
              <Button className="mt-4">Upload Resume</Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {resumes.slice(0, 6).map((resume) => (
              <Link key={resume.id} to={`/resumes/${resume.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-text truncate">{resume.name}</h3>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {new Date(resume.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    {resume.latest_score != null && (
                      <Badge variant={getScoreVariant(resume.latest_score)}>
                        {resume.latest_score}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-text-secondary truncate">
                    {resume.original_filename}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
