import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, GraduationCap, ClipboardCheck, BarChart3, Shield } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import BrandLogo from '@/components/BrandLogo';

export default function Index() {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate(user.role === 'teacher' ? '/teacher' : '/student', { replace: true });
    }
  }, [navigate, user]);

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BrandLogo variant="icon" className="h-10 w-10 object-contain" />
          <div>
            <div className="font-serif font-semibold text-lg leading-none">Markify</div>
            <div className="text-[11px] text-muted-foreground leading-none mt-1">Online Class Marker System</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate('/login')}>Sign in</Button>
          <Button onClick={() => navigate('/signup')}>Get Started</Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-24 animate-reveal-up">
        <div className="max-w-2xl">
          <BrandLogo variant="full" className="h-28 w-auto object-contain mb-6" />
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/8 text-primary text-sm font-medium mb-6">
            <Shield className="w-3.5 h-3.5" />
            University-grade assessment platform
          </div>
          <h1 className="mb-5 text-balance" style={{ fontSize: 'clamp(2.25rem, 5vw, 3.5rem)', lineHeight: 1.08 }}>
            Exams organized the way universities actually work.
          </h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-lg text-pretty leading-relaxed">
            Markify is an Online Class Marker System for creating and distributing assessments by university, department, year, and section. Students see only what's relevant to them.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => navigate('/signup')} className="h-12 px-6">
              Create an Account <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/login')} className="h-12 px-6">
              Sign in
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: GraduationCap,
              title: 'Smart Targeting',
              desc: 'Exams reach the right students — filtered by university, department, year, section, and course.',
            },
            {
              icon: ClipboardCheck,
              title: 'Instant Evaluation',
              desc: 'MCQ exams are auto-graded the moment a student submits. Results available immediately.',
            },
            {
              icon: BarChart3,
              title: 'Clear Results',
              desc: 'Students and teachers see scores, percentages, and performance breakdowns at a glance.',
            },
          ].map((feature, i) => (
            <div
              key={feature.title}
              className={`bg-card rounded-xl p-6 shadow-card hover:shadow-card-hover transition-shadow animate-reveal-up stagger-${i + 2}`}
            >
              <div className="w-10 h-10 rounded-lg bg-primary/8 flex items-center justify-center mb-4">
                <feature.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-base font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <BrandLogo variant="icon" className="h-7 w-7 object-contain" />
            <span>Markify</span>
          </div>
          <p>©2026 Markify. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  );
}
