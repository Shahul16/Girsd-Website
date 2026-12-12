import Link from "next/link";
import CountUp from "@/components/CountUp";
import TrustBadges from "@/components/TrustBadges";
import EventsCarousel from "@/components/EventsCarousel";
import Testimonials from "@/components/Testimonials";
import HomeHeroCarousel from "@/components/HomeHeroCarousel";
import Reveal from "@/components/Reveal";
import { events, nextEvent } from "@/lib/data/events";
import { courses } from "@/lib/data/courses";
import { SITE } from "@/lib/site";
import { courseImage } from "@/lib/images";
import type { Event } from "@/lib/data/events";
import type { Course } from "@/lib/data/courses";
import type { HeroSlide } from "@/lib/hero";
import PromotionBanner from "@/components/PromotionBanner";
import { getSiteContent } from "@/lib/server/site-content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [eventContent, courseContent, heroContent, siteContent] = await Promise.all([
    getSiteContent("events"),
    getSiteContent("courses"),
    getSiteContent("hero"),
    getSiteContent("site"),
  ]);
  const currentEvents = Array.isArray(eventContent) ? eventContent as Event[] : events;
  const currentCourses = Array.isArray(courseContent) ? courseContent as Course[] : courses;
  const services = Array.isArray(heroContent) ? heroContent as HeroSlide[] : [];
  const site = siteContent && typeof siteContent === "object" ? siteContent as typeof SITE : SITE;
  const upcoming =
    currentEvents.filter((e) => new Date(e.date) > new Date()).sort((a, b) => +new Date(a.date) - +new Date(b.date))[0] ??
    currentEvents[0] ?? nextEvent();
  const featuredCourses = currentCourses.slice(0, 3);

  const parseStat = (val: any, fallbackNum: number, fallbackSuffix = "") => {
    if (typeof val === "number") return { num: val, suffix: fallbackSuffix };
    if (typeof val === "string") {
      const cleaned = val.replace(/,/g, "").trim();
      const match = cleaned.match(/^(\d+)(.*)$/);
      if (match) {
        return { num: parseInt(match[1], 10), suffix: match[2] || fallbackSuffix };
      }
    }
    return { num: fallbackNum, suffix: fallbackSuffix };
  };

  return (
    <>
      <HomeHeroCarousel slides={services} upcomingEvent={upcoming} />
      <PromotionBanner placement="home" />

      {/* STATS */}
      <section className="relative z-10 border-b border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-slate-100 px-4 py-12 text-center md:grid-cols-4">
          {[
            { ...parseStat(site.stats.members, 2500, "+"), label: "Members worldwide" },
            { ...parseStat(site.stats.conferences, 18, ""), label: "Conferences delivered" },
            { ...parseStat(site.stats.countries, 50, "+"), label: "Countries represented" },
            { ...parseStat(site.stats.papers, 1200, "+"), label: "Papers presented" },
          ].map((s) => (
            <div key={s.label} className="px-4 py-2">
              <p className="font-display text-4xl font-bold tracking-tight text-navy sm:text-5xl">
                <CountUp end={s.num} suffix={s.suffix} />
              </p>
              <div className="mx-auto my-2.5 h-0.5 w-8 rounded-full bg-gold/70" />
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ACCREDITATIONS */}
      <section className="border-b border-slate-200/80 bg-slate-50/70" aria-label="Accreditations and registrations">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <TrustBadges variant="light" heading="Accredited & Registered" />
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-7xl px-4 py-24">
        <Reveal className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-dark">Our Programmes</p>
          <h2 className="flourish mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">What We Do</h2>
          <p className="mx-auto mt-5 max-w-2xl text-center text-base leading-relaxed text-slate-600">
            Seven programmes, one purpose: connecting rigorous research with
            practical capability for academics, students and industry.
          </p>
        </Reveal>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <Reveal key={s.title} delay={i * 80}>
              <Link href={s.href} className="card card-lift group flex h-full flex-col p-6">
                <span className="inline-flex w-fit rounded-lg bg-navy p-3 text-gold transition group-hover:bg-gold group-hover:text-navy">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={s.icon} />
                  </svg>
                </span>
                <h3 className="mt-4 font-display text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.description}</p>
                <span className="mt-auto pt-4 inline-block text-sm font-semibold text-gold-dark group-hover:underline">
                  Learn more →
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* UPCOMING EVENTS */}
      <section className="bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-navy-light/40 via-navy to-navy-dark py-24 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Global Conferences & Summits</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">Upcoming Events</h2>
              <p className="mt-2 text-slate-300">Choose your next opportunity to present, learn and connect.</p>
            </div>
            <Link href="/events" className="btn-gold">View all events</Link>
          </Reveal>
          <div className="mt-12">
            <EventsCarousel events={currentEvents} />
          </div>
        </div>
      </section>

      {/* COURSES TEASER */}
      <section className="mx-auto max-w-7xl px-4 py-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-dark">Executive & Clinical Certificates</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Featured Courses</h2>
            <p className="mt-2 text-slate-600">Certified, tutor-supported online learning.</p>
          </div>
          <Link href="/courses" className="btn-navy">Browse all courses</Link>
        </Reveal>
        <div className="mt-12 grid gap-7 md:grid-cols-3">
          {featuredCourses.map((c, i) => (
            <Reveal key={c.slug} delay={i * 100}>
              <Link href={`/courses/${c.slug}`} className="card card-lift group flex h-full flex-col overflow-hidden">
                <div className="img-zoom relative h-48 shrink-0">
                  <img src={c.image ?? courseImage(c.category)} alt="" loading="lazy" width={500} height={300} className="h-full w-full object-cover" />
                  <span className="absolute left-3 top-3 rounded-full bg-navy/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold backdrop-blur-sm">
                    {c.level}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs font-semibold uppercase tracking-widest text-gold-dark">{c.category}</p>
                  <h3 className="mt-2 font-display text-xl font-bold leading-snug group-hover:text-gold-dark">{c.title}</h3>
                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">{c.summary}</p>
                  <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-xs text-slate-500">{c.duration}</p>
                      <p className="mt-0.5 font-display text-xl font-bold text-navy">£{c.price}</p>
                    </div>
                    <span className="text-sm font-semibold text-gold-dark group-hover:underline">View syllabus →</span>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <Testimonials />

      {/* PRIMARY CTA */}
      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-navy-light/50 via-navy to-navy-dark py-24 text-center text-white">
        <Reveal className="relative z-10 mx-auto max-w-3xl px-4">
          <span className="inline-block rounded-full border border-gold/40 bg-gold/10 px-4 py-1 text-xs font-bold uppercase tracking-[0.2em] text-gold">
            Global Membership
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Join a Global Community of Researchers & Professionals
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-300">
            Members enjoy a 10% discount on every conference ticket, 5% on online
            courses, mentoring and more — from just £49 a year.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/membership" className="btn-gold">Explore Membership</Link>
            <Link href="/contact" className="inline-flex items-center rounded-lg border-2 border-white/50 px-5 py-2.5 font-semibold text-white transition-all hover:border-gold hover:text-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              Talk to Us
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
