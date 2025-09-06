import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { EventWithAttendees } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Eye, Users, Edit, Trash2, MapPin, Calendar, Loader2 } from "lucide-react";
import { format } from "date-fns";

interface EventTableProps {
  events: EventWithAttendees[];
  isLoading: boolean;
  onViewAttendees: (eventId: string) => void;
  onRefresh: () => void;
}

export function EventTable({ events, isLoading, onViewAttendees, onRefresh }: EventTableProps) {
  const { toast } = useToast();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async (eventId: string) => {
      await apiRequest("DELETE", `/api/events/${eventId}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Event deleted successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      onRefresh();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete event",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setDeletingId(null);
    },
  });

  const handleDeleteEvent = (eventId: string) => {
    if (confirm("Are you sure you want to delete this event? This action cannot be undone.")) {
      setDeletingId(eventId);
      deleteMutation.mutate(eventId);
    }
  };

  const getEventStatus = (event: EventWithAttendees) => {
    const now = new Date();
    const start = new Date(event.startTime);
    const end = new Date(event.endTime);

    if (event.registeredCount >= event.maxCapacity) {
      return { label: "Full", color: "destructive" as const };
    }
    if (end < now) {
      return { label: "Completed", color: "secondary" as const };
    }
    if (start <= now && end > now) {
      return { label: "Ongoing", color: "default" as const };
    }
    if (event.capacityPercentage >= 90) {
      return { label: "Almost Full", color: "outline" as const };
    }
    return { label: "Upcoming", color: "default" as const };
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>All Events</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>All Events</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="text-left py-3 px-6 text-sm font-medium text-muted-foreground">Event</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-muted-foreground">Date & Time</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-muted-foreground">Location</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-muted-foreground">Capacity</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-muted-foreground">Status</th>
                <th className="text-right py-3 px-6 text-sm font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    No events found. Create your first event to get started.
                  </td>
                </tr>
              ) : (
                events.map((event) => {
                  const status = getEventStatus(event);
                  const startTime = new Date(event.startTime);
                  const endTime = new Date(event.endTime);

                  return (
                    <tr key={event.id} className="hover:bg-muted/50 transition-colors" data-testid={`row-event-${event.id}`}>
                      <td className="py-4 px-6">
                        <div>
                          <h4 className="font-medium text-foreground">{event.name}</h4>
                          {event.description && (
                            <p className="text-sm text-muted-foreground">{event.description}</p>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-sm">
                          <p className="text-foreground font-medium flex items-center">
                            <Calendar className="h-4 w-4 mr-1" />
                            {format(startTime, "MMM dd, yyyy")}
                          </p>
                          <p className="text-muted-foreground">
                            {format(startTime, "h:mm a")} - {format(endTime, "h:mm a")} IST
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center text-sm">
                          <MapPin className="h-4 w-4 text-muted-foreground mr-2" />
                          <span>{event.location}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center">
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1">
                              <span>{event.registeredCount}</span>
                              <span>{event.maxCapacity}</span>
                            </div>
                            <Progress value={event.capacityPercentage} className="h-2" />
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <Badge variant={status.color}>
                          {status.label}
                        </Badge>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onViewAttendees(event.id)}
                            data-testid={`button-view-attendees-${event.id}`}
                          >
                            <Users className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteEvent(event.id)}
                            disabled={deletingId === event.id}
                            data-testid={`button-delete-${event.id}`}
                          >
                            {deletingId === event.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4 text-destructive" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
