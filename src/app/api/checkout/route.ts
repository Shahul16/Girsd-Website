import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getRegistrationPhase, phasePrice, type Event } from "@/lib/data/events";
import type { Course } from "@/lib/data/courses";
import type { MembershipTier } from "@/lib/data/memberships";
import { SITE } from "@/lib/site";
import { getAdminClient, getUserFromRequest, hasActiveMembership } from "@/lib/server/supabase-admin";
import { getSiteContent } from "@/lib/server/site-content";

export const runtime = "nodejs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getAllowedCheckoutOrigin(req: NextRequest): string | null {
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL || SITE.domain;
  let canonicalOrigin: string;
  try {
    canonicalOrigin = new URL(configuredOrigin).origin;
  } catch {
    console.error("NEXT_PUBLIC_SITE_URL is not a valid URL.");
    return null;
  }

  const allowedOrigins = new Set([canonicalOrigin, new URL(SITE.domain).origin]);
  const requestOrigin = req.headers.get("origin");
  if (!requestOrigin) return canonicalOrigin;

  try {
    const parsedOrigin = new URL(requestOrigin);
    if (parsedOrigin.origin === requestOrigin && allowedOrigins.has(parsedOrigin.origin)) {
      return parsedOrigin.origin;
    }
    if (
      process.env.NODE_ENV !== "production" &&
      parsedOrigin.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(parsedOrigin.hostname)
    ) {
      return parsedOrigin.origin;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Creates a real Stripe Checkout Session. Prices are computed SERVER-SIDE
 * from the site's data files (never trusted from the client), and the member
 * discount (10% tickets / configured course discount) is verified server-side.
 *
 * Env (Railway → Variables): STRIPE_SECRET_KEY (+ Supabase vars for auth).
 */
export async function POST(req: NextRequest) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: "Payments are not configured yet (STRIPE_SECRET_KEY missing)." },
      { status: 503 }
    );
  }

  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Please log in to complete checkout." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const type = String(body.type ?? "");
  const quantity = Math.min(5, Math.max(1, Number(body.quantity) || 1));
  const [eventContent, courseContent, tierContent, siteContent] = await Promise.all([
    getSiteContent("events"),
    getSiteContent("courses"),
    getSiteContent("membership_tiers"),
    getSiteContent("site"),
  ]);
  const currentEvents = Array.isArray(eventContent) ? eventContent as Event[] : [];
  const currentCourses = Array.isArray(courseContent) ? courseContent as Course[] : [];
  const currentTiers = Array.isArray(tierContent) ? tierContent as MembershipTier[] : [];
  const site = {
    ...SITE,
    ...(isRecord(siteContent) ? siteContent : {}),
  };
  let applicationId = "";

  // --- Build the priced item server-side --------------------------------
  let title = "";
  let description = "";
  let unitPrice = 0; // GBP
  let discountRate = 0;
  let slug = "";
  let tierName = "";
  let eventTitle = "";
  let ticketAttendees: Array<{
    full_name: string;
    email: string;
    affiliation: string | null;
    country: string | null;
  }> = [];
  let ticketAdmin: ReturnType<typeof getAdminClient> = null;

  if (type === "ticket") {
    const event = currentEvents.find((item) => item.slug === String(body.event ?? ""));
    const tier = event?.tickets.find((t: { id: string }) => t.id === String(body.tier ?? ""));
    if (!event || !tier) return NextResponse.json({ error: "Unknown event or ticket tier." }, { status: 400 });
    const startsAt = Date.parse(event.date);
    if (!Number.isFinite(startsAt)) {
      console.error("Event checkout has an invalid start date:", event.slug, event.date);
      return NextResponse.json({ error: "This event is not configured for registration." }, { status: 503 });
    }
    if (startsAt <= Date.now()) {
      return NextResponse.json({ error: "Registration for this event has closed." }, { status: 409 });
    }
    if (!Array.isArray(body.attendees) || body.attendees.length !== quantity) {
      return NextResponse.json({ error: "Enter the details for every delegate." }, { status: 400 });
    }
    ticketAttendees = body.attendees.map((attendee: unknown) => {
      if (!isRecord(attendee)) return { full_name: "", email: "", affiliation: null, country: null };
      const fullName = typeof attendee.fullName === "string" ? attendee.fullName.trim() : "";
      const email = typeof attendee.email === "string" ? attendee.email.trim().toLowerCase() : "";
      const affiliation = typeof attendee.affiliation === "string" ? attendee.affiliation.trim() : "";
      const country = typeof attendee.country === "string" ? attendee.country.trim() : "";
      return {
        full_name: fullName,
        email,
        affiliation: affiliation || null,
        country: country || null,
      };
    });
    const validAttendees = ticketAttendees.every((attendee) =>
      attendee.full_name.length > 0 &&
      attendee.full_name.length <= 160 &&
      attendee.email.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendee.email) &&
      (!attendee.affiliation || attendee.affiliation.length <= 160) &&
      (!attendee.country || attendee.country.length <= 100)
    );
    if (!validAttendees) {
      return NextResponse.json({ error: "Check each delegate’s name, email, organisation, and country." }, { status: 400 });
    }
    ticketAdmin = getAdminClient();
    if (!ticketAdmin) {
      return NextResponse.json({ error: "Conference registration is temporarily unavailable." }, { status: 503 });
    }
    const isMember = await hasActiveMembership(user.id);
    const phase = getRegistrationPhase(event);
    title = `${event.acronym} — ${tier.name}`;
    description = `${event.title} · ${phase.label}`;
    eventTitle = event.title;
    unitPrice = phasePrice(tier.price, phase.multiplier);
    discountRate = isMember ? SITE.memberDiscount : 0;
    slug = event.slug;
    tierName = tier.name;
  } else if (type === "course") {
    const course = currentCourses.find((item) => item.slug === String(body.course ?? ""));
    if (!course) return NextResponse.json({ error: "Unknown course." }, { status: 400 });
    const isMember = await hasActiveMembership(user.id);
    title = course.title;
    description = `${course.duration} online course`;
    unitPrice = course.price;
    discountRate = isMember ? site.courseMemberDiscount : 0;
    slug = course.slug;
  } else if (type === "membership") {
    applicationId = String(body.application_id ?? "");
    if (!applicationId) {
      return NextResponse.json({ error: "Submit a membership application before checkout." }, { status: 400 });
    }
    const admin = getAdminClient();
    if (!admin) return NextResponse.json({ error: "Membership checkout is temporarily unavailable." }, { status: 503 });
    const { data: application, error: applicationError } = await admin
      .from("membership_applications")
      .select("id, user_id, tier_id, tier_name, annual_fee, payment_status")
      .eq("id", applicationId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (applicationError) {
      console.error("Could not verify membership application for checkout:", applicationError);
      return NextResponse.json({ error: "Could not verify your membership application." }, { status: 503 });
    }
    if (!application || application.payment_status !== "unpaid") {
      return NextResponse.json({ error: "This membership application is unavailable for payment." }, { status: 404 });
    }
    const selectedTier = currentTiers.find((item) => item.id === application.tier_id);
    if (!selectedTier || selectedTier.id !== String(body.tier ?? "")) {
      return NextResponse.json({ error: "The membership tier does not match your application." }, { status: 400 });
    }
    const fee = Number(application.annual_fee);
    if (!Number.isFinite(fee) || fee <= 0) {
      return NextResponse.json({ error: "The membership fee on your application is invalid." }, { status: 400 });
    }
    title = `GIRSD ${application.tier_name} Membership`;
    description = "Annual membership — 12 months from purchase";
    unitPrice = fee;
    slug = application.tier_id;
    tierName = application.tier_name;
  } else {
    return NextResponse.json({ error: "Unknown item type." }, { status: 400 });
  }

  const courseMemberDiscount = typeof site.courseMemberDiscount === "number" &&
    Number.isFinite(site.courseMemberDiscount) &&
    site.courseMemberDiscount >= 0 &&
    site.courseMemberDiscount < 1
    ? site.courseMemberDiscount
    : SITE.courseMemberDiscount;
  if (type === "course" && discountRate !== 0) discountRate = courseMemberDiscount;

  const qty = type === "ticket" ? quantity : 1;
  const unitPence = Math.round(unitPrice * (1 - discountRate) * 100);
  if (!Number.isSafeInteger(unitPence) || unitPence <= 0) {
    console.error("Invalid checkout amount calculated from published site content:", { type, unitPrice, discountRate });
    return NextResponse.json({ error: "The checkout price is not configured correctly. Please contact support." }, { status: 503 });
  }
  if (discountRate > 0) {
    description += ` · includes ${Math.round(discountRate * 100)}% member discount`;
  }

  const origin = getAllowedCheckoutOrigin(req);
  if (!origin) {
    return NextResponse.json({ error: "Checkout must be started from the official website." }, { status: 403 });
  }
  const requestedReturnTo =
    typeof body.returnTo === "string" && body.returnTo.startsWith("/") && !body.returnTo.startsWith("//")
      ? body.returnTo
      : "/";
  const returnToUrl = new URL(requestedReturnTo, origin);
  const returnTo = returnToUrl.origin === origin ? returnToUrl.toString() : `${origin}/`;

  try {
    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      allow_promotion_codes: true,
      customer_email: user.email ?? undefined,
      line_items: [
        {
          quantity: qty,
          price_data: {
            currency: "gbp",
            unit_amount: unitPence,
            product_data: { name: title, description },
          },
        },
      ],
      metadata: {
        user_id: user.id,
        kind: type,
        slug,
        tier: tierName,
        quantity: String(qty),
        title,
        application_id: applicationId,
        attendee_count: type === "ticket" ? String(ticketAttendees.length) : "",
      },
      success_url: `${origin}/checkout/confirmation?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: returnTo,
    });
    if (!session.url) {
      return NextResponse.json({ error: "Could not start the payment. Please try again in a moment." }, { status: 503 });
    }
    if (type === "ticket" && ticketAdmin) {
      const { error: registrationError } = await ticketAdmin.from("conference_registrations").insert(
        ticketAttendees.map((attendee, index) => ({
          ...attendee,
          attendee_number: index + 1,
          user_id: user.id,
          event_slug: slug,
          event_title: eventTitle,
          ticket_tier: tierName,
          stripe_session_id: session.id,
          payment_status: "pending",
        }))
      );
      if (registrationError) {
        console.error("Could not save pending conference attendee registrations:", registrationError);
        try {
          await stripe.checkout.sessions.expire(session.id);
        } catch (expireError) {
          console.error("Could not expire checkout after registration write failed:", expireError);
        }
        return NextResponse.json({ error: "Could not save delegate details. Please try again." }, { status: 503 });
      }
    }
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe session error:", err);
    return NextResponse.json(
      { error: "Could not start the payment. Please try again in a moment." },
      { status: 502 }
    );
  }
}
