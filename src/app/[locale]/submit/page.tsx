import { redirect } from 'next/navigation';

export default async function SubmitRedirectPage({
  params,
}: {
  params: Promise<{ locale?: string }>;
}) {
  const resolved = await params;
  const locale = resolved?.locale;
  if (locale && locale !== 'en') {
    redirect(`/${locale}/add-startup`);
  }
  redirect('/add-startup');
}
