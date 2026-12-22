'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Header from '@/components/Header';
import ContingencyCard from '@/components/ContingencyCard';
import ScenicTrainsCard from '@/components/ScenicTrainsCard';
import { getViewpointScoreMap } from '@/lib/viewpoints';
import { useTranslation } from '@/lib/i18n/context';
import type { VisibilityApiResponse } from '@/lib/types';

let cachedPromise: Promise<VisibilityApiResponse | null> | null = null;
let cachedData: VisibilityApiResponse | null = null;

function fetchClientVisibility(): Promise<VisibilityApiResponse | null> {
  if (cachedData) return Promise.resolve(cachedData);
  if (!cachedPromise) {
    cachedPromise = fetch('/api/visibility')
      .then((res) => (res.ok ? (res.json() as Promise<VisibilityApiResponse>) : null))
      .then((data) => {
        cachedData = data;
        return data;
      })
      .catch(() => {
        cachedPromise = null;
        return null;
      });
  }
  return cachedPromise;
}

export function useLiveVisibility(initialData?: VisibilityApiResponse | null) {
  const [data, setData] = useState<VisibilityApiResponse | null>(
    initialData ?? cachedData
  );

  useEffect(() => {
    if (initialData) return;
    let active = true;
    fetchClientVisibility().then((result) => {
      if (active && result) setData(result);
    });
    return () => {
      active = false;
    };
  }, [initialData]);

  return data;
}

export function ClientLiveHeader() {
  const telemetry = useLiveVisibility();
  const gornergrat = telemetry?.viewpoints.gornergrat;
  const glacier = telemetry?.viewpoints['glacier-paradise'];

  return (
    <Header
      initialSwissTime={telemetry?.swissTimeFormatted}
      telemetrySummary={
        telemetry && gornergrat && glacier
          ? {
              gornergratScore: gornergrat.currentScore,
              gornergratBadge: gornergrat.currentBadgeColor,
              gornergratStatus: gornergrat.currentStatus,
              glacierScore: glacier.currentScore,
              glacierBadge: glacier.currentBadgeColor,
              glacierStatus: glacier.currentStatus,
              viewpointScores: getViewpointScoreMap(telemetry),
            }
          : undefined
      }
    />
  );
}

export function ClientGuideScoreStrip() {
  const { dict } = useTranslation();
  const telemetry = useLiveVisibility();

  const text = telemetry
    ? `${dict.common.today}: ${dict.navigation.gornergratTitle} ${telemetry.viewpoints.gornergrat.currentScore}/10 · ${dict.navigation.glacierTitle} ${telemetry.viewpoints['glacier-paradise'].currentScore}/10`
    : `${dict.common.today}: ${dict.common.updating}`;

  return (
    <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span className="font-bold text-slate-800 dark:text-slate-200">{text}</span>
    </div>
  );
}

export function ClientGuideContingency() {
  const telemetry = useLiveVisibility();
  const gornergrat = telemetry?.viewpoints.gornergrat;

  return (
    <ContingencyCard
      currentScore={gornergrat?.currentScore ?? 3}
      morningScore={gornergrat?.today.morning.score ?? 3}
      afternoonScore={gornergrat?.today.afternoon.score ?? 3}
      viewpointLabel={gornergrat?.viewpoint.shortLabel ?? 'Gornergrat (3,089m)'}
      alwaysVisible
    />
  );
}

export function ClientGuideTrainsCard() {
  const telemetry = useLiveVisibility();
  return (
    <div className="my-2">
      <ScenicTrainsCard initialData={telemetry ?? undefined} />
    </div>
  );
}

export function ClientPlanningGuideBar() {
  const telemetry = useLiveVisibility();
  const scoreLabel = telemetry
    ? `East ${telemetry.viewpoints.gornergrat.currentScore}/10 · South ${telemetry.viewpoints['glacier-paradise'].currentScore}/10`
    : 'Score updating';

  return (
    <div className="flex min-h-16 flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 sm:text-sm">
          Today
        </span>
        <span className="rounded-lg border border-sky-200 bg-sky-100 px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums text-sky-900 dark:border-sky-800 dark:bg-sky-950/80 dark:text-sky-200 sm:text-sm">
          {scoreLabel}
        </span>
        {telemetry ? (
          <span className="hidden font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 sm:inline">
            {telemetry.swissTimeFormatted}
          </span>
        ) : null}
      </div>
      <Link
        href="/#webcams"
        className="inline-flex h-10 w-full shrink-0 items-center justify-center rounded-xl bg-slate-900 px-4 text-xs font-bold text-white transition-colors hover:bg-sky-700 dark:bg-sky-600 dark:hover:bg-sky-500 sm:text-sm md:w-auto"
      >
        Check Live Webcams & Hourly Forecast
      </Link>
    </div>
  );
}

