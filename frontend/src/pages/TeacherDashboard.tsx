import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import { fetchTeacherExams, tokenStorage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { LogOut, Plus, FileText, Users, BarChart3, Clock, ArrowRight } from 'lucide-react';
import type { Exam } from '@/types/models';
import CreateExamDialog from '@/components/CreateExamDialog';
import { toast } from 'sonner';
import BrandLogo from '@/components/BrandLogo';

export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  if (!user || user.role !== 'teacher') {
    navigate('/login');
    return null;
  }

  const myExams = exams.filter((e) => e.teacherId === user.id);
  const publishedCount = myExams.filter((e) => e.isPublished).length;
  const totalStudents = myExams.reduce((sum, exam) => sum + exam.submissionsCount, 0);
  const formatDateTime = (value?: Date) => value ? new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(value) : 'Not scheduled';
  const getExamStatus = (exam: Exam) => {
    const now = Date.now();
    if (exam.deadline && exam.deadline.getTime() < now) {
      return { label: 'Closed', className: 'bg-muted text-muted-foreground' };
    }
    if (exam.scheduledFor && exam.scheduledFor.getTime() > now) {
      return { label: 'Scheduled', className: 'bg-primary/10 text-primary' };
    }
    return { label: 'Live', className: 'bg-success/10 text-success' };
  };

  useEffect(() => {
    const load = async () => {
      try {
        const token = tokenStorage.get();
        if (!token) {
          navigate('/login');
          return;
        }

        const nextExams = await fetchTeacherExams(token);
        setExams(nextExams);
      } catch (err: any) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  const handleExamCreated = (exam: Exam) => {
    setExams((prev) => [exam, ...prev]);
    setShowCreate(false);
  };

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
              <p className="text-xs text-muted-foreground">{user.university} · {user.department}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8 animate-reveal-up">
          <h2 className="mb-1">Good {new Date().getHours() < 12 ? 'morning' : 'afternoon'}, {user.name.split(' ')[0]}</h2>
          <p className="text-muted-foreground">Manage your exams and open each exam to inspect submissions and reports.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total Exams', value: myExams.length, icon: FileText, color: 'text-primary' },
            { label: 'Published', value: publishedCount, icon: BarChart3, color: 'text-success' },
            { label: 'Submissions', value: totalStudents, icon: Users, color: 'text-accent' },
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

        <div className="flex items-center justify-between mb-4 animate-reveal-up stagger-4">
          <h3>Your Exams</h3>
          <Button onClick={() => setShowCreate(true)} size="sm">
            <Plus className="w-4 h-4 mr-1" /> New Exam
          </Button>
        </div>

        <div className="space-y-3 animate-reveal-up stagger-5">
          {loading ? (
            <div className="bg-card rounded-xl p-12 text-center shadow-card">
              <p className="text-muted-foreground">Loading exams...</p>
            </div>
          ) : myExams.length === 0 ? (
            <div className="bg-card rounded-xl p-12 text-center shadow-card">
              <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground font-medium mb-1">No exams yet</p>
              <p className="text-sm text-muted-foreground mb-4">Create your first exam to get started.</p>
              <Button onClick={() => setShowCreate(true)} size="sm">
                <Plus className="w-4 h-4 mr-1" /> Create Exam
              </Button>
            </div>
          ) : (
            myExams.map((exam) => {
              const status = getExamStatus(exam);
              return (
              <div key={exam.id} className="bg-card rounded-xl p-5 shadow-card hover:shadow-card-hover transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-base font-semibold truncate">{exam.title}</h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{exam.description}</p>
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span className="bg-muted px-2 py-1 rounded">{exam.course}</span>
                      <span className="bg-muted px-2 py-1 rounded">{exam.university}</span>
                      <span className="bg-muted px-2 py-1 rounded">{exam.department}</span>
                      <span className="bg-muted px-2 py-1 rounded">
                        {exam.targetYears.join(', ')} Year · Section {exam.targetSections.join(', ')}
                      </span>
                    </div>
                    <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                      <div>Starts: {formatDateTime(exam.scheduledFor)}</div>
                      <div>Deadline: {formatDateTime(exam.deadline)}</div>
                    </div>
                    <div className="mt-3 text-xs text-muted-foreground">
                      {exam.submissionsCount} submission{exam.submissionsCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-3 shrink-0">
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{exam.duration}m</span>
                    </div>
                    <Button size="sm" onClick={() => navigate(`/teacher/exam/${exam.id}`)}>
                      View Details <ArrowRight className="ml-1 w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>
      </main>

      <CreateExamDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={handleExamCreated}
        teacher={user}
      />
    </div>
  );
}
