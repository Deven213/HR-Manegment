import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { eventService, type CompanyEvent, type EventGreeting } from "@/services/eventService";
import { departmentService } from "@/services/departmentService";
import { employeeService } from "@/services/employeeService";
import { isHROrAdmin } from "@/types";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import EmptyState from "@/components/shared/EmptyState";
import { toast } from "sonner";
import { format, isPast, isToday, isFuture } from "date-fns";
import {
  CalendarHeart, Plus, Pencil, Trash2, PartyPopper, Users,
  MessageCircle, Send, Clock, CheckCircle, Archive, Cake, UtensilsCrossed,
  GraduationCap, Megaphone, Heart, UserPlus
} from "lucide-react";

const EVENT_TYPES = [
  { value: "birthday", label: "Birthday Celebration", icon: Cake },
  { value: "team_lunch", label: "Team Lunch", icon: UtensilsCrossed },
  { value: "learning", label: "Learning Activity", icon: GraduationCap },
  { value: "announcement", label: "Company Announcement", icon: Megaphone },
  { value: "engagement", label: "Employee Engagement", icon: Heart },
  { value: "welcome", label: "Welcome Announcement", icon: UserPlus },
];

function getEventIcon(type: string) {
  const found = EVENT_TYPES.find((t) => t.value === type);
  return found?.icon || CalendarHeart;
}

function getEventStatus(dateStr: string): { label: string; variant: "default" | "secondary" | "destructive" | "outline" } {
  const date = new Date(dateStr);
  if (isToday(date)) return { label: "Today", variant: "destructive" };
  if (isFuture(date)) return { label: "Upcoming", variant: "default" };
  return { label: "Past", variant: "secondary" };
}

interface EventFormData {
  title: string;
  description: string;
  event_type: string;
  event_date: string;
  event_time: string;
  participants_type: string;
  department_ids: string[];
  is_welcome_event: boolean;
  welcome_employee_id: string;
}

const defaultForm: EventFormData = {
  title: "",
  description: "",
  event_type: "announcement",
  event_date: "",
  event_time: "",
  participants_type: "all",
  department_ids: [],
  is_welcome_event: false,
  welcome_employee_id: "",
};

