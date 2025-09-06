import { events, attendees, type Event, type InsertEvent, type Attendee, type InsertAttendee, type EventWithAttendees } from "@shared/schema";
import { db } from "./db";
import { eq, desc, gte, sql, and } from "drizzle-orm";

export interface IStorage {
  // Event operations
  createEvent(event: InsertEvent): Promise<Event>;
  getEvents(): Promise<EventWithAttendees[]>;
  getEvent(id: string): Promise<EventWithAttendees | undefined>;
  updateEvent(id: string, event: Partial<InsertEvent>): Promise<Event | undefined>;
  deleteEvent(id: string): Promise<boolean>;
  
  // Attendee operations
  registerAttendee(attendee: InsertAttendee): Promise<Attendee>;
  getEventAttendees(eventId: string): Promise<Attendee[]>;
  removeAttendee(id: string): Promise<boolean>;
  checkDuplicateRegistration(eventId: string, email: string): Promise<boolean>;
  checkEventCapacity(eventId: string): Promise<{ current: number; max: number; available: number }>;
}

export class DatabaseStorage implements IStorage {
  async createEvent(insertEvent: InsertEvent): Promise<Event> {
    // Convert datetime strings to Date objects for storage
    const eventData = {
      ...insertEvent,
      startTime: new Date(insertEvent.startTime),
      endTime: new Date(insertEvent.endTime),
    };
    
    const [event] = await db
      .insert(events)
      .values(eventData)
      .returning();
    return event;
  }

  async getEvents(): Promise<EventWithAttendees[]> {
    const currentTime = new Date();
    
    const eventsWithCounts = await db
      .select({
        id: events.id,
        name: events.name,
        description: events.description,
        location: events.location,
        startTime: events.startTime,
        endTime: events.endTime,
        maxCapacity: events.maxCapacity,
        createdAt: events.createdAt,
        registeredCount: sql<number>`cast(count(${attendees.id}) as int)`,
      })
      .from(events)
      .leftJoin(attendees, eq(events.id, attendees.eventId))
      .where(gte(events.endTime, currentTime))
      .groupBy(events.id)
      .orderBy(desc(events.startTime));

    return eventsWithCounts.map(event => ({
      ...event,
      attendees: [],
      availableSpots: event.maxCapacity - event.registeredCount,
      capacityPercentage: Math.round((event.registeredCount / event.maxCapacity) * 100),
    }));
  }

  async getEvent(id: string): Promise<EventWithAttendees | undefined> {
    const [event] = await db
      .select()
      .from(events)
      .where(eq(events.id, id));

    if (!event) return undefined;

    const eventAttendees = await db
      .select()
      .from(attendees)
      .where(eq(attendees.eventId, id))
      .orderBy(desc(attendees.registeredAt));

    const registeredCount = eventAttendees.length;

    return {
      ...event,
      attendees: eventAttendees,
      registeredCount,
      availableSpots: event.maxCapacity - registeredCount,
      capacityPercentage: Math.round((registeredCount / event.maxCapacity) * 100),
    };
  }

  async updateEvent(id: string, updateData: Partial<InsertEvent>): Promise<Event | undefined> {
    const eventData = updateData.startTime && updateData.endTime ? {
      ...updateData,
      startTime: new Date(updateData.startTime),
      endTime: new Date(updateData.endTime),
    } : updateData;

    const [event] = await db
      .update(events)
      .set(eventData as any)
      .where(eq(events.id, id))
      .returning();
    
    return event || undefined;
  }

  async deleteEvent(id: string): Promise<boolean> {
    const result = await db
      .delete(events)
      .where(eq(events.id, id));
    
    return (result.rowCount ?? 0) > 0;
  }

  async registerAttendee(insertAttendee: InsertAttendee): Promise<Attendee> {
    const [attendee] = await db
      .insert(attendees)
      .values(insertAttendee)
      .returning();
    return attendee;
  }

  async getEventAttendees(eventId: string): Promise<Attendee[]> {
    return await db
      .select()
      .from(attendees)
      .where(eq(attendees.eventId, eventId))
      .orderBy(desc(attendees.registeredAt));
  }

  async removeAttendee(id: string): Promise<boolean> {
    const result = await db
      .delete(attendees)
      .where(eq(attendees.id, id));
    
    return (result.rowCount ?? 0) > 0;
  }

  async checkDuplicateRegistration(eventId: string, email: string): Promise<boolean> {
    const [existing] = await db
      .select({ id: attendees.id })
      .from(attendees)
      .where(and(
        eq(attendees.eventId, eventId),
        eq(attendees.email, email)
      ));
    
    return !!existing;
  }

  async checkEventCapacity(eventId: string): Promise<{ current: number; max: number; available: number }> {
    const [event] = await db
      .select({ maxCapacity: events.maxCapacity })
      .from(events)
      .where(eq(events.id, eventId));

    if (!event) {
      throw new Error("Event not found");
    }

    const [result] = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(attendees)
      .where(eq(attendees.eventId, eventId));

    const current = result?.count || 0;
    const max = event.maxCapacity;
    const available = max - current;

    return { current, max, available };
  }
}

export const storage = new DatabaseStorage();
