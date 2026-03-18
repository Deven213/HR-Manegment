import { useState } from "react";
import { useCourse, useModuleMutations, useLessonMutations, useProgressMutation, useCourseProgress } from "@/hooks/useLMS";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2, CheckCircle2, PlayCircle, FileText, BookOpen, Clock } from "lucide-react";
import LoadingSpinner from "@/components/shared/LoadingSpinner";

const CONTENT_ICONS: Record<string, typeof FileText> = {
  video: PlayCircle,
  pdf: FileText,
  reading: BookOpen,
};

export default function CourseDetailView({ courseId, onBack }: { courseId: string; onBack: () => void }) {
  const { user } = useAuth();
  const canManage = isHROrAdmin(user?.role);
  const { data: course, isLoading } = useCourse(courseId);
  const { data: progress } = useCourseProgress(courseId);
  const { createModule, deleteModule } = useModuleMutations();
  const { createLesson, deleteLesson } = useLessonMutations();
  const progressMutation = useProgressMutation();

  const [moduleDialogOpen, setModuleDialogOpen] = useState(false);
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [moduleTitle, setModuleTitle] = useState("");
  const [lessonForm, setLessonForm] = useState({ title: "", content_type: "reading", duration_minutes: 10 });

  if (isLoading) return <LoadingSpinner size="lg" />;
  if (!course) return <div className="text-center py-12 text-muted-foreground">Course not found</div>;

  const completedLessonIds = new Set(progress?.lessons.filter(l => l.status === "completed").map(l => l.lesson_id) || []);

  const handleAddModule = () => {
    createModule.mutate({ course_id: courseId, title: moduleTitle, sort_order: (course.course_modules?.length || 0) }, {
      onSuccess: () => { setModuleDialogOpen(false); setModuleTitle(""); },
    });
  };

  const handleAddLesson = () => {
    if (!selectedModuleId) return;
    createLesson.mutate({ module_id: selectedModuleId, ...lessonForm }, {
      onSuccess: () => { setLessonDialogOpen(false); setLessonForm({ title: "", content_type: "reading", duration_minutes: 10 }); },
    });
  };

  const handleLessonComplete = (lessonId: string) => {
    progressMutation.mutate({ lessonId, status: "completed" });
  };

  const handleLessonStart = (lessonId: string) => {
    progressMutation.mutate({ lessonId, status: "in_progress" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="w-4 h-4 mr-1" /> Back</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-xl">{course.title}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{course.description}</p>
            </div>
            <div className="flex gap-2">
              <Badge variant="secondary">{course.difficulty_level}</Badge>
              <Badge variant="outline">{course.skill_category.replace("_", " ")}</Badge>
              {course.is_mandatory && <Badge variant="destructive">Mandatory</Badge>}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{course.duration_hours} hours</span>
            {course.instructor && <span>Instructor: {course.instructor}</span>}
            {course.departments?.name && <span>Dept: {course.departments.name}</span>}
          </div>
          {progress && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-1">
                <span>Progress</span>
                <span className="font-medium">{progress.completion_pct}%</span>
              </div>
              <Progress value={progress.completion_pct} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">
                {progress.completed_lessons}/{progress.total_lessons} lessons completed
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modules & Lessons */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg">Course Content</h3>
        {canManage && (
          <Dialog open={moduleDialogOpen} onOpenChange={setModuleDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="w-4 h-4 mr-1" /> Add Module</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Module</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Title</Label><Input value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} /></div>
                <Button onClick={handleAddModule} disabled={!moduleTitle || createModule.isPending} className="w-full">
                  {createModule.isPending ? "Adding..." : "Add Module"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {course.course_modules?.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">No modules yet. {canManage && "Add modules to build the course content."}</CardContent></Card>
      ) : (
        <Accordion type="multiple" defaultValue={course.course_modules?.map(m => m.id) || []}>
          {course.course_modules?.map((mod, idx) => (
            <AccordionItem key={mod.id} value={mod.id}>
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-semibold">{idx + 1}</span>
                  <span className="font-medium">{mod.title}</span>
                  <Badge variant="outline" className="text-xs">{mod.course_lessons?.length || 0} lessons</Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2 pl-10">
                  {mod.course_lessons?.map((lesson) => {
                    const Icon = CONTENT_ICONS[lesson.content_type] || BookOpen;
                    const isCompleted = completedLessonIds.has(lesson.id);
                    return (
                      <div key={lesson.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-3">
                          {isCompleted ? (
                            <CheckCircle2 className="w-5 h-5 text-success" />
                          ) : (
                            <Icon className="w-5 h-5 text-muted-foreground" />
                          )}
                          <div>
                            <p className={`text-sm font-medium ${isCompleted ? "line-through text-muted-foreground" : ""}`}>{lesson.title}</p>
                            <p className="text-xs text-muted-foreground">{lesson.content_type} · {lesson.duration_minutes} min</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {!canManage && !isCompleted && (
                            <Button size="sm" variant="outline" onClick={() => handleLessonComplete(lesson.id)} disabled={progressMutation.isPending}>
                              Mark Complete
                            </Button>
                          )}
                          {!canManage && !isCompleted && !completedLessonIds.has(lesson.id) && (
                            <Button size="sm" variant="ghost" onClick={() => handleLessonStart(lesson.id)} disabled={progressMutation.isPending}>
                              Start
                            </Button>
                          )}
                          {canManage && (
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteLesson.mutate(lesson.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {canManage && (
                    <Button
                      size="sm" variant="outline" className="w-full mt-2"
                      onClick={() => { setSelectedModuleId(mod.id); setLessonDialogOpen(true); }}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Lesson
                    </Button>
                  )}
                </div>
                {canManage && (
                  <div className="pl-10 mt-2">
                    <Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => deleteModule.mutate(mod.id)}>
                      <Trash2 className="w-3 h-3 mr-1" /> Delete Module
                    </Button>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      {/* Add Lesson Dialog */}
      <Dialog open={lessonDialogOpen} onOpenChange={setLessonDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Lesson</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Content Type</Label>
                <Select value={lessonForm.content_type} onValueChange={(v) => setLessonForm({ ...lessonForm, content_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="reading">Reading</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="pdf">PDF</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Duration (min)</Label><Input type="number" value={lessonForm.duration_minutes} onChange={(e) => setLessonForm({ ...lessonForm, duration_minutes: parseInt(e.target.value) })} /></div>
            </div>
            <Button onClick={handleAddLesson} disabled={!lessonForm.title || createLesson.isPending} className="w-full">
              {createLesson.isPending ? "Adding..." : "Add Lesson"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
