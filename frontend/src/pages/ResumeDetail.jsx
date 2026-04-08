import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  HiOutlineDocumentText,
  HiOutlineChartBar,
  HiOutlineLightBulb,
  HiOutlineKey,
  HiOutlineClock,
  HiOutlineArrowLeft,
} from 'react-icons/hi';
import { useResumeStore } from '../stores/resumeStore';
import { PageContainer } from '../components/layout/PageContainer';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ScoreRing } from '../components/ui/ScoreRing';

const tabs = [
  { id: 'overview', label: 'Overview', icon: HiOutlineDocumentText },
  { id: 'score', label: 'ATS Score', icon: HiOutlineChartBar },
  { id: 'feedback', label: 'AI Feedback', icon: HiOutlineLightBulb },
  { id: 'keywords', label: 'Keywords', icon: HiOutlineKey },
  { id: 'versions', label: 'Versions', icon: HiOutlineClock },
];

function SectionScoreBar({ label, data }) {
  const score = typeof data === 'object' && data !== null ? data.score : data;
  const feedback = typeof data === 'object' && data !== null ? data.feedback : null;
  const getColor = (s) => {
    if (s >= 75) return 'bg-success';
    if (s >= 50) return 'bg-warning';
    return 'bg-error';
  };
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-text capitalize">{label.replace(/_/g, ' ')}</span>
        <span className="font-mono font-medium text-text">{score}</span>
      </div>
      <div className="h-2 bg-surface-alt rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${getColor(score)}`}
          style={{ width: `${score}%` }}
        />
      </div>
      {feedback && <p className="text-xs text-text-secondary mt-1">{feedback}</p>}
    </div>
  );
}

