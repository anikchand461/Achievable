import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, isOwnerEmail } from "@/lib/auth";
import { createReview, deleteReview, readReviewsBySlug } from "@/lib/reviews-store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = (searchParams.get("slug") ?? "").trim();
  if (!slug) {
    return NextResponse.json({ error: "Resource slug is required." }, { status: 400 });
  }
  const reviews = await readReviewsBySlug(slug);
  return NextResponse.json({ reviews });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Please sign in to post a review." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const slug = String(body.slug ?? "").trim();
    const comment = String(body.comment ?? "").trim().slice(0, 1000);
    const rating = Number(body.rating ?? 5);

    if (!slug || !comment) {
      return NextResponse.json(
        { error: "Resource slug and review comment are required." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating must be between 1 and 5." },
        { status: 400 }
      );
    }

    const userEmail = session.user.email.trim().toLowerCase();
    const userName = (session.user.name ?? userEmail.split("@")[0] ?? "Student").trim();

    const review = await createReview({
      resourceSlug: slug,
      userEmail,
      userName,
      rating,
      comment,
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isOwnerEmail(session.user.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") ?? "").trim();
  if (!id) {
    return NextResponse.json({ error: "Review id is required." }, { status: 400 });
  }

  const deleted = await deleteReview(id);
  if (!deleted) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, deletedId: id });
}
