"use client";

import { useState } from "react";
import fares from "../data/fares.json";
import { monthName } from "./month-name";
import styles from "./fares.module.css";

// One-way great-circle distances from BITRE's domestic city-pairs series.
const routes = [
  { code: "CFS", name: "Coffs Harbour", km: 443 },
  { code: "PQQ", name: "Port Macquarie", km: 321 },
  { code: "BNK", name: "Ballina", km: 612 },
  { code: "BNE", name: "Brisbane", km: 753 },
  { code: "MEL", name: "Melbourne", km: 706 },
] as const;

const aud = new Intl.NumberFormat("en-AU", {
  style: "currency",
  currency: "AUD",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

function fareGap(coffs: number, other: number) {
  const gap = Math.round(coffs) - Math.round(other);
  if (gap === 0) return "the same as";
  return `${aud.format(Math.abs(gap))} ${gap > 0 ? "more than" : "less than"}`;
}

export default function FareComparison() {
  const [period, setPeriod] = useState<"latest" | "average">("latest");
  const latestMonth = monthName(fares.months[fares.months.length - 1]);
  const rows = routes.map((route) => {
    const prices = fares.routes[route.code];
    const fare = period === "latest"
      ? prices[prices.length - 1]
      : prices.reduce((sum, price) => sum + price, 0) / prices.length;
    return { ...route, fare, centsPerKm: (100 * fare) / (2 * route.km) };
  });
  const [coffs, port, ballina, brisbane, melbourne] = rows;
  const ranked = [...rows].sort((a, b) => b.centsPerKm - a.centsPerKm);
  const surveyPeriod = period === "latest"
    ? latestMonth
    : `${monthName(fares.months[0])} to ${latestMonth}`;

  return (
    <>
      <p className={styles.intro}>
        Compare the lowest advertised discount return fares in BITRE’s monthly survey. All prices are in Australian dollars.
      </p>
      <fieldset className={styles.period}>
        <legend className="sr-only">Airfare survey period</legend>
        {(["latest", "average"] as const).map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="fare-period"
              value={option}
              checked={period === option}
              onChange={() => setPeriod(option)}
            />
            <span>{option === "latest" ? latestMonth : "12-month average"}</span>
          </label>
        ))}
      </fieldset>
      <p aria-live="polite" className={styles.finding}>
        {period === "latest" ? "The Coffs Harbour fare was " : "Over 12 months, the Coffs Harbour fare averaged "}
        <strong>{fareGap(coffs.fare, ballina.fare)} Ballina’s</strong> and{" "}
        <strong>{fareGap(coffs.fare, port.fare)} Port Macquarie’s</strong>.
        Per kilometre, Coffs cost <strong>{(coffs.centsPerKm / brisbane.centsPerKm).toFixed(1)} times</strong> the
        Brisbane rate and <strong>{(coffs.centsPerKm / melbourne.centsPerKm).toFixed(1)} times</strong> the Melbourne rate.
      </p>
      <table className={styles.table}>
        <caption>{surveyPeriod} · {period === "latest" ? "Monthly survey" : "Average of the 12 monthly lows"}</caption>
        <thead>
          <tr><th scope="col">Sydney route</th><th scope="col">Return fare</th><th scope="col">Price per km</th></tr>
        </thead>
        <tbody>
          {ranked.map((route) => (
            <tr key={route.code} className={route.code === "CFS" ? styles.coffs : undefined}>
              <th scope="row">
                {route.name}
                <small>{route.code}–SYD · {route.km} km each way</small>
              </th>
              <td>{aud.format(route.fare)}</td>
              <td>
                <div className={styles.rate}>
                  <span className={styles.track} aria-hidden="true">
                    <span style={{ width: `${(100 * route.centsPerKm) / ranked[0].centsPerKm}%` }} />
                  </span>
                  <strong>{route.centsPerKm.toFixed(1)}¢</strong>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <details className={styles.method}>
        <summary>How fares and distances are measured</summary>
        <p>
          BITRE checks airline websites three weeks before the last Thursday of each month for a trip returning
          two weeks later. The fares include taxes and exclude baggage surcharges. They show what was available
          for those dates. Individual passengers may pay more or less.
        </p>
        <p>
          The 12-month average gives each monthly fare equal weight. We divide the return fare by twice
          the one-way straight-line distance between airports to get the price per kilometre.
        </p>
        <p className={styles.sources}>
          <a href={fares.sourceUrl}>BITRE domestic airfares</a>
          <a href={fares.csvUrl}>Fare data (CSV)</a>
          <a href="https://www.bitre.gov.au/airfares-collection-methodology">Survey method</a>
          <a href="https://data.gov.au/data/dataset/c5029f2a-39b3-4aef-8ae1-73e7962f6170/resource/677d307f-6a1f-4de4-9b85-5e1aa7074423">Route distances</a>
        </p>
      </details>
    </>
  );
}
