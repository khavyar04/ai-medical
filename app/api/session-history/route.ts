import { db } from "@/config/db";
import { sessionChatTable, usersTable } from "@/config/schema";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // ✅ FIX: await auth()
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await currentUser();

    if (!user || !user.emailAddresses?.length) {
      return NextResponse.json([], { status: 200 });
    }

    const userEmail = user.emailAddresses[0].emailAddress;

    const dbUser = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, userEmail))
      .limit(1);

    if (!dbUser.length) {
      return NextResponse.json([], { status: 200 });
    }

    const sessions = await db
      .select()
      .from(sessionChatTable)
      .where(eq(sessionChatTable.userId, dbUser[0].id))
      .orderBy(sessionChatTable.createdAt);

    return NextResponse.json(sessions.reverse());

  } catch (error) {
    console.error("Failed to fetch session history:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}