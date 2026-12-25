"use client";

import { useState } from "react";
import {
  ShieldCheck,
  FileBadge2,
  UserCheck,
  Building2,
  Phone,
  Printer,
  Menu,
  X,
  MapPin,
  AlertCircle,
  Languages,
  CheckCircle2,
  Flag,
  Receipt,
  Pill,
} from "lucide-react";
import { DRUG_LICENSES, STORE_PROFILE, StockSnapshot } from "@/data/storeData";
import { Locale, TRANSLATIONS } from "@/data/translations";
import { StockInventorySection } from "./StockInventorySection";

export function PharmacyPortal({ stock }: { stock: StockSnapshot }) {
  const [locale, setLocale] = useState<Locale>("en");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const t = TRANSLATIONS[locale];
  const isHi = locale === "hi";
  // The medicine list appears once medicines are added in the admin.
  const hasStock = stock.items.length > 0;

  const navItems = [
    { href: "#overview", label: t.navOverview },
    { href: "#licenses", label: t.navLicenses },
    { href: "#pharmacist", label: t.navPharmacist },
    ...(hasStock ? [{ href: "#stock", label: t.navStock }] : []),
    { href: "#premises", label: t.navPremises },
    { href: "#notice", label: t.navNotice },
  ];

  const toggleLocale = () => {
    setLocale((prev) => (prev === "en" ? "hi" : "en"));
  };

  // The call buttons appear once the shop's phone number is filled in (storeData.ts).
  const hasPhone = STORE_PROFILE.phone.trim() !== "";
  const phoneLink = STORE_PROFILE.phone.replace(/\s+/g, "");
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STORE_PROFILE.mapQuery)}`;
  const reportLink = `sms:${phoneLink}?body=${encodeURIComponent("Website correction: ")}`;
  const pharmacist = STORE_PROFILE.pharmacist;

  return (
    <div className="flex min-h-screen flex-col pb-16 lg:pb-0 print:pb-0">
      {/* Top ribbon */}
      <div className="no-print bg-teal-900 text-teal-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-300" />
            <span>{t.ribbon}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-teal-800/90 px-2.5 py-0.5 text-[11px] font-semibold text-teal-100 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {t.ribbonSince}
            </span>
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:bg-white/20"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{isHi ? "English" : "हिन्दी"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Header */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#overview" className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-700 to-emerald-500 text-lg font-extrabold text-white shadow-xs">
              R
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-slate-900 sm:text-lg">
                {isHi ? STORE_PROFILE.nameHi : STORE_PROFILE.name}
              </p>
              <p className="text-xs font-medium text-teal-700">
                {isHi ? STORE_PROFILE.districtHi : STORE_PROFILE.district},{" "}
                {isHi ? STORE_PROFILE.stateHi : STORE_PROFILE.state}
              </p>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-teal-800"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-2.5 lg:flex">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{t.printBtn}</span>
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-2 lg:hidden">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={toggleLocale}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700"
              >
                <Languages className="h-4 w-4" />
                <span>{isHi ? "Switch to English" : "हिन्दी में देखें"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  window.print();
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 py-2 text-xs font-semibold text-white"
              >
                <Printer className="h-4 w-4" />
                <span>{t.printBtn}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section id="overview" className="relative overflow-hidden bg-gradient-to-br from-teal-950 via-teal-800 to-emerald-700 text-white">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl" />
          {/* Faint grid pattern */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:40px_40px]"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.25fr_1fr] lg:px-8">
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold ring-1 ring-white/25">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              <span>{t.verifiedBadge}</span>
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              {isHi ? STORE_PROFILE.nameHi : STORE_PROFILE.name}
            </h1>
            <p className="mt-3 text-base font-semibold text-emerald-200 sm:text-lg">
              {isHi ? STORE_PROFILE.taglineHi : STORE_PROFILE.tagline}
            </p>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-teal-50/90 sm:text-base lg:mx-0">{t.heroSub}</p>

            <div className="no-print mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              {hasPhone && (
                <a
                  href={`tel:${phoneLink}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-teal-950 shadow-lg transition hover:bg-amber-300"
                >
                  <Phone className="h-4 w-4" />
                  <span>{t.callStore}</span>
                </a>
              )}
              <a
                href={mapLink}
                target="_blank"
                rel="noopener noreferrer"
                className={
                  hasPhone
                    ? "inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold ring-1 ring-white/40 transition hover:bg-white/10"
                    : "inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-teal-950 shadow-lg transition hover:bg-amber-300"
                }
              >
                <MapPin className="h-4 w-4" />
                <span>{t.directions}</span>
              </a>
              {hasStock && (
                <a
                  href="#stock"
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold ring-1 ring-white/40 transition hover:bg-white/10"
                >
                  <Pill className="h-4 w-4" />
                  <span>{t.navStock}</span>
                </a>
              )}
              <a
                href="#licenses"
                className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold ring-1 ring-white/40 transition hover:bg-white/10"
              >
                <FileBadge2 className="h-4 w-4" />
                <span>{t.navLicenses}</span>
              </a>
            </div>
          </div>

          {/* Licence summary card */}
          <div className="mx-auto hidden w-full max-w-md rounded-3xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur-sm sm:p-6 lg:block">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">{t.statLicenseTitle}</p>
              <ShieldCheck className="h-5 w-5 text-amber-300" />
            </div>
            <ul className="mt-4 space-y-3">
              {DRUG_LICENSES.map((lic) => (
                <li key={lic.id} className="rounded-2xl bg-white/10 px-4 py-3">
                  <p className="text-xs text-teal-100/80">{isHi ? lic.formNameHi : lic.formName}</p>
                  <p className="mt-0.5 font-mono text-base font-bold tracking-wide">{lic.licenseNumber}</p>
                  <p className="mt-0.5 text-xs text-emerald-200">
                    {t.validUpto}: {lic.validUpto}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-amber-400/15 px-4 py-3 ring-1 ring-amber-300/30">
              <UserCheck className="h-5 w-5 shrink-0 text-amber-300" />
              <div className="min-w-0">
                <p className="text-xs text-teal-100/80">{t.registeredPharmacist}</p>
                <p className="truncate text-sm font-semibold">
                  {isHi ? pharmacist.nameHi : pharmacist.name} • {pharmacist.qualification}
                </p>
              </div>
            </div>
          </div>
          </div>
        </section>

        <div className="relative mx-auto -mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* 4-card quick summary */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <a
              href="#licenses"
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-lg transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl sm:p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white">
                <FileBadge2 className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 font-bold text-slate-900">{t.statLicenseTitle}</h3>
              <p className="mt-1 text-xs text-slate-600">{t.statLicenseSub}</p>
              <p className="mt-2 font-mono text-xs font-semibold text-teal-700">{DRUG_LICENSES[0].licenseNumber}</p>
            </a>

            <a
              href="#pharmacist"
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-lg transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl sm:p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 transition group-hover:bg-sky-700 group-hover:text-white">
                <UserCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 font-bold text-slate-900">{t.statPharmTitle}</h3>
              <p className="mt-1 text-xs text-slate-600">{isHi ? pharmacist.nameHi : pharmacist.name}</p>
              <p className="mt-2 break-all font-mono text-xs font-semibold text-sky-700">{pharmacist.registrationNo}</p>
            </a>

            <a
              href="#premises"
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-lg transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl sm:p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 transition group-hover:bg-indigo-700 group-hover:text-white">
                <Building2 className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 font-bold text-slate-900">{t.statPremisesTitle}</h3>
              <p className="mt-1 text-xs text-slate-600">{isHi ? STORE_PROFILE.addressHi : STORE_PROFILE.address}</p>
            </a>

            <a
              href="#registrations"
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-lg transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl sm:p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
                <Receipt className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 font-bold text-slate-900">{t.statGstTitle}</h3>
              <p className="mt-1 text-xs text-slate-600">
                {t.statGstSub} {STORE_PROFILE.gstSince}
              </p>
              <p className="mt-2 break-all font-mono text-xs font-semibold text-emerald-700">{STORE_PROFILE.gstin}</p>
            </a>
          </div>
        </div>

        {/* Drug licences and registrations */}
        <section id="licenses" className="scroll-mt-24 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{t.secLicensesTitle}</h2>
              <p className="mt-1.5 text-sm text-slate-600 sm:text-base">{t.secLicensesSub}</p>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {DRUG_LICENSES.map((lic) => (
                <div key={lic.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <h3 className="text-lg font-bold text-slate-900">{isHi ? lic.formNameHi : lic.formName}</h3>
                  <p className="mt-1 text-xs text-slate-600">{isHi ? lic.categoryHi : lic.category}</p>

                  <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-slate-500">{t.licenseNo}</p>
                      <p className="mt-1 font-mono text-sm font-bold text-teal-800">{lic.licenseNumber}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">{t.validUpto}</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{lic.validUpto}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">{t.issueDate}</p>
                      <p className="mt-1 text-sm font-medium text-slate-800">{lic.issueDate}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">{t.oldLicenseNo}</p>
                      <p className="mt-1 font-mono text-sm font-medium text-slate-800">{lic.oldNumber}</p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-medium text-slate-500">{t.certificate}</p>
                      <p className="mt-1 font-mono text-sm font-medium text-slate-800">
                        {lic.certificate.number} • {lic.certificate.date}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* GST registration */}
            <div id="registrations" className="mt-5 scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.registrations}</p>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 px-4 py-3">
                  <p className="text-xs text-slate-500">GSTIN</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">{STORE_PROFILE.gstin}</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-4 py-3">
                  <p className="text-xs text-slate-500">{t.gstSince}</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">{STORE_PROFILE.gstSince}</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-4 py-3">
                  <p className="text-xs text-slate-500">{t.constitution}</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">{t.proprietorship}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pharmacy team */}
        <section
          id="pharmacist"
          className="scroll-mt-24 border-y border-slate-200/80 bg-gradient-to-b from-emerald-50/60 to-white py-12 sm:py-16"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">{t.teamEyebrow}</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{t.teamTitle}</h2>
            <p className="mt-2 text-slate-600">{t.teamSub}</p>

            <div className="mt-7 grid gap-4 md:grid-cols-2">
              {[
                {
                  role: t.registeredPharmacist,
                  person: pharmacist,
                  notes: [
                    `${t.qualification}: ${pharmacist.qualification}`,
                    `${t.regNo}: ${pharmacist.registrationNo}`,
                    `${t.validUpto}: ${pharmacist.validUpto}`,
                  ],
                },
                { role: t.proprietorLabel, person: STORE_PROFILE.proprietor, notes: [] },
              ].map(({ role, person, notes }) => (
                <article key={role} className="flex items-center gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-md">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-500 text-2xl font-extrabold text-white">
                    {person.name
                      .split(" ")
                      .map((word) => word[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">{role}</p>
                    <h3 className="mt-1 text-xl font-bold text-slate-900">{isHi ? person.nameHi : person.name}</h3>
                    {notes.map((note) => (
                      <p key={note} className="mt-1 break-words text-sm text-slate-500">
                        {note}
                      </p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">{t.pharmacistNote}</p>
          </div>
        </section>

        {hasStock && <StockInventorySection locale={locale} stock={stock} />}

        {/* Store details and help */}
        <section id="premises" className="scroll-mt-24 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-br from-teal-900 to-emerald-800 p-6 text-white shadow-xl sm:p-10">
              <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">{t.helpEyebrow}</p>
                  <h2 className="mt-2 text-2xl font-extrabold sm:text-4xl">{t.helpTitle}</h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-teal-50/90 sm:text-base">
                    {hasPhone ? t.helpSubPhone : t.helpSub}
                  </p>
                  {hasPhone && (
                    <div className="no-print mt-6 flex flex-wrap gap-3">
                      <a
                        href={`tel:${phoneLink}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-teal-900 hover:bg-emerald-50"
                      >
                        <Phone className="h-4 w-4" /> {t.callStore}
                      </a>
                      <a
                        href={reportLink}
                        className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold ring-1 ring-white/40 hover:bg-white/10"
                      >
                        <Flag className="h-4 w-4" /> {t.reportError}
                      </a>
                    </div>
                  )}
                </div>

                <div className="space-y-3 rounded-2xl bg-white/10 p-5 ring-1 ring-white/20">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                    <div>
                      <p className="text-xs text-teal-100/80">{t.addressLabel}</p>
                      <p className="mt-0.5 font-semibold">{isHi ? STORE_PROFILE.addressHi : STORE_PROFILE.address}</p>
                    </div>
                  </div>
                  {hasPhone && (
                    <div className="flex items-start gap-3">
                      <Phone className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                      <div>
                        <p className="text-xs text-teal-100/80">{t.phoneLabel}</p>
                        <p className="mt-0.5 font-semibold">{STORE_PROFILE.phone}</p>
                      </div>
                    </div>
                  )}
                  <a
                    href={mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-teal-950 hover:bg-amber-300"
                  >
                    <MapPin className="h-4 w-4" /> {t.directions}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Patient safety */}
        <section id="notice" className="scroll-mt-24 border-t border-slate-200/80 bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">{t.secNoticeTitle}</h2>
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <p>{t.prescriptionRule}</p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-900 py-8 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center text-xs sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <p className="font-semibold text-white">{isHi ? STORE_PROFILE.nameHi : STORE_PROFILE.name}</p>
            <p className="mt-1 text-slate-400">{t.footerNote}</p>
          </div>
          <div className="text-slate-400">
            <p>
              {hasPhone && `${STORE_PROFILE.phone} • `}GSTIN {STORE_PROFILE.gstin}
            </p>
          </div>
        </div>
      </footer>

      {/* Quick actions bar on phones */}
      <div
        className={`no-print fixed inset-x-0 bottom-0 z-40 grid border-t border-slate-200 bg-white text-xs font-semibold text-slate-700 lg:hidden ${
          hasPhone ? "grid-cols-3" : "grid-cols-2"
        }`}
      >
        {hasPhone && (
          <a href={`tel:${phoneLink}`} className="flex flex-col items-center gap-1 bg-teal-700 py-2.5 text-white">
            <Phone className="h-4 w-4" /> {t.callStore}
          </a>
        )}
        <a href="#licenses" className="flex flex-col items-center gap-1 py-2.5">
          <FileBadge2 className="h-4 w-4" /> {t.navLicenses}
        </a>
        <a
          href={mapLink}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex flex-col items-center gap-1 py-2.5 ${hasPhone ? "" : "bg-teal-700 text-white"}`}
        >
          <MapPin className="h-4 w-4" /> {t.directions}
        </a>
      </div>
    </div>
  );
}
