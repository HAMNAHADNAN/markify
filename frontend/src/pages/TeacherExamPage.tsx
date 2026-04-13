import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchTeacherExam, tokenStorage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, Users, BarChart3, FileText } from 'lucide-react';
import type { Exam } from '@/types/models';
import { toast } from 'sonner';
import BrandLogo from '@/components/BrandLogo';

export default function TeacherExamPage() {
  const { examId } = useParams<{ examId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const formatDateTime = (value?: Date) => value ? new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(value) : 'Not scheduled';

  useEffect(() => {
    const load = async () => {
      try {
        if (!examId) return;

        const token = tokenStorage.get();
        if (!token) {
          navigate('/login');
          return;
        }

        const nextExam = await fetchTeacherExam(token, examId);
        setExam(nextExam);
      } catch (err: any) {
        toast.error(err.message);
        navigate('/teacher');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [examId, navigate]);

  if (!user || user.role !== 'teacher') {
    navigate('/login');
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading exam details...</p>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="font-medium">Exam not found</p>
          <Button className="mt-4" onClick={() => navigate('/teacher')}>Back to dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate('/teacher')} title="Back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <BrandLogo variant="icon" className="h-10 w-10 object-contain" />
            <div>
              <div className="font-serif font-semibold text-lg leading-none">Markify</div>
              <div className="text-[11px] text-muted-foreground mt-1">Online Class Marker System</div>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.university} · {user.department}</p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8 animate-reveal-up">
          <p className="text-sm text-muted-foreground mb-2">Teacher Exam Details</p>
          <h2 className="mb-2">{exam.title}</h2>
          <p className="text-muted-foreground">{exam.description}</p>
          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            <div>Starts: {formatDateTime(exam.scheduledFor)}</div>
            <div>Deadline: {formatDateTime(exam.deadline)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Questions', value: exam.questions.length, icon: FileText, color: 'text-primary' },
            { label: 'Submissions', value: exam.submissionsCount, icon: Users, color: 'text-accent' },
            { label: 'Duration', value: `${exam.duration}m`, icon: Clock, color: 'text-success' },
          ].map((stat) => (
            <div key={stat.label} className="bg-card rounded-xl p-5 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">{stat.label}</span>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <p className="text-3xl font-semibold tab-nums">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="bg-card rounded-xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h3>Student Submissions</h3>
              <span className="text-sm text-muted-foreground">
                {exam.submissionsCount} submission{exam.submissionsCount === 1 ? '' : 's'}
              </span>
            </div>
            {exam.submissions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No student has submitted this exam yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted-foreground border-b">
                      <th className="pb-2 font-medium">Student</th>
                      <th className="pb-2 font-medium">Year</th>
                      <th className="pb-2 font-medium">Section</th>
                      <th className="pb-2 font-medium">Score</th>
                      <th className="pb-2 font-medium">Percent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exam.submissions.map((submission) => (
                      <tr key={submission.id} className="border-b last:border-0">
                        <td className="py-2 pr-3">
                          <div className="font-medium">{submission.studentName}</div>
                          <div className="text-xs text-muted-foreground">{submission.studentEmail}</div>
                        </td>
                        <td className="py-2 pr-3">{submission.year}</td>
                        <td className="py-2 pr-3">{submission.section}</td>
                        <td className="py-2 pr-3">{submission.score}/{submission.totalMarks}</td>
                        <td className="py-2">{submission.percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bg-card rounded-xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h3>Year / Section Report</h3>
              <BarChart3 className="w-4 h-4 text-primary" />
            </div>
            {exam.reportGroups.length === 0 ? (
              <p className="text-sm text-muted-foreground">Report will appear after students start submitting.</p>
            ) : (
              <div className="space-y-3">
                {exam.reportGroups.map((group) => (
                  <div key={`${group.year}-${group.section}`} className="rounded-lg border border-border bg-muted/20 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium">{group.year} Year · Section {group.section}</p>
                      <span className="text-xs text-muted-foreground">{group.studentCount} students</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Average Score</p>
                        <p className="font-medium">{group.averageScore}/{exam.totalMarks}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Average Percentage</p>
                        <p className="font-medium">{group.averagePercentage}%</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
