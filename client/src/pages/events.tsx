import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EventWithAttendees } from "@shared/schema";
import { StatsCards } from "@/components/events/stats-cards";
import { EventTable } from "@/components/events/event-table";
import { CreateEventModal } from "@/components/events/create-event-modal";
import { AttendeeModal } from "@/components/events/attendee-modal";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Download, Plus } from "lucide-react";

export default function EventsPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAttendeeModalOpen, setIsAttendeeModalOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");

  const { data: events = [], isLoading, error, refetch } = useQuery<EventWithAttendees[]>({
    queryKey: ["/api/events"],
  });

  const handleViewAttendees = (eventId: string) => {
    setSelectedEventId(eventId);
    setIsAttendeeModalOpen(true);
  };

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         event.location.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || (() => {
      const now = new Date();
      const start = new Date(event.startTime);
      const end = new Date(event.endTime);
      
      if (statusFilter === "upcoming") return start > now;
      if (statusFilter === "ongoing") return start <= now && end > now;
      if (statusFilter === "completed") return end <= now;
      return true;
    })();
    
    const matchesLocation = locationFilter === "all" || 
                           event.location.toLowerCase().includes(locationFilter.toLowerCase());
    
    return matchesSearch && matchesStatus && matchesLocation;
  });

  const exportEvents = () => {
    const csvContent = [
      ["Event Name", "Location", "Start Time", "End Time", "Capacity", "Registered"].join(","),
      ...filteredEvents.map(event => [
        `"${event.name}"`,
        `"${event.location}"`,
        new Date(event.startTime).toLocaleString(),
        new Date(event.endTime).toLocaleString(),
        event.maxCapacity,
        event.registeredCount
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "events.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <h2 className="text-lg font-semibold text-foreground mb-2">Error Loading Events</h2>
            <p className="text-muted-foreground mb-4">Failed to load events. Please try again.</p>
            <Button onClick={() => refetch()} data-testid="button-retry">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <h1 className="text-xl font-semibold text-foreground">
                  <i className="fas fa-calendar-alt text-primary mr-2"></i>
                  Event Manager
                </h1>
              </div>
              <nav className="hidden md:flex space-x-8">
                <span className="text-primary font-medium border-b-2 border-primary pb-4">Events</span>
                <span className="text-muted-foreground hover:text-foreground pb-4 cursor-pointer">Analytics</span>
                <span className="text-muted-foreground hover:text-foreground pb-4 cursor-pointer">Settings</span>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-2 text-sm text-muted-foreground">
                <i className="fas fa-clock"></i>
                <span>IST (UTC+5:30)</span>
              </div>
              <div className="flex items-center space-x-2">
                <img 
                  src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&w=40&h=40&fit=crop&crop=face" 
                  alt="User avatar" 
                  className="w-8 h-8 rounded-full"
                />
                <span className="hidden sm:block text-sm font-medium">Admin User</span>
                <i className="fas fa-chevron-down text-xs text-muted-foreground"></i>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 space-y-4 sm:space-y-0">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Events Dashboard</h2>
            <p className="text-muted-foreground mt-1">Manage your events and track registrations</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              onClick={exportEvents}
              data-testid="button-export"
            >
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              data-testid="button-create-event"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Event
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <StatsCards events={events} />

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-status">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="ongoing">Ongoing</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-location">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  <SelectItem value="mumbai">Mumbai</SelectItem>
                  <SelectItem value="delhi">Delhi</SelectItem>
                  <SelectItem value="bangalore">Bangalore</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Events Table */}
        <EventTable
          events={filteredEvents}
          isLoading={isLoading}
          onViewAttendees={handleViewAttendees}
          onRefresh={refetch}
        />
      </main>

      {/* Modals */}
      <CreateEventModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          refetch();
          setIsCreateModalOpen(false);
        }}
      />

      <AttendeeModal
        isOpen={isAttendeeModalOpen}
        onClose={() => setIsAttendeeModalOpen(false)}
        eventId={selectedEventId}
        onRegistrationSuccess={() => refetch()}
      />
    </div>
  );
}
