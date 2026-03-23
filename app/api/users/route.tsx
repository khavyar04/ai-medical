import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

// File path for storing sessions
const SESSIONS_FILE = path.join(process.cwd(), "sessions.json");

// Load sessions from file
function loadSessions(): Map<string, any> {
  try {
    if (!fs.existsSync(SESSIONS_FILE)) {
      return new Map();
    }

    const data = fs.readFileSync(SESSIONS_FILE, "utf-8");

    if (!data.trim()) {
      return new Map();
    }

    const sessionsArray = JSON.parse(data);
    return new Map(sessionsArray);

  } catch (error) {
    console.error("❌ Error loading sessions:", error);
    return new Map();
  }
}

// Save sessions to file
function saveSessions(sessions: Map<string, any>) {
  try {
    const sessionsArray = Array.from(sessions.entries());
    fs.writeFileSync(
      SESSIONS_FILE,
      JSON.stringify(sessionsArray, null, 2),
      "utf-8"
    );
  } catch (error) {
    console.error("❌ Error saving sessions:", error);
  }
}

// Load sessions on startup
let sessions: Map<string, any> = loadSessions();

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 11)}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("📥 Received session creation request:", body);

    const {
      specialist,
      description,
      image,
      voiceid,
      agentPrompt,
      notes,
      doctor,
      patientGender,
      user,
    } = body;

    if (!user?.email) {
      return NextResponse.json(
        { error: "Invalid user data - missing email" },
        { status: 400 }
      );
    }

    if (!specialist && !doctor) {
      return NextResponse.json(
        { error: "Missing required fields: specialist or doctor" },
        { status: 400 }
      );
    }

    const sessionId = generateSessionId();

    const sessionData = {
      sessionId,
      specialist: specialist || doctor?.specialist || "General Physician",
      image: image || doctor?.image || "/doctor1.png",
      voiceid: voiceid || doctor?.voiceid || "Chris",
      agentPrompt:
        agentPrompt ||
        doctor?.agentPrompt ||
        "You are a helpful medical assistant.",
      doctor:
        doctor || {
          name: specialist || "Dr. Assistant",
          specialist: specialist || "General Physician",
          image: image || "/doctor1.png",
          voiceid: voiceid || "Chris",
          agentPrompt:
            agentPrompt || "You are a helpful medical assistant.",
        },
      notes: notes || "New consultation session",
      patientGender: patientGender || "Not specified",
      user,
      createdAt: new Date().toISOString(),
      messages: [],
      status: "active",
    };

    sessions.set(sessionId, sessionData);
    saveSessions(sessions);

    console.log("✅ Session created:", sessionId);
    console.log("👤 User stored:", user.email);

    return NextResponse.json({
      success: true,
      sessionId,
      message: "Session created successfully",
    });

  } catch (error) {
    console.error("❌ Error creating session:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create session",
        details:
          error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Reload sessions fresh from file
    sessions = loadSessions();

    const { searchParams } = new URL(request.url);
    const sessionid =
      searchParams.get("sessionid") ||
      searchParams.get("sessionId");

    console.log("🔍 Fetching session:", sessionid);

    if (!sessionid) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400 }
      );
    }

    const sessionData = sessions.get(sessionid);

    if (!sessionData) {
      console.error("❌ Session not found:", sessionid);
      return NextResponse.json(
        { error: "Session not found" },
        { status: 404 }
      );
    }

    console.log("✅ Session found:", sessionData);

    return NextResponse.json(sessionData);

  } catch (error) {
    console.error("❌ Error fetching session:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch session",
        details:
          error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}