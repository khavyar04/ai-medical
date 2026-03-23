import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const SESSIONS_FILE = path.join(process.cwd(), 'sessions.json');

function loadSessions(): Map<string, any> {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const data = fs.readFileSync(SESSIONS_FILE, 'utf-8');
      const sessionsArray = JSON.parse(data);
      return new Map(sessionsArray);
    }
  } catch (error) {
    console.error('Error loading sessions:', error);
  }
  return new Map();
}

function saveSessions(sessions: Map<string, any>) {
  try {
    const sessionsArray = Array.from(sessions.entries());
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessionsArray, null, 2));
  } catch (error) {
    console.error('Error saving sessions:', error);
  }
}

let sessions = loadSessions();

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("📥 Received session creation request:", body);

    const {
      specialist,
      image,
      voiceid,
      agentPrompt,
      notes,
      doctor,
      patientGender,
      patientInfo,
      user,
    } = body;

    if (!specialist && !doctor) {
      return NextResponse.json(
        { error: 'Missing required fields: specialist or doctor' },
        { status: 400 }
      );
    }

    // ✅ Build a safe user object — never reject if email is missing
    const resolvedUser = {
      name: user?.name || patientInfo?.name || 'Guest',
      email:
        user?.email ||
        patientInfo?.email ||
        `${(patientInfo?.name || 'guest').toLowerCase().replace(/\s+/g, '.')}@guest.clinidoc.com`,
    };

    const sessionId = generateSessionId();

    const sessionData = {
      sessionId,
      specialist: specialist || doctor?.specialist || 'General Physician',
      image: image || doctor?.image || '/doctor1.png',
      voiceid: voiceid || doctor?.voiceid || 'Chris',
      agentPrompt:
        agentPrompt || doctor?.agentPrompt || 'You are a helpful medical assistant.',
      doctor: doctor || {
        name: specialist || 'Dr. Assistant',
        specialist: specialist || 'General Physician',
        image: image || '/doctor1.png',
        voiceid: voiceid || 'Chris',
        agentPrompt: agentPrompt || 'You are a helpful medical assistant.',
      },
      notes: notes || 'New consultation session',
      patientGender: patientGender || patientInfo?.gender || 'Not specified',
      patientInfo: patientInfo || null,
      user: resolvedUser,
      createdAt: new Date().toISOString(),
      messages: [],
      status: 'active',
    };

    sessions.set(sessionId, sessionData);
    saveSessions(sessions);

    console.log("✅ Session created:", sessionId);
    console.log("👤 User stored:", resolvedUser.email);

    return NextResponse.json({
      success: true,
      sessionId,
      message: 'Session created successfully',
    });

  } catch (error) {
    console.error("❌ Error creating session:", error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create session',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    sessions = loadSessions();

    const { searchParams } = new URL(request.url);
    const sessionid = searchParams.get('sessionid') || searchParams.get('sessionId');

    console.log("🔍 Fetching session:", sessionid);
    console.log("📊 Available sessions:", Array.from(sessions.keys()));

    if (!sessionid) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      );
    }

    const sessionData = sessions.get(sessionid);

    if (!sessionData) {
      console.error("❌ Session not found:", sessionid);
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    console.log("✅ Session found:", sessionData);
    return NextResponse.json(sessionData);

  } catch (error) {
    console.error("❌ Error fetching session:", error);
    return NextResponse.json(
      {
        error: 'Failed to fetch session',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}