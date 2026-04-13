import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchStudentExam, submitStudentExam, tokenStorage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Clock, ArrowLeft, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Exam, Result } from '@/types/models';
import { toast } from 'sonner';
import BrandLogo from '@/components/BrandLogo';

export default function ExamPage() {
  const { examId } = useParams<{ examId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exam, setExam] = useState<Exam | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        if (!examId) return;

        const token = tokenStorage.get();
        if (!token) {
          navigate('/login');
          return;
        }

        const nextExam = await fetchStudentExam(token, examId);
        setExam(nextExam);
        setTimeLeft(nextExam.duration * 60);
      } catch (err: any) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [examId, navigate]);

  // Timer
  useEffect(() => {
    if (submitted || !exam) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [submitted, exam]);

  const handleSubmit = useCallback(() => {
    if (!exam || !user) return;

    const submit = async () => {
      try {
        const token = tokenStorage.get();
        if (!token) {
          navigate('/login');
          return;
        }

        const res = await submitStudentExam(token, exam.id, answers);
        setResult(res);
        setSubmitted(true);
        toast.success('Exam submitted successfully!');
      } catch (err: any) {
        toast.error(err.message);
      }
    };

    submit();
  }, [answers, exam, navigate, user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="font-medium">Loading exam...</p>
        </div>
      </div>
    );
  }

  if (!exam || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
          <p className="font-medium">Exam not found</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/student')}>Go back</Button>
        </div>
      </div>
    );
  }

  const question = exam.questions[currentQ];
  const totalQ = exam.questions.length;
  const answeredCount = Object.keys(answers).length;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  if (submitted && result) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md text-center animate-reveal-up">
          <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-success" />
          </div>
          <h2 className="mb-2">Exam Complete!</h2>
          <p className="text-muted-foreground mb-8">{exam.title}</p>

          <div className="bg-card rounded-2xl p-8 shadow-card-lg mb-6">
            <p className="text-6xl font-bold tab-nums mb-2" style={{ color: result.percentage >= 50 ? 'hsl(var(--success))' : 'hsl(var(--destructive))' }}>
              {result.percentage}%
            </p>
            <p className="text-muted-foreground">
              {result.score} out of {result.totalMarks} marks
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="bg-muted rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Questions</p>
              <p className="font-semibold tab-nums">{totalQ}</p>
            </div>
            <div className="bg-muted rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Answered</p>
              <p className="font-semibold tab-nums">{answeredCount}</p>
            </div>
            <div className="bg-muted rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Correct</p>
              <p className="font-semibold tab-nums">{result.score / (exam.totalMarks / totalQ)}</p>
            </div>
          </div>

          <Button onClick={() => navigate('/student')} className="w-full">
            <ArrowLeft className="mr-2 w-4 h-4" /> Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo variant="icon" className="h-8 w-8 object-contain" />
            <span className="text-sm font-medium truncate max-w-[200px]">{exam.title}</span>
          </div>
          <div className={`flex items-center gap-1.5 text-sm font-medium tab-nums ${timeLeft < 300 ? 'text-destructive' : 'text-muted-foreground'}`}>
            <Clock className="w-4 h-4" />
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Progress */}
        <div className="flex items-center justify-between mb-2 text-sm text-muted-foreground">
          <span>Question {currentQ + 1} of {totalQ}</span>
          <span>{answeredCount} answered</span>
        </div>
        <div className="w-full h-1.5 bg-muted rounded-full mb-8">
          <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${((currentQ + 1) / totalQ) * 100}%` }} />
        </div>

        {/* Question */}
        <div className="animate-fade-in" key={question.id}>
          <div className="bg-card rounded-2xl p-8 shadow-card mb-6">
            <span className="text-xs font-medium text-muted-foreground mb-3 block">{question.marks} marks</span>
            <p className="text-lg font-medium leading-relaxed">{question.text}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
            {question.options?.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => setAnswers(prev => ({ ...prev, [question.id]: idx }))}
                className={`p-4 rounded-xl border-2 text-left transition-all duration-150 active:scale-[0.98] ${
                  answers[question.id] === idx
                    ? 'border-primary bg-primary/5 shadow-card'
                    : 'border-border hover:border-primary/30 hover:shadow-card'
                }`}
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border text-xs font-medium mr-3 shrink-0" style={{
                  borderColor: answers[question.id] === idx ? 'hsl(var(--primary))' : undefined,
                  backgroundColor: answers[question.id] === idx ? 'hsl(var(--primary))' : undefined,
                  color: answers[question.id] === idx ? 'hsl(var(--primary-foreground))' : undefined,
                }}>
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="text-sm">{opt}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentQ(prev => Math.max(0, prev - 1))}
            disabled={currentQ === 0}
          >
            <ArrowLeft className="mr-1 w-4 h-4" /> Previous
          </Button>

          {currentQ < totalQ - 1 ? (
            <Button onClick={() => setCurrentQ(prev => prev + 1)}>
              Next <ArrowRight className="ml-1 w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} className="bg-success hover:bg-success/90">
              <CheckCircle2 className="mr-1 w-4 h-4" /> Submit Exam
            </Button>
          )}
        </div>

        {/* Question dots */}
        <div className="flex flex-wrap gap-2 justify-center mt-8">
          {exam.questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setCurrentQ(i)}
              className={`w-8 h-8 rounded-full text-xs font-medium transition-all ${
                i === currentQ
                  ? 'bg-primary text-primary-foreground'
                  : answers[q.id] !== undefined
                    ? 'bg-primary/15 text-primary'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
