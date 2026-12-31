import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, isOwnerEmail } from "@/lib/auth";
import {
  createSubmission,
  readSubmissions,
  SubmissionStatus,
  updateSubmissionStatus,
} from "@/lib/submissions-store";

export async function GET() {
  const submissions = await readSubmissions();
  return NextResponse.json({ submissions });
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const title = String(body.title ?? "").trim();
    const url = String(body.url ?? "").trim();
    const shelf = String(body.shelf ?? "dsa").trim();
    const type = String(body.type ?? "Course").trim();
    const pricing = String(body.pricing ?? "Free").trim();
    const note = String(body.note ?? "").trim();
    const submittedBy =
      (session?.user?.name ?? session?.user?.email ?? "").trim() || null;

    if (!title || !url) {
      return NextResponse.json(
        { error: "Title and URL are required." },
        { status: 400 }
      );
    }

    const submission = await createSubmission({
      title,
      url,
      shelf,
      type,
      pricing,
      note,
      submittedBy,
    });

    return NextResponse.json({ submission }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isOwnerEmail(session.user.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = String(body.id ?? "").trim();
    const status = String(body.status ?? "") as SubmissionStatus;

    if (!id || !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Valid id and status are required." },
        { status: 400 }
      );
    }

    const updated = await updateSubmissionStatus(id, status);
    if (!updated) {
      return NextResponse.json(
        { error: "Submission not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ submission: updated });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
