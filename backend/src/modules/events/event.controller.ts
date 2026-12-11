import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/response';
import { ListEventsQuery, SearchEventsQuery } from './event.schema';
import { eventService } from './event.service';

export class EventController {
  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await eventService.createEvent(req.body);
      sendSuccess(res, { event }, 'Event created successfully', 201);
    } catch (err) {
      next(err);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await eventService.listEvents(req.query as unknown as ListEventsQuery);
      sendSuccess(res, result, 'Events retrieved successfully', 200);
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await eventService.searchEvents(req.query as unknown as SearchEventsQuery);
      sendSuccess(res, result, 'Events search completed successfully', 200);
    } catch (err) {
      next(err);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await eventService.getEventById(req.params.id as string);
      sendSuccess(res, { event }, 'Event retrieved successfully', 200);
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await eventService.updateEvent(req.params.id as string, req.body);
      sendSuccess(res, { event }, 'Event updated successfully', 200);
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await eventService.deleteEvent(req.params.id as string);
      sendSuccess(res, result, 'Event deleted successfully', 200);
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await eventService.addSeats(req.params.id as string, req.body);
      sendSuccess(res, { event }, 'Seats added successfully', 200);
    } catch (err) {
      next(err);
    }
  };

  listBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await eventService.getEventBookings(req.params.id as string);
      sendSuccess(res, result, 'Event bookings retrieved successfully', 200);
    } catch (err) {
      next(err);
    }
  };
}

export const eventController = new EventController();
