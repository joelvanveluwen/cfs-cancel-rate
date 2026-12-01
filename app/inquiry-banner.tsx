export default function InquiryBanner() {
  // Keep the notice visible throughout the published due date in Sydney.
  if (Date.now() >= Date.parse("2026-12-23T00:00:00+11:00")) return null;

  return (
    <aside
      aria-labelledby="airfares-inquiry-title"
      className="mb-8! flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-l-4 border-alert bg-alert-soft px-4 py-4 sm:px-6"
    >
      <div>
        <p id="airfares-inquiry-title" className="text-lg font-bold leading-tight text-alert">
          Determinants of regional airfares
        </p>
        <p className="mt-1 text-sm leading-relaxed">
          Submissions on the Productivity Commission’s{" "}
          <a className="underline" href="https://www.pc.gov.au/inquiries-and-research/regional-airfares/interim/">
            interim report
          </a>{" "}
          are due <strong><time dateTime="2026-12-22">Tuesday 22 December 2026</time></strong>.
        </p>
      </div>
      <a
        className="inline-flex min-h-11 items-center bg-alert px-4 py-2 text-sm font-semibold text-paper hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        href="https://www.pc.gov.au/inquiries-and-research/regional-airfares/make-submission/"
      >
        Make a submission
      </a>
    </aside>
  );
}