export function ResumeDetail() {
  const { id } = useParams();
  const {
    currentResume,
    scores,
    versions,
    isLoading,
    fetchResume,
    fetchScoreHistory,
    fetchVersions,
    runGeneralScore,
  } = useResumeStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [isScoring, setIsScoring] = useState(false);

  useEffect(() => {
    fetchResume(id);
    fetchScoreHistory(id);
    fetchVersions(id);
  }, [id, fetchResume, fetchScoreHistory, fetchVersions]);

  const latestScore = scores[0] || null;

  const handleRunScore = async () => {
    setIsScoring(true);
    try {
      await runGeneralScore(id);
      toast.success('Score generated!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Scoring failed');
    } finally {
      setIsScoring(false);
    }
  };

  if (isLoading || !currentResume) {
    return (
      <PageContainer>
        <div className="flex justify-center py-16">
          <div className="animate-spin h-8 w-8 border-3 border-primary border-t-transparent rounded-full" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title={currentResume.name}
      subtitle={currentResume.original_filename}
      actions={
        <div className="flex items-center gap-3">
          <Link to="/resumes">
            <Button variant="ghost" size="sm">
              <HiOutlineArrowLeft size={16} /> Back
            </Button>
          </Link>
          <Button onClick={handleRunScore} isLoading={isScoring}>
            Run ATS Score
          </Button>
        </div>
      }
    >
      {/* Tabs */}
      <div className="flex gap-1 border-b border-border mb-6 overflow-x-auto">
        {tabs.map(({ id: tabId, label, icon: Icon }) => (
          <button
            key={tabId}
            onClick={() => setActiveTab(tabId)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap
              ${activeTab === tabId
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text'
              }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <h3 className="font-semibold text-text mb-3">Extracted Text Preview</h3>
            <div className="max-h-96 overflow-y-auto text-sm text-text-secondary whitespace-pre-wrap leading-relaxed bg-surface-alt rounded-lg p-4">
              {currentResume.extracted_text || 'No text extracted yet.'}
            </div>
          </Card>

          <div className="space-y-4">
            {latestScore ? (
              <Card className="flex flex-col items-center">
                <h3 className="font-semibold text-text mb-4">Latest Score</h3>
                <div className="relative">
                  <ScoreRing score={latestScore.overall_score} />
                </div>
                <p className="text-xs text-text-secondary mt-3">
                  {new Date(latestScore.scored_at).toLocaleDateString()}
                </p>
              </Card>
            ) : (
              <Card className="text-center py-8">
                <HiOutlineChartBar className="mx-auto text-text-secondary/40" size={32} />
                <p className="text-sm text-text-secondary mt-2">No scores yet</p>
                <Button size="sm" className="mt-3" onClick={handleRunScore} isLoading={isScoring}>
                  Run first score
                </Button>
              </Card>
            )}

            <Card>
              <h3 className="font-semibold text-text mb-2">Details</h3>
              <dl className="text-sm space-y-2">
                <div className="flex justify-between">
                  <dt className="text-text-secondary">Uploaded</dt>
                  <dd className="text-text">{new Date(currentResume.created_at).toLocaleDateString()}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-text-secondary">Versions</dt>
                  <dd className="text-text">{versions.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-text-secondary">Scores</dt>
                  <dd className="text-text">{scores.length}</dd>
                </div>
              </dl>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'score' && (
        <div>
          {latestScore ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="flex flex-col items-center justify-center">
                <h3 className="font-semibold text-text mb-4">Overall Score</h3>
                <div className="relative">
                  <ScoreRing score={latestScore.overall_score} size={160} strokeWidth={10} />
                </div>
              </Card>

              <Card className="lg:col-span-2">
                <h3 className="font-semibold text-text mb-4">Section Scores</h3>
                <div className="space-y-4">
                  {latestScore.section_scores && Object.entries(latestScore.section_scores).map(([key, val]) => (
                    <SectionScoreBar key={key} label={key} data={val} />
                  ))}
                  {(!latestScore.section_scores || Object.keys(latestScore.section_scores).length === 0) && (
                    <p className="text-sm text-text-secondary">No section breakdown available.</p>
                  )}
                </div>
              </Card>
            </div>
          ) : (
            <Card className="text-center py-12">
              <HiOutlineChartBar className="mx-auto text-text-secondary/40" size={48} />
              <p className="mt-4 text-text-secondary">No ATS score yet</p>
              <Button className="mt-4" onClick={handleRunScore} isLoading={isScoring}>
                Generate ATS Score
              </Button>
            </Card>
          )}

          {scores.length > 1 && (
            <Card className="mt-6">
              <h3 className="font-semibold text-text mb-4">Score History</h3>
              <div className="space-y-2">
                {scores.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <span className="text-sm text-text-secondary">
                      {new Date(s.scored_at).toLocaleDateString()} &middot;{' '}
                      {s.job_description ? 'Job Match' : 'General'}
                    </span>
                    <Badge variant={s.overall_score >= 75 ? 'success' : s.overall_score >= 50 ? 'warning' : 'error'}>
                      {s.overall_score}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'feedback' && (
        <div>
          {latestScore?.ai_feedback ? (
            <div className="space-y-4">
              {Object.entries(latestScore.ai_feedback).map(([section, feedback]) => (
                <Card key={section}>
                  <h3 className="font-semibold text-text capitalize mb-2">
                    {section.replace(/_/g, ' ')}
                  </h3>
                  <p className="text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">
                    {typeof feedback === 'string' ? feedback : JSON.stringify(feedback, null, 2)}
                  </p>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <HiOutlineLightBulb className="mx-auto text-text-secondary/40" size={48} />
              <p className="mt-4 text-text-secondary">No AI feedback yet</p>
              <p className="text-sm text-text-secondary mt-1">Run an ATS score to get section-by-section feedback.</p>
              <Button className="mt-4" onClick={handleRunScore} isLoading={isScoring}>
                Generate Feedback
              </Button>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'keywords' && (
        <div>
          {latestScore?.keyword_matches ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-success" /> Matched Keywords
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(latestScore.keyword_matches.matched || []).map((kw) => (
                    <Badge key={kw} variant="success">{kw}</Badge>
                  ))}
                  {(!latestScore.keyword_matches.matched || latestScore.keyword_matches.matched.length === 0) && (
                    <p className="text-sm text-text-secondary">No matched keywords found.</p>
                  )}
                </div>
              </Card>

              <Card>
                <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-error" /> Missing Keywords
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(latestScore.keyword_matches.missing || []).map((kw) => (
                    <Badge key={kw} variant="error">{kw}</Badge>
                  ))}
                  {(!latestScore.keyword_matches.missing || latestScore.keyword_matches.missing.length === 0) && (
                    <p className="text-sm text-text-secondary">No missing keywords!</p>
                  )}
                </div>
              </Card>
            </div>
          ) : (
            <Card className="text-center py-12">
              <HiOutlineKey className="mx-auto text-text-secondary/40" size={48} />
              <p className="mt-4 text-text-secondary">No keyword analysis yet</p>
              <p className="text-sm text-text-secondary mt-1">Run a score to identify keyword gaps.</p>
              <Button className="mt-4" onClick={handleRunScore} isLoading={isScoring}>
                Analyze Keywords
              </Button>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'versions' && (
        <div>
          {versions.length === 0 ? (
            <Card className="text-center py-12">
              <HiOutlineClock className="mx-auto text-text-secondary/40" size={48} />
              <p className="mt-4 text-text-secondary">No version history</p>
              <p className="text-sm text-text-secondary mt-1">Upload a new version to track changes.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {versions.map((v) => (
                <Card key={v.id} className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center shrink-0">
                    <span className="font-mono font-bold text-primary text-sm">v{v.version_num}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text">{v.change_note || 'No change note'}</p>
                    <p className="text-sm text-text-secondary">
                      {new Date(v.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
