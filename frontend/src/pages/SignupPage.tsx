import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { universities, departments, years, sections } from '@/lib/mock-data';
import type { AcademicYear, Section } from '@/types/models';
import BrandLogo from '@/components/BrandLogo';

export default function SignupPage() {
  const { signup, user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '' as 'student' | 'teacher' | '',
    university: '',
    department: '',
    year: '' as AcademicYear | '',
    section: '' as Section | '',
  });

  useEffect(() => {
    if (user) {
      navigate(user.role === 'teacher' ? '/teacher' : '/student', { replace: true });
    }
  }, [navigate, user]);

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  const handleNext = () => {
    if (!form.name || !form.email || !form.password || !form.role) {
      toast.error('Please fill in all fields');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.university || !form.department) {
      toast.error('Please fill in your academic details');
      return;
    }
    if (form.role === 'student' && (!form.year || !form.section)) {
      toast.error('Please select year and section for the student account');
      return;
    }
    setLoading(true);
    try {
      await signup({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role as 'student' | 'teacher',
        university: form.university,
        department: form.department,
        ...(form.role === 'student'
          ? {
              year: form.year as AcademicYear,
              section: form.section as Section,
            }
          : {}),
      });
      navigate('/verify');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <div className="w-full max-w-md animate-reveal-up">
        <div className="flex items-center gap-2 mb-4">
          <BrandLogo variant="full" className="h-28 w-auto object-contain" />
        </div>

        <h2 className="mb-1">Create your account</h2>
        <p className="text-muted-foreground mb-8">
          {step === 1 ? 'Step 1: Personal details' : 'Step 2: Academic details'}
        </p>

        {/* Progress */}
        <div className="flex gap-2 mb-8">
          <div className={`h-1 flex-1 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-muted'}`} />
          <div className={`h-1 flex-1 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-muted'}`} />
        </div>

        <form onSubmit={step === 2 ? handleSubmit : (e) => { e.preventDefault(); handleNext(); }} className="space-y-5">
          {step === 1 ? (
            <>
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input value={form.name} onChange={e => update('name', e.target.value)} placeholder="Your full name" required className="h-11" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={e => update('email', e.target.value)} placeholder="you@university.edu" required className="h-11" />
              </div>
              <div className="space-y-2">
                <Label>I am a</Label>
                <Select value={form.role} onValueChange={v => update('role', v)}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Select role" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="teacher">Teacher</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input type="password" value={form.password} onChange={e => update('password', e.target.value)} placeholder="Min 6 characters" required className="h-11" />
              </div>
              <div className="space-y-2">
                <Label>Confirm Password</Label>
                <Input type="password" value={form.confirmPassword} onChange={e => update('confirmPassword', e.target.value)} placeholder="Re-enter password" required className="h-11" />
              </div>
              <Button type="submit" className="w-full h-11">
                Continue <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label>University</Label>
                <Select value={form.university} onValueChange={v => update('university', v)}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Select university" /></SelectTrigger>
                  <SelectContent>
                    {universities.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Department</Label>
                <Select value={form.department} onValueChange={v => update('department', v)}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Select department" /></SelectTrigger>
                  <SelectContent>
                    {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {form.role === 'student' ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Year</Label>
                    <Select value={form.year} onValueChange={v => update('year', v)}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="Year" /></SelectTrigger>
                      <SelectContent>
                        {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Section</Label>
                    <Select value={form.section} onValueChange={v => update('section', v)}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="Section" /></SelectTrigger>
                      <SelectContent>
                        {sections.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                  Teacher accounts are created once per department. You can choose different year and section values later while creating each exam.
                </div>
              )}
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setStep(1)} className="h-11">
                  <ArrowLeft className="mr-2 w-4 h-4" /> Back
                </Button>
                <Button type="submit" className="flex-1 h-11" disabled={loading}>
                  {loading ? 'Creating…' : 'Create Account'}
                </Button>
              </div>
            </>
          )}
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account?{' '}
          <button onClick={() => navigate('/login')} className="text-primary font-medium hover:underline">
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
