import { useState } from "react";
import { useCourses, useCourseMutations } from "@/hooks/useLMS";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Clock, BookOpen, Trash2, Edit, Eye, EyeOff } from "lucide-react";
import { TableSkeleton } from "@/components/shared/skeletons";
import type { Course } from "@/services/lmsService";

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: "bg-green-100 text-green-800",
  intermediate: "bg-yellow-100 text-yellow-800",
  advanced: "bg-red-100 text-red-800",
};

const SKILL_CATEGORIES = ["general", "technical", "leadership", "compliance", "soft_skills", "safety"];
const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"];

interface CourseFormData {
  title: string;
  description: string;
  skill_category: string;
  difficulty_level: string;
  duration_hours: number;
  instructor: string;
  is_mandatory: boolean;
  is_published: boolean;
}

export default function CourseLibrary({ onSelectCourse }: { onSelectCourse: (id: string) => void }) {
  const { user } = useAuth();
  const canManage = isHROrAdmin(user?.role);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [category, setCategory] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<CourseFormData>({
    title: "", description: "", skill_category: "general", difficulty_level: "beginner",
    duration_hours: 1, instructor: "", is_mandatory: false, is_published: false,
  });

  const params: Record<string, string> = {};
  if (search) params.search = search;
  if (difficulty) params.difficulty_level = difficulty;
  if (category) params.skill_category = category;

  const { data, isLoading } = useCourses(params);
  const { createCourse, deleteCourse, updateCourse } = useCourseMutations();

  const handleCreate = () => {
    createCourse.mutate(form, {
      onSuccess: () => {
        setDialogOpen(false);
        setForm({ title: "", description: "", skill_category: "general", difficulty_level: "beginner", duration_hours: 1, instructor: "", is_mandatory: false, is_published: false });
      },
    });
  };

  const togglePublish = (course: Course) => {
    updateCourse.mutate({ id: course.id, data: { is_published: !course.is_published } });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={difficulty} onValueChange={(v) => setDifficulty(v === "all" ? "" : v)}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Difficulty" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            {DIFFICULTY_LEVELS.map(d => <SelectItem key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={(v) => setCategory(v === "all" ? "" : v)}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {SKILL_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}
          </SelectContent>
        </Select>
        {canManage && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" /> Add Course</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Create New Course</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
                <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Skill Category</Label>
                    <Select value={form.skill_category} onValueChange={(v) => setForm({ ...form, skill_category: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{SKILL_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Difficulty</Label>
                    <Select value={form.difficulty_level} onValueChange={(v) => setForm({ ...form, difficulty_level: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{DIFFICULTY_LEVELS.map(d => <SelectItem key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Duration (hours)</Label><Input type="number" min={0.5} step={0.5} value={form.duration_hours} onChange={(e) => setForm({ ...form, duration_hours: parseFloat(e.target.value) })} /></div>
                  <div><Label>Instructor</Label><Input value={form.instructor} onChange={(e) => setForm({ ...form, instructor: e.target.value })} /></div>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.is_mandatory} onChange={(e) => setForm({ ...form, is_mandatory: e.target.checked })} /> Mandatory
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Published
                  </label>
                </div>
                <Button onClick={handleCreate} disabled={!form.title || createCourse.isPending} className="w-full">
                  {createCourse.isPending ? "Creating..." : "Create Course"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? <TableSkeleton /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.data.map((course) => (
            <Card key={course.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => onSelectCourse(course.id)}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base line-clamp-2">{course.title}</CardTitle>
                  <div className="flex items-center gap-1">
                    {course.is_mandatory && <Badge variant="destructive" className="text-[10px]">Mandatory</Badge>}
                    {!course.is_published && <Badge variant="outline" className="text-[10px]">Draft</Badge>}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{course.description || "No description"}</p>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant="secondary" className={DIFFICULTY_COLORS[course.difficulty_level]}>
                    {course.difficulty_level}
                  </Badge>
                  <Badge variant="outline">{course.skill_category.replace("_", " ")}</Badge>
                  {course.departments?.name && <Badge variant="outline">{course.departments.name}</Badge>}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.duration_hours}h</span>
                  {course.instructor && <span>{course.instructor}</span>}
                </div>
                {canManage && (
                  <div className="flex items-center gap-1 mt-3 pt-3 border-t" onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" onClick={() => togglePublish(course)}>
                      {course.is_published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteCourse.mutate(course.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          {data?.data.length === 0 && (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No courses found</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
