import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Mail, ShieldCheck } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

export default function VerifyPage() {
  const { verify } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const pending = sessionStorage.getItem('classmarker_pending');
  const pendingData = pending ? JSON.parse(pending) : null;

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await verify(code);
      toast.success('Account verified successfully!');
      navigate(user.role === 'teacher' ? '/teacher' : '/student');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <div className="w-full max-w-sm text-center animate-reveal-up">
        <div className="flex items-center justify-center gap-2 mb-6">
          <BrandLogo variant="full" className="h-16 w-auto object-contain" />
        </div>
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
          <Mail className="w-8 h-8 text-primary" />
        </div>
        <h2 className="mb-2">Verify your email</h2>
        <p className="text-muted-foreground mb-8 text-pretty">
          We've sent a 6-digit verification code to your email. Enter it below to activate your account.
        </p>

        {pendingData?.verificationCode && (
          <p className="text-xs text-muted-foreground mb-4">
            Demo code: <span className="font-mono text-foreground">{pendingData.verificationCode}</span>
          </p>
        )}

        <form onSubmit={handleVerify} className="space-y-5">
          <Input
            type="text"
            value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="h-14 text-center text-2xl tracking-[0.5em] font-mono"
            maxLength={6}
            required
          />
          <Button type="submit" className="w-full h-11" disabled={loading || code.length !== 6}>
            <ShieldCheck className="mr-2 w-4 h-4" />
            {loading ? 'Verifying…' : 'Verify Account'}
          </Button>
        </form>
      </div>
    </div>
  );
}
