import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertAttendeeSchema, type InsertAttendee, type EventWithAttendees, type Attendee } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Search, Download, UserPlus, Trash2, Calendar, MapPin, Loader2 } from "lucide-react";
import { format } from "date-fns";

interface AttendeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId: string | null;
  onRegistrationSuccess: () => void;
}

export function AttendeeModal({ isOpen, onClose, eventId, onRegistrationSuccess }: AttendeeModalProps) {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: event, isLoading: eventLoading } = useQuery<EventWithAttendees>({
    queryKey: ["/api/events", eventId],
    enabled: !!eventId && isOpen,
  });

  const form = useForm<InsertAttendee>({
    resolver: zodResolver(insertAttendeeSchema.omit({ eventId: true })),
    defaultValues: {
      name: "",
      email: "",
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: Omit<InsertAttendee, "eventId">) => {
      const response = await apiRequest("POST", `/api/events/${eventId}/register`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Attendee registered successfully!",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId] });
      onRegistrationSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to register attendee",
        variant: "destructive",
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (attendeeId: string) => {
      await apiRequest("DELETE", `/api/attendees/${attendeeId}`);
    },
    onSuccess: () => {
      toast({
        title: "Success", 
        description: "Attendee removed successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId] });
      onRegistrationSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove attendee",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: Omit<InsertAttendee, "eventId">) => {
    registerMutation.mutate(data);
  };

  const handleRemoveAttendee = (attendeeId: string) => {
    if (confirm("Are you sure you want to remove this attendee?")) {
      removeMutation.mutate(attendeeId);
    }
  };

  const exportAttendees = () => {
    if (!event?.attendees) return;

    const csvContent = [
      ["Name", "Email", "Registered At"].join(","),
      ...event.attendees.map(attendee => [
        `"${attendee.name}"`,
        `"${attendee.email}"`,
        new Date(attendee.registeredAt).toLocaleString()
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event.name}-attendees.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredAttendees = event?.attendees?.filter(attendee =>
    attendee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    attendee.email.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  if (!eventId) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          {eventLoading ? (
            <div className="animate-pulse">
              <div className="h-6 bg-muted rounded w-48 mb-2"></div>
              <div className="h-4 bg-muted rounded w-64"></div>
            </div>
          ) : event ? (
            <div>
              <DialogTitle className="text-xl">{event.name}</DialogTitle>
              <p className="text-sm text-muted-foreground mt-1 flex items-center gap-4">
                <span className="flex items-center">
                  <Calendar className="mr-1 h-4 w-4" />
                  {format(new Date(event.startTime), "MMM dd, yyyy")}
                </span>
                <span className="flex items-center">
                  <MapPin className="mr-1 h-4 w-4" />
                  {event.location}
                </span>
              </p>
            </div>
          ) : null}
        </DialogHeader>

        <div className="flex flex-col lg:flex-row flex-1 min-h-0">
          {/* Registration Form */}
          <div className="lg:w-1/3 p-6 border-r border-border">
            <h4 className="font-semibold text-foreground mb-4">Register New Attendee</h4>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter full name" {...field} data-testid="input-attendee-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address *</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="Enter email address"
                          {...field}
                          data-testid="input-attendee-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Capacity Indicator */}
                {event && (
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex justify-between text-sm mb-2">
                        <span>Registered</span>
                        <span>
                          {event.registeredCount} / {event.maxCapacity}
                        </span>
                      </div>
                      <Progress value={event.capacityPercentage} className="mb-2" />
                      <p className="text-xs text-muted-foreground">
                        {event.availableSpots} spots remaining
                      </p>
                    </CardContent>
                  </Card>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  disabled={registerMutation.isPending || (event?.availableSpots || 0) <= 0}
                  data-testid="button-register-attendee"
                >
                  {registerMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  <UserPlus className="mr-2 h-4 w-4" />
                  Register Attendee
                </Button>
              </form>
            </Form>
          </div>

          {/* Attendee List */}
          <div className="lg:w-2/3 p-6 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold text-foreground">Registered Attendees</h4>
              <Button
                variant="outline"
                size="sm"
                onClick={exportAttendees}
                data-testid="button-export-attendees"
              >
                <Download className="mr-1 h-4 w-4" />
                Export CSV
              </Button>
            </div>

            {/* Search */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search attendees..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-attendees"
                />
              </div>
            </div>

            {/* Attendee List */}
            <div className="flex-1 overflow-auto border rounded-md">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 sticky top-0">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Name</th>
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Email</th>
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Registered</th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {eventLoading ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      </td>
                    </tr>
                  ) : filteredAttendees.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        {searchQuery ? "No attendees found matching your search." : "No attendees registered yet."}
                      </td>
                    </tr>
                  ) : (
                    filteredAttendees.map((attendee) => (
                      <tr key={attendee.id} data-testid={`row-attendee-${attendee.id}`}>
                        <td className="py-2 px-3 text-foreground">{attendee.name}</td>
                        <td className="py-2 px-3 text-muted-foreground">{attendee.email}</td>
                        <td className="py-2 px-3 text-muted-foreground">
                          {format(new Date(attendee.registeredAt), "MMM dd, HH:mm")}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveAttendee(attendee.id)}
                            disabled={removeMutation.isPending}
                            data-testid={`button-remove-${attendee.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
