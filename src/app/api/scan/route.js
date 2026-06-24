import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API
const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

export async function POST(req) {
  try {
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini API Key is not configured on the server.' },
        { status: 500 }
      );
    }

    const { imageBase64, mimeType } = await req.json();

    if (!imageBase64 || !mimeType) {
      return NextResponse.json(
        { error: 'Missing imageBase64 or mimeType parameter.' },
        { status: 400 }
      );
    }

    // Convert base64 data for Gemini API
    const imagePart = {
      inlineData: {
        data: imageBase64.split(',')[1] || imageBase64,
        mimeType: mimeType
      }
    };

    // Use Gemini 1.5 Flash for speed and cost-efficiency
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
      }
    });

    const prompt = `
      You are an expert receipt scanning assistant. Scan the provided receipt image and extract the following details. 
      Return your answer strictly in a JSON object with this structure:
      {
        "description": "A short, descriptive label in Malay (e.g., 'Bil Aircond', 'Beli Simen', 'Hardware & Paku', 'Pembayaran Elektrik'). Look for merchant names or items purchased to create a good summary.",
        "amount": 123.45 (float representing the total amount paid. Look for 'TOTAL', 'NETT', 'CASH', or final payable amount),
        "payment_date": "YYYY-MM-DD" (the date of the receipt/payment. If not found, use the current date or empty string)
      }

      Ensure:
      - The 'amount' is a number, not a string.
      - Keep description concise and clear in Malay.
    `;

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = response.text();

    const parsedData = JSON.parse(text);

    return NextResponse.json(parsedData);
  } catch (error) {
    console.error('Gemini OCR Error:', error);
    return NextResponse.json(
      { error: 'Gagal mengimbas resit. Sila pastikan gambar adalah resit yang jelas.' },
      { status: 500 }
    );
  }
}