export default function EventsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const admin = isHROrAdmin(user?.role);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CompanyEvent | null>(null);
  const [form, setForm] = useState<EventFormData>(defaultForm);
  const [selectedEvent, setSelectedEvent] = useState<CompanyEvent | null>(null);
  const [greetingText, setGreetingText] = useState("");
  const [tab, setTab] = useState("upcoming");

  const { data: eventsData, isLoading } = useQuery({
    queryKey: ["company-events"],
    queryFn: () => eventService.getAll(),
  });

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: () => departmentService.getAll(),
  });

  const { data: employees } = useQuery({
    queryKey: ["employees-list"],
    queryFn: () => employeeService.getAll(),
    enabled: admin,
  });

  const { data: greetings, refetch: refetchGreetings } = useQuery({
    queryKey: ["event-greetings", selectedEvent?.id],
    queryFn: () => eventService.getGreetings(selectedEvent!.id),
    enabled: !!selectedEvent,
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<CompanyEvent>) => eventService.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["company-events"] }); toast.success("Event created"); closeDialog(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CompanyEvent> }) => eventService.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["company-events"] }); toast.success("Event updated"); closeDialog(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventService.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["company-events"] }); toast.success("Event deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const greetingMutation = useMutation({
    mutationFn: ({ eventId, message }: { eventId: string; message: string }) =>
      eventService.postGreeting(eventId, message),
    onSuccess: () => { refetchGreetings(); setGreetingText(""); toast.success("Greeting posted!"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const events = eventsData?.data || [];
  const upcoming = events.filter((e) => !isPast(new Date(e.event_date)) || isToday(new Date(e.event_date)));
  const past = events.filter((e) => isPast(new Date(e.event_date)) && !isToday(new Date(e.event_date)));

  function openCreate() {
    setEditingEvent(null);
    setForm(defaultForm);
    setDialogOpen(true);
  }

  function openEdit(event: CompanyEvent) {
    setEditingEvent(event);
    setForm({
      title: event.title,
      description: event.description || "",
      event_type: event.event_type,
      event_date: event.event_date,
      event_time: event.event_time || "",
      participants_type: event.participants_type,
      department_ids: event.department_ids || [],
      is_welcome_event: event.is_welcome_event,
      welcome_employee_id: event.welcome_employee_id || "",
    });
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingEvent(null);
    setForm(defaultForm);
  }

  function handleSubmit() {
    if (!form.title || !form.event_date) {
      toast.error("Title and date are required");
      return;
    }
    const payload: any = { ...form };
    if (form.event_type === "welcome") payload.is_welcome_event = true;
    if (!form.event_time) delete payload.event_time;
    if (form.participants_type !== "departments") payload.department_ids = [];
    if (!form.welcome_employee_id) delete payload.welcome_employee_id;

    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  if (isLoading) return <LoadingSpinner size="lg" />;

  const displayEvents = tab === "upcoming" ? upcoming : past;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company Events"
        subtitle="Organize and track company activities and celebrations"
        action={admin ? { label: "Create Event", icon: Plus, onClick: openCreate } : undefined}
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="upcoming" className="gap-2">
            <Clock className="w-4 h-4" /> Upcoming ({upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="past" className="gap-2">
            <Archive className="w-4 h-4" /> Past ({past.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          {displayEvents.length === 0 ? (
            <EmptyState
              icon={CalendarHeart}
              title={tab === "upcoming" ? "No upcoming events" : "No past events"}
              description={tab === "upcoming" ? "Create an event to get started" : "Past events will appear here"}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {displayEvents.map((event) => {
                const Icon = getEventIcon(event.event_type);
                const status = getEventStatus(event.event_date);
                return (
                  <Card
                    key={event.id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setSelectedEvent(event)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Icon className="w-5 h-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="text-base truncate">{event.title}</CardTitle>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {format(new Date(event.event_date), "MMM d, yyyy")}
                              {event.event_time && ` · ${event.event_time.slice(0, 5)}`}
                            </p>
                          </div>
                        </div>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {event.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{event.description}</p>
                      )}
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Users className="w-3.5 h-3.5" />
                        <span>{event.participants_type === "all" ? "All Employees" : "Selected Departments"}</span>
                        {event.is_welcome_event && (
                          <Badge variant="outline" className="ml-auto text-xs gap-1">
                            <PartyPopper className="w-3 h-3" /> Welcome
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Event Detail Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="max-w-lg">
          {selectedEvent && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  {(() => {
                    const Icon = getEventIcon(selectedEvent.event_type);
                    return (
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-primary" />
                      </div>
                    );
                  })()}
                  <div>
                    <DialogTitle>{selectedEvent.title}</DialogTitle>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(selectedEvent.event_date), "EEEE, MMMM d, yyyy")}
                      {selectedEvent.event_time && ` at ${selectedEvent.event_time.slice(0, 5)}`}
                    </p>
                  </div>
                </div>
              </DialogHeader>

              {selectedEvent.description && (
                <p className="text-sm text-foreground">{selectedEvent.description}</p>
              )}

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                {selectedEvent.participants_type === "all" ? "All Employees" : "Selected Departments"}
              </div>

              {admin && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => { setSelectedEvent(null); openEdit(selectedEvent); }}>
                    <Pencil className="w-4 h-4 mr-1" /> Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => { deleteMutation.mutate(selectedEvent.id); setSelectedEvent(null); }}
                  >
                    <Trash2 className="w-4 h-4 mr-1" /> Delete
                  </Button>
                </div>
              )}

              {selectedEvent.is_welcome_event && (
                <>
                  <Separator />
                  <div>
                    <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <MessageCircle className="w-4 h-4" /> Greetings
                    </h4>
                    <ScrollArea className="max-h-48">
                      <div className="space-y-2">
                        {(greetings || []).map((g: EventGreeting) => (
                          <div key={g.id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/50">
                            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-primary">
                              {(g.author_name || "?")[0].toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium">{g.author_name}</p>
                              <p className="text-sm text-foreground">{g.message}</p>
                            </div>
                          </div>
                        ))}
                        {(!greetings || greetings.length === 0) && (
                          <p className="text-sm text-muted-foreground text-center py-4">Be the first to send a greeting!</p>
                        )}
                      </div>
                    </ScrollArea>
                    <div className="flex gap-2 mt-3">
                      <Input
                        placeholder="Send a greeting..."
                        value={greetingText}
                        onChange={(e) => setGreetingText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && greetingText.trim()) {
                            greetingMutation.mutate({ eventId: selectedEvent.id, message: greetingText.trim() });
                          }
                        }}
                      />
                      <Button
                        size="icon"
                        disabled={!greetingText.trim() || greetingMutation.isPending}
                        onClick={() => greetingMutation.mutate({ eventId: selectedEvent.id, message: greetingText.trim() })}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Edit Event" : "Create Event"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Event Type</Label>
              <Select value={form.event_type} onValueChange={(v) => setForm({ ...form, event_type: v, is_welcome_event: v === "welcome" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Time</Label>
                <Input type="time" value={form.event_time} onChange={(e) => setForm({ ...form, event_time: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Participants</Label>
              <Select value={form.participants_type} onValueChange={(v) => setForm({ ...form, participants_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Employees</SelectItem>
                  <SelectItem value="departments">Selected Departments</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.event_type === "welcome" && admin && (
              <div className="space-y-2">
                <Label>New Employee</Label>
                <Select value={form.welcome_employee_id} onValueChange={(v) => setForm({ ...form, welcome_employee_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                  <SelectContent>
                    {(employees?.data || []).map((emp: any) => (
                      <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
              {editingEvent ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