export function LiveConditionCallout({
  mode,
}: {
  mode: 'viewpoints' | 'reflection' | 'day-trip';
}) {
  const data = useLiveVisibility();
  const east = data?.viewpoints.gornergrat;
  const south = data?.viewpoints['glacier-paradise'];
  const snap =
    east && south
      ? {
          east: east.currentScore,
          south: south.currentScore,
          eastMorning: east.today.morning.score,
          windKmh: east.metrics.windSpeedKmh,
          windCardinal: east.metrics.windCardinal,
          fohn: east.metrics.isFohnRisk,
          banner: east.banner.status,
        }
      : null;

  const metrics = snap
    ? `East ${snap.east}/10 · South ${snap.south}/10 · Wind ${Math.round(snap.windKmh)} km/h ${snap.windCardinal}`
    : 'Live score updating';

  let heading = 'Live conditions';
  let detail = 'Open the tracker before you buy a ticket.';
  let href = '/#viewpoint-toggle';
  let cta = "Check today's East vs. South visibility score before buying tickets";

  if (mode === 'viewpoints') {
    heading = 'Live east vs. south';
    detail = !snap
      ? 'Scores are refreshing. Compare both viewpoints on the tracker before you buy.'
      : snap.banner === 'seen'
        ? 'The Zermatt camera shows a banner cloud on the summit. Klein Matterhorn usually socks in first, while Gornergrat can stay clear.'
        : snap.banner === 'likely'
          ? 'Summit wind and humidity favor a banner cloud. The camera has not confirmed it. Klein Matterhorn usually socks in first.'
          : snap.fohn
            ? 'Southerly wind is up, without enough moisture for a banner. Still compare both scores before you buy.'
            : 'No banner cloud is indicated on the summit right now. Still compare both scores before you buy.';
  } else if (mode === 'reflection') {
    heading = 'Reflection window';
    href = '/';
    cta = 'Check the live score before you ride to Rotenboden';
    if (!snap) {
      detail =
        'Wind and the summit score are refreshing. Confirm both on the tracker before you board.';
    } else {
      const windOk = snap.windKmh < 10;
      const summitOk = snap.east >= 8;
      detail = `${windOk ? 'Wind is under 10 km/h.' : 'Wind is at or above 10 km/h, so the surface is likely to ripple.'} ${
        summitOk
          ? 'The east-face score is 8/10 or higher, so the summit is exposed.'
          : 'The east-face score is under 8/10, so the pyramid is not fully exposed.'
      }`;
    }
  } else {
    heading = 'Day-trip decision';
    cta = 'Open the live tracker before you board';
    if (!snap) {
      detail =
        'The morning score is refreshing. If Gornergrat is under 5/10 when you check, postpone the trip.';
    } else if (snap.eastMorning < 5) {
      detail = `Gornergrat morning score is ${snap.eastMorning}/10. Postpone. You would spend about seven hours on trains without seeing the mountain.`;
    } else {
      detail = `Gornergrat morning score is ${snap.eastMorning}/10. That meets the 5/10 rule. Ride Gornergrat before lunch, and keep a valley backup.`;
    }
  }

  return (
    <aside className="rounded-xl border border-sky-200 bg-sky-50/90 p-4 dark:border-sky-800 dark:bg-sky-950/40" aria-label={heading}>
      <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
        {heading}
      </p>
      <p className="mt-2 min-h-12 text-xs leading-relaxed text-sky-950 dark:text-sky-100 sm:text-sm">
        {detail}
      </p>
      <p className="mt-3 min-h-5 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 sm:text-sm">
        {metrics}
      </p>
      <Link
        href={href}
        className="mt-4 inline-flex min-h-10 items-center text-xs font-bold !text-sky-700 !no-underline hover:!text-sky-900 dark:!text-sky-300 dark:hover:!text-sky-100 sm:text-sm"
      >
        {cta}
        <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}
