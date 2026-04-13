import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { universities, departments, years, sections } from '@/lib/mock-data';
import { createTeacherExam, tokenStorage } from '@/lib/api';
import { Plus, Trash2 } from 'lucide-react';
import type { AcademicYear, Exam, Question, Section, User } from '@/types/models';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (exam: Exam) => void;
  teacher: User;
}

export default function CreateExamDialog({ open, onClose, onCreated, teacher }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [university, setUniversity] = useState(teacher.university);
  const [department, setDepartment] = useState(teacher.department);
  const [targetYears, setTargetYears] = useState<AcademicYear[]>([years[0]]);
  const [targetSections, setTargetSections] = useState<Section[]>([sections[0]]);
  const [course, setCourse] = useState('');
  const [duration, setDuration] = useState('60');
  const [scheduledFor, setScheduledFor] = useState('');
  const [deadline, setDeadline] = useState('');
  const [questions, setQuestions] = useState<Omit<Question, 'id'>[]>([
    { text: '', type: 'mcq', options: ['', '', '', ''], correctAnswer: 0, marks: 5 }
  ]);

  const addQuestion = () => {
    setQuestions(prev => [...prev, { text: '', type: 'mcq', options: ['', '', '', ''], correctAnswer: 0, marks: 5 }]);
  };

  const removeQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    setQuestions(prev => prev.filter((_, i) => i !== idx));
  };

  const updateQuestion = (idx: number, field: string, value: any) => {
    setQuestions(prev => prev.map((q, i) => i === idx ? { ...q, [field]: value } : q));
  };

  const updateOption = (qIdx: number, oIdx: number, value: string) => {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIdx) return q;
      const opts = [...(q.options || [])];
      opts[oIdx] = value;
      return { ...q, options: opts };
    }));
  };

  const toggleYear = (value: AcademicYear) => {
    setTargetYears(prev => prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value]);
  };

  const toggleSection = (value: Section) => {
    setTargetSections(prev => prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !course || !university || !department || !targetYears.length || !targetSections.length) {
      toast.error('Please fill in all exam details');
      return;
    }
    if (scheduledFor && deadline && new Date(deadline).getTime() <= new Date(scheduledFor).getTime()) {
      toast.error('Deadline must be after the scheduled start time');
      return;
    }
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.text) { toast.error(`Question ${i + 1} is empty`); return; }
      if (q.options?.some(o => !o)) { toast.error(`Fill all options for Q${i + 1}`); return; }
    }

    try {
      const token = tokenStorage.get();
      if (!token) {
        toast.error('Please sign in again');
        return;
      }

      const exam = await createTeacherExam(token, {
        title,
        description,
        university,
        department,
        targetYears,
        targetSections,
        course,
        duration: parseInt(duration, 10),
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
        questions: questions.map(q => ({ ...q, id: crypto.randomUUID() })),
      });

      onCreated(exam);
      toast.success('Exam created and published!');
      setTitle('');
      setDescription('');
      setCourse('');
      setScheduledFor('');
      setDeadline('');
      setTargetYears([years[0]]);
      setTargetSections([sections[0]]);
      setQuestions([{ text: '', type: 'mcq', options: ['', '', '', ''], correctAnswer: 0, marks: 5 }]);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">Create New Exam</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-2">
              <Label>Exam Title</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Mid-Term: Data Structures" className="h-10" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Brief description of the exam" rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Course</Label>
              <Input value={course} onChange={e => setCourse(e.target.value)} placeholder="e.g. Data Structures" className="h-10" />
            </div>
            <div className="space-y-2">
              <Label>Duration (min)</Label>
              <Input type="number" value={duration} onChange={e => setDuration(e.target.value)} className="h-10" min={5} max={300} />
            </div>
            <div className="space-y-2">
              <Label>Schedule Start</Label>
              <Input
                type="datetime-local"
                value={scheduledFor}
                onChange={e => setScheduledFor(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="space-y-2">
              <Label>Deadline</Label>
              <Input
                type="datetime-local"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                className="h-10"
              />
            </div>
          </div>

          {/* Target audience */}
          <div>
            <p className="text-sm font-medium mb-3">Target Audience</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs">University</Label>
                <Select value={university} onValueChange={v => setUniversity(v)}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>{universities.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Department</Label>
                <Select value={department} onValueChange={v => setDepartment(v)}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Years</Label>
                <div className="flex flex-wrap gap-2 rounded-md border p-2">
                  {years.map((value) => {
                    const active = targetYears.includes(value);
                    return (
                      <Button
                        key={value}
                        type="button"
                        variant={active ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => toggleYear(value)}
                      >
                        {value}
                      </Button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Sections</Label>
                <div className="flex flex-wrap gap-2 rounded-md border p-2">
                  {sections.map((value) => {
                    const active = targetSections.includes(value);
                    return (
                      <Button
                        key={value}
                        type="button"
                        variant={active ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => toggleSection(value)}
                      >
                        Section {value}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              This exam will be available to every selected year and section in the chosen university and department.
            </p>
          </div>

          {/* Questions */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium">Questions ({questions.length})</p>
              <Button type="button" variant="outline" size="sm" onClick={addQuestion}>
                <Plus className="w-3 h-3 mr-1" /> Add
              </Button>
            </div>
            <div className="space-y-4">
              {questions.map((q, qIdx) => (
                <div key={qIdx} className="border rounded-lg p-4 bg-muted/30">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-muted-foreground">Q{qIdx + 1} · {q.marks} marks</span>
                    {questions.length > 1 && (
                      <button type="button" onClick={() => removeQuestion(qIdx)} className="text-destructive hover:text-destructive/80">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <Input
                    value={q.text}
                    onChange={e => updateQuestion(qIdx, 'text', e.target.value)}
                    placeholder="Question text"
                    className="h-9 mb-3"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {q.options?.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${qIdx}`}
                          checked={q.correctAnswer === oIdx}
                          onChange={() => updateQuestion(qIdx, 'correctAnswer', oIdx)}
                          className="accent-primary"
                        />
                        <Input
                          value={opt}
                          onChange={e => updateOption(qIdx, oIdx, e.target.value)}
                          placeholder={`Option ${oIdx + 1}`}
                          className="h-8 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2">
                    <Input
                      type="number"
                      value={q.marks}
                      onChange={e => updateQuestion(qIdx, 'marks', parseInt(e.target.value) || 1)}
                      className="h-8 w-24 text-sm"
                      min={1}
                      max={100}
                      placeholder="Marks"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">Create & Publish</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
