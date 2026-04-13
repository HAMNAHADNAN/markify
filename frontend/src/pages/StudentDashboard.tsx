import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import { fetchStudentDashboard, tokenStorage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { LogOut, FileText, Trophy, Clock, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Exam, Result } from '@/types/models';
import { toast } from 'sonner';
import BrandLogo from '@/components/BrandLogo';

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [availableExams, setAvailableExams] = useState<Exam[]>([]);
  const [myResults, setMyResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  if (!user || user.role !== 'student') {
    navigate('/login');
    return null;
  }

  useEffect(() => {
    const load = async () => {
      try {
        const token = tokenStorage.get();
        if (!token) {
          navigate('/login');
          return;
        }

        const data = await fetchStudentDashboard(token);
        setAvailableExams(data.exams);
        setMyResults(data.results);
      } catch (err: any) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  // Group by course
  const courseMap = availableExams.reduce<Record<string, Exam[]>>((acc, exam) => {
    if (!acc[exam.course]) acc[exam.course] = [];
    acc[exam.course].push(exam);
    return acc;
  }, {});

  const attemptedExamIds = new Set(myResults.map(r => r.examId));
  const formatDateTime = (value?: Date) => value ? new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(value) : null;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrandLogo variant="icon" className="h-10 w-10 object-contain" />
            <div>
              <div className="font-serif font-semibold text-lg leading-none">Markify</div>
              <div className="text-[11px] text-muted-foreground mt-1">Online Class Marker System</div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.university} · {user.department} · {user.year} · Sec {user.section}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8 animate-reveal-up">
          <h2 className="mb-1">Welcome, {user.name.split(' ')[0]}</h2>
          <p className="text-muted-foreground">Here are your available exams, filtered by your academic profile.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Available Exams', value: availableExams.length, icon: FileText, color: 'text-primary' },
            { label: 'Completed', value: attemptedExamIds.size, icon: CheckCircle2, color: 'text-success' },
            { label: 'Avg Score', value: myResults.length ? `${Math.round(myResults.reduce((s, r) => s + r.percentage, 0) / myResults.length)}%` : '—', icon: Trophy, color: 'text-accent' },
          ].map((stat, i) => (
            <div key={stat.label} className={`bg-card rounded-xl p-5 shadow-card animate-reveal-up stagger-${i + 1}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">{stat.label}</span>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <p className="text-3xl font-semibold tab-nums">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Exams grouped by course */}
        {loading ? (
          <div className="bg-card rounded-xl p-12 text-center shadow-card animate-reveal-up stagger-4">
            <p className="text-sm text-muted-foreground">Loading exams...</p>
          </div>
        ) : Object.keys(courseMap).length === 0 ? (
          <div className="bg-card rounded-xl p-12 text-center shadow-card animate-reveal-up stagger-4">
            <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium mb-1">No exams available</p>
            <p className="text-sm text-muted-foreground">Exams for your university, department, year, and section will appear here.</p>
          </div>
        ) : (
          Object.entries(courseMap).map(([course, exams], gi) => (
            <div key={course} className={`mb-8 animate-reveal-up stagger-${Math.min(gi + 4, 5)}`}>
              <h3 className="mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                {course}
              </h3>
              <div className="space-y-3">
                {exams.map(exam => {
                  const attempted = attemptedExamIds.has(exam.id);
                  const result = myResults.find(r => r.examId === exam.id);
                  return (
                    <div key={exam.id} className="bg-card rounded-xl p-5 shadow-card hover:shadow-card-hover transition-shadow">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-base font-semibold truncate">{exam.title}</h3>
                            {attempted && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-success/10 text-success">
                                Completed
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{exam.description}</p>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{exam.duration} min</span>
                            <span>{exam.totalMarks} marks</span>
                            <span>{exam.questions.length} questions</span>
                            <span>by {exam.teacherName}</span>
                            {formatDateTime(exam.deadline) && <span>Deadline: {formatDateTime(exam.deadline)}</span>}
                          </div>
                        </div>
                        <div className="shrink-0">
                          {attempted ? (
                            <div className="text-right">
                              <p className="text-2xl font-semibold tab-nums">{result?.percentage}%</p>
                              <p className="text-xs text-muted-foreground">{result?.score}/{result?.totalMarks}</p>
                            </div>
                          ) : (
                            <Button size="sm" onClick={() => navigate(`/exam/${exam.id}`)}>
                              Start <ArrowRight className="ml-1 w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
