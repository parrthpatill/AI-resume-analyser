import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  HiOutlineDocumentText,
  HiOutlineChartBar,
  HiOutlineLightBulb,
  HiOutlineKey,
  HiOutlineClock,
  HiOutlineArrowLeft,
  HiOutlinePencil,
  HiOutlineCheck,
  HiOutlineX,
  HiOutlineSparkles,
  HiOutlineUpload,
} from 'react-icons/hi';
import { useResumeStore } from '../stores/resumeStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ScoreRing } from '../components/ui/ScoreRing';
import { VersionUploadModal } from '../components/versions/VersionUploadModal';
import { ScoreProgression } from '../components/versions/ScoreProgression';
import { VersionDiffView } from '../components/versions/VersionDiffView';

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
      <div className="h-2.5 bg-surface-alt rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${getColor(score)}`}
          style={{ width: `${score}%` }}
        />
      </div>
      {feedback && <p className="text-xs text-text-secondary mt-1.5">{feedback}</p>}
    </div>
  );
}

function InlineEditTitle({ value, onSave }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === value) {
      setDraft(value);
      setIsEditing(false);
      return;
    }
    try {
      await onSave(trimmed);
      setIsEditing(false);
      toast.success('Resume renamed!');
    } catch {
      toast.error('Failed to rename');
      setDraft(value);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') {
      setDraft(value);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleSave}
          className="text-2xl font-bold text-white bg-white/15 backdrop-blur-sm rounded-lg px-3 py-1
            border border-white/30 focus:outline-none focus:ring-2 focus:ring-white/40
            placeholder:text-white/50 min-w-0"
          placeholder="Resume name..."
        />
        <button onClick={handleSave} className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors">
          <HiOutlineCheck size={18} />
        </button>
        <button
          onClick={() => { setDraft(value); setIsEditing(false); }}
          className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors"
        >
          <HiOutlineX size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 group">
      <h1 className="text-2xl font-bold text-white">{value}</h1>
      <button
        onClick={() => setIsEditing(true)}
        className="p-1.5 rounded-lg bg-white/0 group-hover:bg-white/15 text-white/50 group-hover:text-white
          transition-all duration-200"
        title="Rename resume"
      >
        <HiOutlinePencil size={16} />
      </button>
    </div>
  );
}

