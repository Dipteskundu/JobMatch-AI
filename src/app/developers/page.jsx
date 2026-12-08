"use client";

import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import PageWrapper from "../components/common/PageWrapper";
import Link from "next/link";
import { Github, Linkedin, Mail, CheckCircle2, ArrowRight, Code2 } from "lucide-react";

const DEVELOPERS = [
  {
    initials: "PM",
    name: "Prosun Mukherjee",
    role: "Full-Stack Developer",
    avatarBg: "from-indigo-600 to-violet-600",
    bio: "Full-stack engineer behind SkillMatch AI — from the Next.js frontend and dashboard experience to the Node.js API, Firebase auth, and Vercel deployment that keeps the platform live.",
    focus: [
      "Frontend development with Next.js & React",
      "Backend APIs with Node.js, Express & MongoDB",
      "Firebase authentication and end-to-end deployment on Vercel",
    ],
    skills: ["Next.js", "React", "Node.js", "Express", "MongoDB", "Firebase", "Vercel", "Tailwind CSS"],
    links: [
      { label: "GitHub", href: "https://github.com/Prosunsajal4", icon: Github, external: true },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/prosun-mukherjee-sajal", icon: Linkedin, external: true },
      { label: "Email", href: "mailto:prosunsajal123@gmail.com", icon: Mail, external: false },
    ],
  },
  {
    initials: "DK",
    name: "Diptes Kundu",
    role: "Full-Stack Developer",
    avatarBg: "from-violet-600 to-fuchsia-600",
    bio: "Full-stack developer of SkillMatch AI, working across the UI, theming, and core platform features — skill assessments, communication tests, and the APIs that power them.",
    focus: [
      "User interface, theming & assistant components",
      "Feature development across frontend and backend",
      "API integration, testing & bug fixes",
    ],
    skills: ["React", "Next.js", "JavaScript", "Node.js", "Express", "MongoDB", "REST APIs", "Tailwind CSS"],
    links: [
      { label: "GitHub", href: "https://github.com/Dipteskundu", icon: Github, external: true },
    ],
  },
];

export default function DevelopersPage() {
  return (
    <div className="min-h-screen bg-[#fdfdfe]">
      <Navbar />

      <main className="pt-8 sm:pt-12 pb-24">
        <PageWrapper>
          {/* Hero */}
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-14 sm:mb-20">
            <div className="max-w-4xl animate-fade-up">
              <p className="text-[10px] font-black tracking-[0.3em] text-indigo-500 uppercase mb-4 flex items-center gap-2">
                <Code2 className="w-4 h-4" /> Our Team
              </p>
              <h1 className="text-4xl sm:text-5xl md:text-7xl font-black text-slate-900 tracking-tight leading-tight mb-6 sm:mb-8">
                Meet Our <span className="text-indigo-600">Developers</span>
              </h1>
              <p className="text-lg sm:text-xl text-slate-500 leading-relaxed max-w-2xl">
                The two developers behind SkillMatch AI — building the platform that helps
                companies hire for proven skills, not just résumés.
              </p>
            </div>
          </section>

          {/* Developer Cards */}
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 reveal">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {DEVELOPERS.map((dev) => (
                <article
                  key={dev.name}
                  className="bg-white border border-slate-100 premium-shadow rounded-3xl sm:rounded-[2.5rem] p-8 sm:p-10 hover:border-indigo-200 transition-all"
                >
                  <div className="flex items-center gap-5 mb-6">
                    <div
                      className={`w-20 h-20 shrink-0 rounded-3xl bg-gradient-to-br ${dev.avatarBg} flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-indigo-600/20`}
                      aria-hidden="true"
                    >
                      {dev.initials}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                        {dev.name}
                      </h2>
                      <p className="text-indigo-600 font-bold text-sm sm:text-base mt-1">
                        {dev.role}
                      </p>
                    </div>
                  </div>

                  <p className="text-slate-500 leading-relaxed mb-6">{dev.bio}</p>

                  <ul className="space-y-2.5 mb-6">
                    {dev.focus.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-slate-600">
                        <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-2 mb-8">
                    {dev.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-full bg-slate-50 border border-slate-100 text-xs font-bold text-slate-600"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-3 pt-6 border-t border-slate-100">
                    {dev.links.map(({ label, href, icon: Icon, external }) => (
                      <a
                        key={label}
                        href={href}
                        aria-label={`${dev.name} on ${label}`}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-700 hover:text-indigo-600 hover:border-indigo-200 transition-colors"
                      >
                        <Icon className="w-4 h-4" />
                        {label}
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* CTA */}
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-16 sm:mt-24 reveal">
            <div className="bg-slate-900 rounded-3xl sm:rounded-[2.5rem] p-8 sm:p-12 text-center relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="text-3xl sm:text-4xl font-black text-white mb-4 leading-tight">
                  Want to see what we built?
                </h2>
                <p className="text-slate-400 text-lg leading-relaxed max-w-xl mx-auto mb-8">
                  Explore open roles, or learn more about the mission behind SkillMatch AI.
                </p>
                <div className="flex flex-wrap gap-4 justify-center">
                  <Link
                    href="/jobs"
                    className="inline-flex items-center gap-2 px-8 py-4 bg-white text-indigo-600 rounded-2xl font-black hover:bg-slate-50 transition-all premium-shadow text-sm sm:text-base"
                  >
                    Browse Jobs <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex items-center px-8 py-4 border-2 border-slate-700 text-white rounded-2xl font-black hover:bg-slate-800 transition-all text-sm sm:text-base"
                  >
                    About Us
                  </Link>
                </div>
              </div>
              <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-l from-indigo-600/10 to-transparent pointer-events-none" />
            </div>
          </section>
        </PageWrapper>
      </main>

      <Footer />
    </div>
  );
}
