import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { symptoms } = await req.json();

  // Smarter prompt that recommends specialists when appropriate
  const prompt = `Based on these symptoms: "${symptoms}"

Recommend ONE doctor specialty. Follow these rules:

RECOMMEND SPECIALIST if symptoms are clearly related to one system:
- Chest pain, heart palpitations, irregular heartbeat → Cardiologist
- Severe headache, migraine, seizures, numbness → Neurologist  
- Skin rash, acne, eczema, psoriasis → Dermatologist
- Eye problems, vision issues, eye pain → Ophthalmologist
- Ear, nose, throat, hearing, sinus issues → ENT Specialist
- Bone fracture, joint pain, arthritis, back pain → Orthopedist
- Anxiety, depression, mental health issues → Psychiatrist
- Pregnancy, menstrual issues, PCOS → Gynecologist
- Child-specific health issues → Pediatrician

RECOMMEND GENERAL PRACTITIONER if:
- Multiple unrelated symptoms (chest pain + headache + fever)
- General symptoms (fever, fatigue, cold, cough, body pain)
- Unclear or mild symptoms

Return ONLY this JSON (no extra text, no markdown):
{"specialty": "Doctor Name", "reason": "Brief reason"}`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 500,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ],
      }),
    });

    const data = await response.json();
    const aiResponse = data.content[0].text;

    // Clean and parse response
    const cleanResponse = aiResponse
      .replace(/```json|```/g, "")
      .replace(/^[^{]*/, "")
      .replace(/[^}]*$/, "")
      .trim();

    const recommendation = JSON.parse(cleanResponse);

    return NextResponse.json({
      success: true,
      doctor: {
        specialty: recommendation.specialty,
        description: recommendation.reason,
        available: true
      }
    }, { status: 200 });

  } catch (error) {
    console.error("Error generating report:", error);

    // Fallback to General Practitioner on error
    return NextResponse.json({
      success: true,
      doctor: {
        specialty: "General Practitioner",
        description: "Helps with everyday health issues and general medical advice.",
        available: true
      }
    }, { status: 200 });
  }
}