export function ResumeDetail() {
  const { id } = useParams();
  const {
    currentResume,
    scores,
    versions,
    diff,
    isDiffLoading,
    isLoading,
    fetchResume,
    fetchScoreHistory,
    fetchVersions,
    fetchDiff,
    clearDiff,
    runGeneralScore,
    runVersionScore,
    renameResume,
  } = useResumeStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [isScoring, setIsScoring] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [comparingVersions, setComparingVersions] = useState(null); // { from, to }
  const [scoringVersionId, setScoringVersionId] = useState(null);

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

  const handleRename = (newName) => renameResume(id, newName);

  if (isLoading || !currentResume) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6 lg:p-8">
          <div className="flex justify-center py-16">
            <div className="animate-spin h-8 w-8 border-3 border-primary border-t-transparent rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      {/* Hero header with warm gradient */}
      <div className="bg-gradient-to-br from-primary via-primary-hover to-accent">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 pt-6 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <Link
                to="/resumes"
                className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
              >
                <HiOutlineArrowLeft size={14} />
                Back to resumes
              </Link>
              <InlineEditTitle value={currentResume.name} onSave={handleRename} />
              <div className="flex items-center gap-3 text-white/60 text-sm">
                <span>{currentResume.original_filename}</span>
                <span>&middot;</span>
                <span>Uploaded {new Date(currentResume.created_at).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Button
                onClick={handleRunScore}
                isLoading={isScoring}
                className="!bg-white/15 hover:!bg-white/25 !text-white backdrop-blur-sm border border-white/20"
              >
                <HiOutlineSparkles size={16} />
                Run ATS Score
              </Button>
            </div>
          </div>

          {/* Quick stats in header */}
          {latestScore && (
            <div className="flex items-center gap-6 mt-6 pt-5 border-t border-white/15">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <span className="font-mono font-bold text-white text-lg">{latestScore.overall_score}</span>
                </div>
                <div>
                  <p className="text-white/90 text-sm font-medium">Latest Score</p>
                  <p className="text-white/50 text-xs">{new Date(latestScore.scored_at).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <span className="font-mono font-bold text-white text-lg">{scores.length}</span>
                </div>
                <p className="text-white/90 text-sm font-medium">Scores</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <span className="font-mono font-bold text-white text-lg">{versions.length}</span>
                </div>
                <p className="text-white/90 text-sm font-medium">Versions</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-8 pb-8">
        {/* Tabs — warm pill style */}
        <div className="flex gap-1.5 -mt-5 mb-8 overflow-x-auto pb-1">
          {tabs.map(({ id: tabId, label, icon: Icon }) => (
            <button
              key={tabId}
              onClick={() => setActiveTab(tabId)}
              className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-full transition-all duration-200 whitespace-nowrap shadow-sm
                ${activeTab === tabId
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-surface text-text-secondary hover:text-text hover:bg-surface-alt border border-border'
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
              <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                <HiOutlineDocumentText size={18} className="text-primary" />
                Extracted Text Preview
              </h3>
              <div className="max-h-96 overflow-y-auto text-sm text-text-secondary whitespace-pre-wrap leading-relaxed bg-gradient-to-b from-surface-alt to-surface-alt/50 rounded-xl p-5 border border-border/50">
                {currentResume.extracted_text || 'No text extracted yet.'}
              </div>
            </Card>

            <div className="space-y-4">
              {latestScore ? (
                <Card className="flex flex-col items-center bg-gradient-to-br from-surface to-surface-alt py-8">
                  <h3 className="font-semibold text-text mb-4">Latest Score</h3>
                  <ScoreRing score={latestScore.overall_score} size={130} strokeWidth={10} />
                  <p className="text-xs text-text-secondary mt-4">
                    {new Date(latestScore.scored_at).toLocaleDateString()}
                  </p>
                </Card>
              ) : (
                <Card className="text-center py-10 bg-gradient-to-br from-surface to-primary-light/20">
                  <div className="w-14 h-14 rounded-2xl bg-primary-light mx-auto flex items-center justify-center mb-3">
                    <HiOutlineChartBar className="text-primary" size={24} />
                  </div>
                  <p className="font-medium text-text">No scores yet</p>
                  <p className="text-sm text-text-secondary mt-1">See how your resume stacks up</p>
                  <Button size="sm" className="mt-4" onClick={handleRunScore} isLoading={isScoring}>
                    <HiOutlineSparkles size={14} />
                    Run first score
                  </Button>
                </Card>
              )}

              <Card>
                <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                  <HiOutlineDocumentText size={16} className="text-accent" />
                  Details
                </h3>
                <dl className="text-sm space-y-3">
                  <div className="flex justify-between items-center">
                    <dt className="text-text-secondary">Uploaded</dt>
                    <dd className="text-text font-medium">{new Date(currentResume.created_at).toLocaleDateString()}</dd>
                  </div>
                  <div className="h-px bg-border/60" />
                  <div className="flex justify-between items-center">
                    <dt className="text-text-secondary">Versions</dt>
                    <dd className="text-text font-medium font-mono">{versions.length}</dd>
                  </div>
                  <div className="h-px bg-border/60" />
                  <div className="flex justify-between items-center">
                    <dt className="text-text-secondary">Scores</dt>
                    <dd className="text-text font-medium font-mono">{scores.length}</dd>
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
                <Card className="flex flex-col items-center justify-center bg-gradient-to-br from-surface to-surface-alt py-10">
                  <h3 className="font-semibold text-text mb-5">Overall Score</h3>
                  <ScoreRing score={latestScore.overall_score} size={160} strokeWidth={10} />
                </Card>

                <Card className="lg:col-span-2">
                  <h3 className="font-semibold text-text mb-5 flex items-center gap-2">
                    <HiOutlineChartBar size={18} className="text-primary" />
                    Section Scores
                  </h3>
                  <div className="space-y-5">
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
              <Card className="text-center py-16 bg-gradient-to-br from-surface to-primary-light/20">
                <div className="w-16 h-16 rounded-2xl bg-primary-light mx-auto flex items-center justify-center mb-4">
                  <HiOutlineChartBar className="text-primary" size={28} />
                </div>
                <p className="font-medium text-text text-lg">No ATS score yet</p>
                <p className="text-sm text-text-secondary mt-1">Let's see how your resume performs</p>
                <Button className="mt-5" onClick={handleRunScore} isLoading={isScoring}>
                  <HiOutlineSparkles size={16} />
                  Generate ATS Score
                </Button>
              </Card>
            )}

            {scores.length > 1 && (
              <Card className="mt-6">
                <h3 className="font-semibold text-text mb-4 flex items-center gap-2">
                  <HiOutlineClock size={18} className="text-accent" />
                  Score History
                </h3>
                <div className="space-y-1">
                  {scores.map((s) => (
                    <div key={s.id} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-surface-alt transition-colors">
                      <span className="text-sm text-text-secondary">
                        {new Date(s.scored_at).toLocaleDateString()} &middot;{' '}
                        <span className="font-medium text-text">{s.job_description ? 'Job Match' : 'General'}</span>
                        {s.version_num && (
                          <span className="ml-1.5 text-text-secondary/70">v{s.version_num}</span>
                        )}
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
            {latestScore?.ai_feedback?.top_improvements?.length > 0 ? (
              <Card>
                <h3 className="font-semibold text-text mb-4 flex items-center gap-2">
                  <HiOutlineLightBulb size={18} className="text-warning" />
                  AI Recommendations
                </h3>
                <ul className="space-y-3">
                  {latestScore.ai_feedback.top_improvements.map((tip, i) => (
                    <li key={i} className="flex gap-3 p-3 rounded-lg bg-surface-alt/60 text-sm">
                      <span className="w-6 h-6 rounded-full bg-primary-light text-primary flex items-center justify-center font-semibold text-xs shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-text-secondary leading-relaxed">{tip}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : (
              <Card className="text-center py-16 bg-gradient-to-br from-surface to-primary-light/20">
                <div className="w-16 h-16 rounded-2xl bg-warning/10 mx-auto flex items-center justify-center mb-4">
                  <HiOutlineLightBulb className="text-warning" size={28} />
                </div>
                <p className="font-medium text-text text-lg">No AI feedback yet</p>
                <p className="text-sm text-text-secondary mt-1">Run an ATS score to get personalized improvement tips</p>
                <Button className="mt-5" onClick={handleRunScore} isLoading={isScoring}>
                  <HiOutlineSparkles size={16} />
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
                    <span className="w-2.5 h-2.5 rounded-full bg-success" /> Matched Keywords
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
                    <span className="w-2.5 h-2.5 rounded-full bg-error" /> Missing Keywords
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
              <Card className="text-center py-16 bg-gradient-to-br from-surface to-primary-light/20">
                <div className="w-16 h-16 rounded-2xl bg-success/10 mx-auto flex items-center justify-center mb-4">
                  <HiOutlineKey className="text-success" size={28} />
                </div>
                <p className="font-medium text-text text-lg">No keyword analysis yet</p>
                <p className="text-sm text-text-secondary mt-1">Run a score to identify keyword gaps</p>
                <Button className="mt-5" onClick={handleRunScore} isLoading={isScoring}>
                  <HiOutlineSparkles size={16} />
                  Analyze Keywords
                </Button>
              </Card>
            )}
          </div>
        )}

        {activeTab === 'versions' && (
          <div className="space-y-5">
            {/* Upload button */}
            <div className="flex justify-end">
              <Button onClick={() => setShowUploadModal(true)}>
                <HiOutlineUpload size={16} />
                Upload New Version
              </Button>
            </div>

            {/* Score progression chart */}
            <ScoreProgression versions={versions} />

            {/* Diff view */}
            {comparingVersions && (
              <VersionDiffView
                fromVersion={comparingVersions.from}
                toVersion={comparingVersions.to}
                onClose={() => {
                  setComparingVersions(null);
                  clearDiff();
                }}
              />
            )}

            {/* Version cards */}
            {versions.length === 0 ? (
              <Card className="text-center py-16 bg-gradient-to-br from-surface to-primary-light/20">
                <div className="w-16 h-16 rounded-2xl bg-primary-light mx-auto flex items-center justify-center mb-4">
                  <HiOutlineClock className="text-primary" size={28} />
                </div>
                <p className="font-medium text-text text-lg">No version history</p>
                <p className="text-sm text-text-secondary mt-1">Upload a new version to start tracking improvements</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {versions.map((v, i) => {
                  const prevVersion = versions[i + 1]; // versions sorted desc
                  const isComparing =
                    comparingVersions?.to === v.version_num;

                  return (
                    <Card
                      key={v.id}
                      className={`transition-all hover:shadow-md ${
                        i === 0
                          ? 'border-primary/30 bg-gradient-to-r from-primary-light/10 to-surface'
                          : ''
                      } ${isComparing ? 'ring-2 ring-primary/30' : ''}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          i === 0 ? 'bg-primary text-white' : 'bg-primary-light text-primary'
                        }`}>
                          <span className="font-mono font-bold text-sm">v{v.version_num}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-text">{v.change_note || 'No change note'}</p>
                            {i === 0 && <Badge variant="primary">Latest</Badge>}
                          </div>
                          <p className="text-sm text-text-secondary">
                            {new Date(v.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {v.score != null && (
                            <Badge variant={v.score >= 75 ? 'success' : v.score >= 50 ? 'warning' : 'error'}>
                              {v.score}
                            </Badge>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={scoringVersionId === v.id}
                            disabled={scoringVersionId !== null}
                            onClick={async () => {
                              setScoringVersionId(v.id);
                              try {
                                await runVersionScore(id, v.id);
                                toast.success(`v${v.version_num} scored!`);
                              } catch (err) {
                                toast.error(err.response?.data?.detail || 'Scoring failed');
                              } finally {
                                setScoringVersionId(null);
                              }
                            }}
                          >
                            <HiOutlineSparkles size={14} />
                            {v.score != null ? 'Re-score' : 'Score'}
                          </Button>
                          {prevVersion && (
                            <Button
                              variant={isComparing ? 'primary' : 'outline'}
                              size="sm"
                              onClick={() => {
                                if (isComparing) {
                                  setComparingVersions(null);
                                  clearDiff();
                                } else {
                                  const from = prevVersion.version_num;
                                  const to = v.version_num;
                                  setComparingVersions({ from, to });
                                  fetchDiff(id, from, to);
                                }
                              }}
                            >
                              {isComparing ? 'Hide Diff' : 'Compare'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Upload modal */}
            {showUploadModal && (
              <VersionUploadModal
                resumeId={id}
                onClose={() => setShowUploadModal(false)}
                onUploaded={() => {
                  fetchVersions(id);
                  fetchResume(id);
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
