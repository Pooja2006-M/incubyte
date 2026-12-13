import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number()
    .int('Ticket count must be a whole number')
    .min(1, 'At least one ticket is required'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
