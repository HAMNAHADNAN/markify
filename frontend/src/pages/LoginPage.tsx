import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'teacher' ? '/teacher' : '/student', { replace: true });
    }
  }, [navigate, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}`);
      navigate(user.role === 'teacher' ? '/teacher' : '/student');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12" style={{ background: 'var(--hero-gradient)' }}>
        <div className="max-w-md animate-reveal-up">
          <div className="inline-block rounded-3xl bg-white/95 p-4 shadow-card mb-8">
            <BrandLogo variant="full" className="h-28 w-auto object-contain" />
          </div>
          <h1 className="text-primary-foreground mb-4" style={{ fontSize: '2.5rem', lineHeight: 1.1 }}>
            Assessments that actually work.
          </h1>
          <p className="text-primary-foreground/80 text-lg leading-relaxed text-pretty">
            Create, distribute, and evaluate exams across universities, organized by department, year, and section.
          </p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm animate-reveal-up stagger-1">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <BrandLogo variant="full" className="h-16 w-auto object-contain" />
          </div>

          <h2 className="mb-1">Sign in</h2>
          <p className="text-muted-foreground mb-8">Enter your credentials to continue</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@university.edu"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                className="h-11"
              />
            </div>

            <Button type="submit" className="w-full h-11" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
              {!loading && <ArrowRight className="ml-2 w-4 h-4" />}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Don't have an account?{' '}
            <button onClick={() => navigate('/signup')} className="text-primary font-medium hover:underline">
              Create one
            </button>
          </p>

          {/* <div className="mt-8 p-4 rounded-lg bg-muted/60 border border-border">
            <p className="text-xs font-medium text-muted-foreground mb-2">Project flow</p>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>Create an account first if your MySQL database is empty.</p>
              <p>After signup, the verification page shows the 6-digit code returned by the backend.</p>
            </div>
          </div> */}
        </div>
      </div>
    </div>
  );
}
