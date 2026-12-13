import { ConflictError, NotFoundError } from '../../errors/AppError';
import { EventRecord } from '../../types/domain';
import { generateId } from '../../utils/id';
import { isUniqueViolation } from '../../utils/sqlite';
import { EventRepository } from './event.repository';
import {
  AddSeatsInput,
  CreateEventInput,
  SearchEventsInput,
  UpdateEventInput,
} from './event.schema';

/** Business rules for creating, browsing, and managing events. */
export class EventService {
  constructor(private readonly events: EventRepository) {}

  listUpcoming(): EventRecord[] {
    return this.events.listUpcoming(new Date().toISOString());
  }

  search(filters: SearchEventsInput): EventRecord[] {
    return this.events.search(filters, new Date().toISOString());
  }

  create(input: CreateEventInput): EventRecord {
    this.assertCodeAvailable(input.code);

    try {
      return this.events.create({
        ...input,
        id: generateId(),
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      // Guard against the race between the check above and the insert.
      if (isUniqueViolation(error)) {
        throw new ConflictError('Event code is already in use', 'EVENT_CODE_TAKEN');
      }
      throw error;
    }
  }

  update(id: string, patch: UpdateEventInput): EventRecord {
    this.getOrThrow(id);

    if (patch.code) {
      this.assertCodeAvailable(patch.code, id);
    }

    try {
      const updated = this.events.update(id, patch);
      if (!updated) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }
      return updated;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError('Event code is already in use', 'EVENT_CODE_TAKEN');
      }
      throw error;
    }
  }

  delete(id: string): void {
    if (!this.events.delete(id)) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
  }

  addSeats(id: string, input: AddSeatsInput): EventRecord {
    this.getOrThrow(id);
    const updated = this.events.addSeats(id, input.seats);
    if (!updated) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return updated;
  }

  private getOrThrow(id: string): EventRecord {
    const event = this.events.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return event;
  }

  private assertCodeAvailable(code: string, excludedEventId?: string): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== excludedEventId) {
      throw new ConflictError('Event code is already in use', 'EVENT_CODE_TAKEN');
    }
  }
}
