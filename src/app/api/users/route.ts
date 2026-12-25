import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getUserByEmail,
  HitProgramType,
  readTrackedUsers,
  updateUserVerificationStatus,
  VerificationStatus,
  verifyHitStudent,
} from "@/lib/users-store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  if (searchParams.get("me") === "1") {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ user: null });
    }
    const user = (await getUserByEmail(session.user.email)) ?? null;
    return NextResponse.json({ user });
  }

  const users = (await readTrackedUsers()).sort((a, b) =>
    b.lastLoginAt.localeCompare(a.lastLoginAt)
  );
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { error: "Please sign in with Google first." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const programType = (body.programType ?? "B.Tech (MAKAUT)") as HitProgramType;
    const branch = String(body.branch ?? "CSE").trim();
    const rollNumber = String(body.rollNumber ?? "").trim();

    const result = await verifyHitStudent({
      email: session.user.email,
      programType,
      branch,
      rollNumber,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ user: result.user });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body.id ?? "").trim();
    const status = String(body.verificationStatus ?? "") as VerificationStatus;

    if (!id || !["unverified", "verified", "blocked"].includes(status)) {
      return NextResponse.json(
        { error: "Valid user id and status are required." },
        { status: 400 }
      );
    }

    const updated = await updateUserVerificationStatus(id, status);
    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
