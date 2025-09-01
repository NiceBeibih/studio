'use server';
/**
 * @fileOverview Manages real-time inventory updates based on sales transactions.
 *
 * - updateStockLevels - Updates stock levels based on sales data.
 * - UpdateStockLevelsInput - The input type for the updateStockLevels function.
 * - UpdateStockLevelsOutput - The return type for the updateStockLevels function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const UpdateStockLevelsInputSchema = z.object({
  transactionDetails: z.string().describe('Details of the sales transaction, including items sold and quantities.'),
});
export type UpdateStockLevelsInput = z.infer<typeof UpdateStockLevelsInputSchema>;

const UpdateStockLevelsOutputSchema = z.object({
  updatedInventory: z.string().describe('A summary of the updated inventory levels for each item.'),
});
export type UpdateStockLevelsOutput = z.infer<typeof UpdateStockLevelsOutputSchema>;

export async function updateStockLevels(input: UpdateStockLevelsInput): Promise<UpdateStockLevelsOutput> {
  return updateStockLevelsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'updateStockLevelsPrompt',
  input: {schema: UpdateStockLevelsInputSchema},
  output: {schema: UpdateStockLevelsOutputSchema},
  prompt: `Analyze the following sales transaction details and update the inventory levels accordingly. Provide a summary of the updated inventory.

Transaction Details: {{{transactionDetails}}}

Consider current stock levels. If any items are below the acceptable level, flag for restocking.`,
});

const updateStockLevelsFlow = ai.defineFlow(
  {
    name: 'updateStockLevelsFlow',
    inputSchema: UpdateStockLevelsInputSchema,
    outputSchema: UpdateStockLevelsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
