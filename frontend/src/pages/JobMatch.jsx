import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { HiOutlineBriefcase } from 'react-icons/hi';
import { useResumeStore } from '../stores/resumeStore';
import { PageContainer } from '../components/layout/PageContainer';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ScoreRing } from '../components/ui/ScoreRing';

export function JobMatch() {
  const { resumes, fetchResumes, runJobMatchScore } = useResumeStore();
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [isScoring, setIsScoring] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const handleScore = async (e) => {
    e.preventDefault();
    if (!selectedResumeId) {
      toast.error('Please select a resume');
      return;
    }
    if (!jobDescription.trim()) {
      toast.error('Please enter a job description');
      return;
    }
    setIsScoring(true);
    try {
      const score = await runJobMatchScore(selectedResumeId, jobDescription);
      setResult(score);
      toast.success('Job match score generated!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Scoring failed');
    } finally {
      setIsScoring(false);
    }
  };

  return (
    <PageContainer
      title="Job Matching"
      subtitle="Compare your resume against a specific job description."
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Input */}
        <div>
          <form onSubmit={handleScore} className="space-y-4">
            <Card>
              <label className="block text-sm font-medium text-text mb-1.5">Select Resume</label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-text
                  focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              >
                <option value="">Choose a resume...</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </Card>

            <Card>
              <label className="block text-sm font-medium text-text mb-1.5">Job Description</label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description here..."
                rows={12}
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-text
                  placeholder:text-text-secondary/60 resize-y
                  focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors text-sm"
              />
            </Card>

            <Button type="submit" isLoading={isScoring} size="lg" className="w-full">
              <HiOutlineBriefcase size={18} />
              Analyze Match
            </Button>
          </form>
        </div>

        {/* Right: Results */}
        <div>
          {result ? (
            <div className="space-y-4">
              <Card className="flex flex-col items-center py-8">
                <h3 className="font-semibold text-text mb-4">Job Match Score</h3>
                <div className="relative">
                  <ScoreRing score={result.overall_score} size={160} strokeWidth={10} />
                </div>
              </Card>

              {result.section_scores && Object.keys(result.section_scores).length > 0 && (
                <Card>
                  <h3 className="font-semibold text-text mb-4">Section Breakdown</h3>
                  <div className="space-y-3">
                    {Object.entries(result.section_scores).map(([key, val]) => {
                      const score = typeof val === 'object' && val !== null ? val.score : val;
                      const feedback = typeof val === 'object' && val !== null ? val.feedback : null;
                      return (
                        <div key={key}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-text capitalize">{key.replace(/_/g, ' ')}</span>
                            <span className="font-mono font-medium text-text">{score}</span>
                          </div>
                          <div className="h-2 bg-surface-alt rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ${score >= 75 ? 'bg-success' : score >= 50 ? 'bg-warning' : 'bg-error'}`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                          {feedback && <p className="text-xs text-text-secondary mt-1">{feedback}</p>}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              {result.keyword_matches && (
                <div className="grid grid-cols-1 gap-4">
                  <Card>
                    <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-success" /> Matched Keywords
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(result.keyword_matches.matched || []).map((kw) => (
                        <Badge key={kw} variant="success">{kw}</Badge>
                      ))}
                      {(!result.keyword_matches.matched || result.keyword_matches.matched.length === 0) && (
                        <p className="text-sm text-text-secondary">None found</p>
                      )}
                    </div>
                  </Card>

                  <Card>
                    <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-error" /> Missing Keywords
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(result.keyword_matches.missing || []).map((kw) => (
                        <Badge key={kw} variant="error">{kw}</Badge>
                      ))}
                      {(!result.keyword_matches.missing || result.keyword_matches.missing.length === 0) && (
                        <p className="text-sm text-text-secondary">No gaps!</p>
                      )}
                    </div>
                  </Card>
                </div>
              )}

              {result.ai_feedback && Object.keys(result.ai_feedback).length > 0 && (
                <Card>
                  <h3 className="font-semibold text-text mb-3">AI Recommendations</h3>
                  <div className="space-y-3">
                    {Object.entries(result.ai_feedback).map(([section, feedback]) => (
                      <div key={section}>
                        <h4 className="text-sm font-medium text-text capitalize mb-1">
                          {section.replace(/_/g, ' ')}
                        </h4>
                        <p className="text-sm text-text-secondary whitespace-pre-wrap">
                          {typeof feedback === 'string' ? feedback : JSON.stringify(feedback, null, 2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          ) : (
            <Card className="text-center py-16 h-full flex flex-col items-center justify-center">
              <HiOutlineBriefcase className="mx-auto text-text-secondary/30" size={56} />
              <p className="mt-4 text-text-secondary font-medium">Ready to match</p>
              <p className="text-sm text-text-secondary mt-1 max-w-xs">
                Select a resume and paste a job description to see how well they align.
              </p>
            </Card>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
