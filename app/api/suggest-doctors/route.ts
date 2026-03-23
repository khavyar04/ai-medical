import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const symptoms = searchParams.get("symptoms")?.toLowerCase() || "";

    if (!symptoms) {
        return NextResponse.json({ error: "No symptoms provided" }, { status: 400 });
    }

    // Doctor specialization mapping
    const doctorMap: Record<string, string[]> = {
        "General Physician": [
            "fever", "headache", "cold", "cough", "fatigue", "weakness", "body pain", "vomiting",
            "nausea", "dizziness", "sore throat", "flu", "chills", "loss of appetite"
        ],
        "Cardiologist": [
            "chest pain", "palpitations", "shortness of breath", "high blood pressure", "heart pain",
            "irregular heartbeat", "fainting", "swelling in legs"
        ],
        "Dermatologist": [
            "rash", "acne", "itching", "dry skin", "eczema", "psoriasis", "pimples", "skin allergy",
            "hair fall", "dandruff"
        ],
        "Neurologist": [
            "migraine", "seizure", "memory loss", "numbness", "tingling", "difficulty speaking",
            "weakness on one side", "loss of balance", "tremors"
        ],
        "Orthopedic Surgeon": [
            "joint pain", "back pain", "neck pain", "knee pain", "shoulder pain", "fracture",
            "bone pain", "swelling in joints", "arthritis"
        ],
        "Gastroenterologist": [
            "stomach pain", "bloating", "diarrhea", "constipation", "acid reflux", "heartburn",
            "nausea", "vomiting", "loss of appetite"
        ],
        "Endocrinologist": [
            "weight gain", "weight loss", "thyroid", "fatigue", "excessive thirst",
            "increased urination", "diabetes", "hormonal imbalance"
        ],
        "Psychiatrist": [
            "depression", "anxiety", "insomnia", "stress", "panic attacks", "mood swings",
            "low motivation", "suicidal thoughts", "fear", "anger issues"
        ],
        "Pulmonologist": [
            "shortness of breath", "wheezing", "chest tightness", "persistent cough",
            "asthma", "breathing difficulty"
        ],
        "Ophthalmologist": [
            "blurry vision", "eye pain", "red eyes", "watery eyes", "itchy eyes",
            "sensitivity to light", "vision loss"
        ],
        "ENT Specialist": [
            "ear pain", "hearing loss", "sinus", "nose block", "sore throat", "tonsillitis",
            "voice change", "ringing in ears"
        ],
        "Urologist": [
            "painful urination", "blood in urine", "frequent urination", "urinary infection",
            "kidney pain", "incontinence"
        ],
        "Gynecologist": [
            "irregular periods", "menstrual cramps", "pregnancy", "vaginal discharge",
            "menopause symptoms", "pelvic pain", "fertility issues"
        ],
        "Pediatrician": [
            "child fever", "infant cough", "vomiting in children", "child diarrhea",
            "loss of appetite in children", "rashes in baby"
        ],
        "Dentist": [
            "toothache", "bleeding gums", "bad breath", "cavity", "jaw pain", "sensitive teeth",
            "swollen gums"
        ],
    };

    const matchedDoctors: { doctor: string; reason: string }[] = [];

    for (const [doctor, symptomList] of Object.entries(doctorMap)) {
        const matched = symptomList.some((symptom) => symptoms.includes(symptom));
        if (matched) {
            matchedDoctors.push({
                doctor,
                reason: `Possible match for symptoms related to ${doctor.toLowerCase()}`,
            });
        }
    }

    if (matchedDoctors.length === 0) {
        matchedDoctors.push({
            doctor: "General Physician",
            reason: "No specific match found, consulting a general physician is recommended.",
        });
    }

    return NextResponse.json({
        doctors: matchedDoctors.map((d) => `${d.doctor} — ${d.reason}`),
    });
}
