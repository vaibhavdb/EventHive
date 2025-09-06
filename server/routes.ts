import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertEventSchema, insertAttendeeSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all events
  app.get("/api/events", async (req: Request, res: Response) => {
    try {
      const events = await storage.getEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  // Get single event with attendees
  app.get("/api/events/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const event = await storage.getEvent(id);
      
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      
      res.json(event);
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ message: "Failed to fetch event" });
    }
  });

  // Create new event
  app.post("/api/events", async (req: Request, res: Response) => {
    try {
      const validatedData = insertEventSchema.parse(req.body);
      
      // Validate that start time is in the future
      const startTime = new Date(validatedData.startTime);
      if (startTime <= new Date()) {
        return res.status(400).json({ message: "Start time must be in the future" });
      }
      
      const event = await storage.createEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      }
      console.error("Error creating event:", error);
      res.status(500).json({ message: "Failed to create event" });
    }
  });

  // Update event
  app.put("/api/events/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const validatedData = req.body; // Skip validation for update for now
      
      const event = await storage.updateEvent(id, validatedData);
      
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      
      res.json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      }
      console.error("Error updating event:", error);
      res.status(500).json({ message: "Failed to update event" });
    }
  });

  // Delete event
  app.delete("/api/events/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteEvent(id);
      
      if (!success) {
        return res.status(404).json({ message: "Event not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ message: "Failed to delete event" });
    }
  });

  // Register attendee for event
  app.post("/api/events/:eventId/register", async (req: Request, res: Response) => {
    try {
      const { eventId } = req.params;
      const validatedData = insertAttendeeSchema.parse({
        ...req.body,
        eventId
      });

      // Check if event exists and get capacity info
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      // Check if event has already started
      if (new Date() >= event.startTime) {
        return res.status(400).json({ message: "Cannot register for events that have already started" });
      }

      // Check for duplicate registration
      const isDuplicate = await storage.checkDuplicateRegistration(eventId, validatedData.email);
      if (isDuplicate) {
        return res.status(409).json({ message: "Email is already registered for this event" });
      }

      // Check capacity
      const capacity = await storage.checkEventCapacity(eventId);
      if (capacity.available <= 0) {
        return res.status(409).json({ message: "Event is at full capacity" });
      }

      const attendee = await storage.registerAttendee(validatedData);
      res.status(201).json(attendee);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      }
      console.error("Error registering attendee:", error);
      res.status(500).json({ message: "Failed to register attendee" });
    }
  });

  // Get attendees for event
  app.get("/api/events/:eventId/attendees", async (req: Request, res: Response) => {
    try {
      const { eventId } = req.params;
      
      // Verify event exists
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      
      const attendees = await storage.getEventAttendees(eventId);
      res.json(attendees);
    } catch (error) {
      console.error("Error fetching attendees:", error);
      res.status(500).json({ message: "Failed to fetch attendees" });
    }
  });

  // Remove attendee
  app.delete("/api/attendees/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const success = await storage.removeAttendee(id);
      
      if (!success) {
        return res.status(404).json({ message: "Attendee not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error removing attendee:", error);
      res.status(500).json({ message: "Failed to remove attendee" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
