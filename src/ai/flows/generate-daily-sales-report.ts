'use server';
/**
 * @fileOverview Generates a daily sales report in CSV format.
 *
 * - generateDailySalesReport - Creates a CSV string from sales data.
 * - GenerateDailySalesReportInput - The input type for the function.
 * - GenerateDailySalesReportOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateDailySalesReportInputSchema = z.object({
  reportData: z.string().describe('A JSON string containing the daily report data, including closed orders, revenue, etc.'),
});
export type GenerateDailySalesReportInput = z.infer<typeof GenerateDailySalesReportInputSchema>;

const GenerateDailySalesReportOutputSchema = z.object({
  csvData: z.string().describe('The sales report formatted as a CSV string.'),
});
export type GenerateDailySalesReportOutput = z.infer<typeof GenerateDailySalesReportOutputSchema>;

export async function generateDailySalesReport(input: GenerateDailySalesReportInput): Promise<GenerateDailySalesReportOutput> {
  return generateDailySalesReportFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateDailySalesReportPrompt',
  input: {schema: GenerateDailySalesReportInputSchema},
  output: {schema: GenerateDailySalesReportOutputSchema},
  prompt: `You are a data processing agent. Your task is to convert a JSON object containing daily sales data into a valid CSV format string.

The JSON data is provided below. You must create a CSV with the following headers:
"OrderID", "Table", "Pax", "CustomerName", "CustomerType", "Subtotal", "Tax", "TotalAmount", "Time"

Parse the 'closedOrders' array from the JSON and map each order to a row in the CSV. Ensure all values are properly quoted.

JSON Data:
{{{reportData}}}`,
});

const generateDailySalesReportFlow = ai.defineFlow(
  {
    name: 'generateDailySalesReportFlow',
    inputSchema: GenerateDailySalesReportInputSchema,
    outputSchema: GenerateDailySalesReportOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
