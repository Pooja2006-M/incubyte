import { z } from 'zod';

export const eventCategorySchema = z.enum([
  'concert',
  'conference',
  'sports',
  'theatre',
]);

const isoDateTimeSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Must be a valid date and time')
  .transform((value) => new Date(value).toISOString());

export const createEventSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Event code is required')
    .max(40, 'Event code is too long')
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2, 'Event name is required').max(120),
  venue: z.string().trim().min(2, 'Venue is required').max(160),
  category: eventCategorySchema,
  dateTime: isoDateTimeSchema,
  price: z.number().nonnegative('Price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Seats must be a whole number')
    .nonnegative('Seats cannot be negative'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1'),
});

export const searchQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: eventCategorySchema.optional(),
    from: isoDateTimeSchema.optional(),
    to: isoDateTimeSchema.optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'The "from" date must be before the "to" date',
    path: ['from'],
  })
  .refine((query) => query.minPrice === undefined || query.maxPrice === undefined || query.minPrice <= query.maxPrice, {
    message: 'minPrice must be less than or equal to maxPrice',
    path: ['minPrice'],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type SearchEventsInput = z.infer<typeof searchQuerySchema>;
