import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ViewpointDetailView from '@/components/ViewpointDetailView';
import { LOCALES, DEFAULT_LOCALE, isValidLocale, getAlternateUrls, Locale } from '@/lib/i18n/config';
import { VIEWPOINT_PAGES, ViewpointPageSlug } from '@/lib/viewpoints';
import { getLocalizedViewpointPage } from '@/lib/i18n/viewpoints';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { openGraphLocale } from '@/lib/i18n/seo';

export const revalidate = 10800;
export const dynamicParams = false;

export function generateStaticParams() {
  const nonDefaultLocales = LOCALES.filter((l) => l !== DEFAULT_LOCALE);
  return nonDefaultLocales.flatMap((locale) =>
    VIEWPOINT_PAGES.map((vp) => ({
      locale,
      slug: vp.slug,
    }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const typed = locale as Locale;
  const page = getLocalizedViewpointPage(slug as ViewpointPageSlug, typed);
  const dict = getDictionary(typed);

  return {
    title: `${page.title} | ${dict.common.siteName}`,
    description: page.description,
    alternates: getAlternateUrls(`/viewpoints/${slug}`, typed),
    openGraph: {
      title: page.title,
      description: page.description,
      url: `https://isthematterhornvisible.com/${locale}/viewpoints/${slug}`,
      siteName: dict.common.siteName,
      locale: openGraphLocale(typed),
    },
  };
}

export default async function LocalizedViewpointDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();
  return <ViewpointDetailView slug={slug} locale={locale as Locale} revalidateSeconds={10800} />;
}
