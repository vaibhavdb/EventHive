import { EventWithAttendees } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Users, Clock, TrendingUp } from "lucide-react";

interface StatsCardsProps {
  events: EventWithAttendees[];
}

export function StatsCards({ events }: StatsCardsProps) {
  const now = new Date();
  
  const totalEvents = events.length;
  const totalAttendees = events.reduce((sum, event) => sum + event.registeredCount, 0);
  const upcomingEvents = events.filter(event => new Date(event.startTime) > now).length;
  const avgCapacity = totalEvents > 0 
    ? Math.round(events.reduce((sum, event) => sum + event.capacityPercentage, 0) / totalEvents)
    : 0;

  const stats = [
    {
      label: "Total Events",
      value: totalEvents,
      icon: Calendar,
      color: "text-primary",
      bg: "bg-primary/10",
      testId: "stat-total-events"
    },
    {
      label: "Total Attendees", 
      value: totalAttendees,
      icon: Users,
      color: "text-chart-2",
      bg: "bg-chart-2/10",
      testId: "stat-total-attendees"
    },
    {
      label: "Upcoming",
      value: upcomingEvents,
      icon: Clock,
      color: "text-chart-3",
      bg: "bg-chart-3/10",
      testId: "stat-upcoming-events"
    },
    {
      label: "Avg. Capacity",
      value: `${avgCapacity}%`,
      icon: TrendingUp,
      color: "text-chart-4",
      bg: "bg-chart-4/10",
      testId: "stat-avg-capacity"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => (
        <Card key={index}>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className={`p-2 ${stat.bg} rounded-md`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold text-foreground" data-testid={stat.testId}>
                  {stat.value}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
