import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { MetricCard } from '@/components/ui/MetricCard';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { DonutChart } from '@/components/charts/DonutChart';
import { BarChartWidget } from '@/components/charts/BarChart';
import { useIngestionHealth } from '@/hooks/use-ingestion-health';
import { useIngestionTimeline } from '@/hooks/use-ingestion-timeline';
import { fmt } from '@/utils/fmt';
import { resolveDateRange } from '@/utils/date-range';

// Plain-language labels for the parser's review reason codes.
const REVIEW_REASON_LABELS: Record<string, string> = {
  currency_guessed: 'Currency guessed',
  currency_missing: 'No currency',
  merchant_missing: 'No merchant',
  type_unknown: 'Debit or credit unclear',
  date_ambiguous: 'Date ambiguous',
  date_from_received: 'Date taken from when the email arrived',
  balance_equals_amount: 'Amount matches balance',
  own_transfer_unconfirmed: 'Possible transfer between own accounts',
};

export function IngestionPage() {
  const [range, setRange] = useState('30d');
  // getIngestionHealth is a real-time snapshot with no server-side date
  // scoping (its own response shape is fixed at pipeline_30d/outcomes_30d) -
  // the range selector only affects the timeline chart below. See
  // fintrack-frontend#68.
  const { data: health, isLoading: hLoading, isError: hError, refetch: refetchHealth, isRefetching: hRefetching } = useIngestionHealth();
  // Memoized - resolveDateRange calls new Date() internally, so calling it
  // inline in the render body produced a different queryKey (and therefore
  // an infinite refetch loop) on every render.
  const dateRange = useMemo(() => resolveDateRange(range), [range]);
  const { data: timeline, isLoading: tLoading, isError: tError, refetch: refetchTimeline } = useIngestionTimeline(dateRange);

  function handleRefresh() {
    refetchHealth();
    refetchTimeline();
  }

  if (hLoading || tLoading) return <Spinner />;
  if (hError || !health) return <ErrorState />;

  const conn = health.connections;
  const pipe = health.pipeline_30d;
  const outcomes = health.outcomes_30d;
  const total = outcomes.parsed + outcomes.non_transaction + outcomes.failed + outcomes.unparsed + outcomes.unknown_sender;
  const successRate = total > 0 ? ((outcomes.parsed / total) * 100) : 0;

  const donutData = [
    { name: 'Parsed', value: outcomes.parsed, color: 'var(--c1)' },
    { name: 'Non-transaction', value: outcomes.non_transaction, color: 'var(--neutral)' },
    { name: "Couldn't read", value: outcomes.unparsed, color: 'var(--c3)' },
    { name: 'Unknown sender', value: outcomes.unknown_sender, color: 'var(--c4)' },
    { name: 'Failed', value: outcomes.failed, color: 'var(--c5)' },
  ];

  const timelineData = (timeline?.buckets ?? []).map((d) => ({
    date: d.date,
    parsed: d.parsed,
    failed: d.failed,
    unparsed: d.unparsed,
    unknown_sender: d.unknown_sender,
  }));

  return (
    <div>
      <PageHeader
        title="Ingestion Pipeline"
        subtitle="Gmail connections and email processing health"
        actions={
          <>
            <select className="input" value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
            <button className="btn" onClick={handleRefresh} disabled={hRefetching}>
              <RefreshCw size={14} style={hRefetching ? { animation: 'spin 0.7s linear infinite' } : undefined} /> Refresh
            </button>
          </>
        }
      />

      <SectionHeader title="Connection health" />
      <div className="grid">
        <div className="col-3">
          <MetricCard
            label="Active connections"
            value={fmt.num(conn.active)}
            sub={<span className="dim">of {fmt.num(conn.total)} total</span>}
          />
        </div>
        <div className="col-3">
          <MetricCard
            label="Need reconnect"
            value={fmt.num(conn.revoked + conn.expired)}
            sub={
              conn.revoked + conn.expired > 0
                ? <span style={{ color: 'var(--warning)' }}>user must reconnect Gmail</span>
                : <span className="dim">none</span>
            }
          />
        </div>
        <div className="col-3">
          <MetricCard
            label="Stale (>24h)"
            value={fmt.num(conn.stale)}
            sub={<span className="dim">active but not synced</span>}
          />
        </div>
        <div className="col-3">
          <MetricCard
            label="30d success rate"
            value={fmt.pct(successRate)}
          />
        </div>
      </div>

      <div className="section-gap" />

      <SectionHeader title="Sync" subtitle="Is new mail reaching the parser?" />
      <div className="grid">
        <div className="col-4">
          <MetricCard
            label="Last email read"
            value={fmt.ago(conn.last_email_at)}
            info="When the parser last processed any bank email, across all users"
            sub={conn.last_email_at ? <span className="dim">{new Date(conn.last_email_at).toLocaleString('en-GB')}</span> : undefined}
          />
        </div>
        <div className="col-4">
          <MetricCard
            label="Instant sync (push)"
            value={`${fmt.num(conn.push_watching)} / ${fmt.num(conn.active)}`}
            info="Active connections with a current Gmail push watch. The rest only sync on the periodic poll."
            sub={
              conn.active > conn.push_watching
                ? <span style={{ color: 'var(--warning)' }}>{conn.active - conn.push_watching} polling only</span>
                : <span className="dim">all active connections</span>
            }
          />
        </div>
        <div className="col-4">
          <MetricCard
            label="No banks picked"
            value={fmt.num(conn.no_tracked_senders)}
            info="Active connections whose user has no enabled bank sender, so nothing is fetched for them"
            sub={
              conn.no_tracked_senders > 0
                ? <span style={{ color: 'var(--warning)' }}>connected but reading nothing</span>
                : <span className="dim">none</span>
            }
          />
        </div>
      </div>

      <div className="section-gap" />

      {/* Stale connections table */}
      {conn.stale_list.length > 0 && (
        <div className="card no-pad">
          <div style={{ padding: '20px 20px 12px' }}>
            <SectionHeader
              title="Stale connections"
              subtitle="Active, but not synced in the last 24 hours"
            />
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Gmail address</th>
                  <th>Last synced</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {conn.stale_list.map((c) => (
                  <tr key={c.connection_id}>
                    <td className="code">{c.gmail_address}</td>
                    <td
                      className="num"
                      style={{ color: 'var(--warning)', textAlign: 'left' }}
                    >
                      {fmt.ago(c.last_synced_at)}
                    </td>
                    <td>
                      <Badge kind={c.status === 'revoked' ? 'critical' : 'degrading'}>{c.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="section-gap" />

      <SectionHeader title="Pipeline metrics" subtitle="Last 30 days" />
      <div className="grid">
        <div className="col-3">
          <MetricCard label="Emails processed" value={fmt.numK(pipe.emails_processed)} />
        </div>
        <div className="col-3">
          <MetricCard label="Success rate" value={fmt.pct(100 - pipe.failure_rate_pct)} />
        </div>
        <div className="col-3">
          <MetricCard
            label="Failed"
            value={fmt.num(pipe.emails_failed)}
            sub={
              <span style={{ color: 'var(--warning)' }}>
                {pipe.failure_rate_pct.toFixed(2)}% of total
              </span>
            }
          />
        </div>
        <div className="col-3">
          <MetricCard
            label="Non-transaction"
            value={fmt.num(pipe.non_transaction_classified)}
            info="Emails classified as not containing a parseable transaction"
          />
        </div>
      </div>

      <div className="section-gap" />

      <div className="grid">
        <div className="col-4">
          <div className="card">
            <SectionHeader title="Outcomes" subtitle="30-day breakdown" />
            <DonutChart
              data={donutData}
              centerValue={fmt.numK(total)}
              centerLabel="Emails"
              formatValue={(v) => `${fmt.num(v)} · ${((v / Math.max(1, total)) * 100).toFixed(1)}%`}
            />
          </div>
        </div>
        <div className="col-8">
          <div className="card">
            <SectionHeader
              title="Daily processing"
              subtitle="Stacked bars by outcome"
              action={
                <div className="chart-legend">
                  <div className="legend-item">
                    <span className="legend-swatch" style={{ background: 'var(--c1)' }} /> Parsed
                  </div>
                  <div className="legend-item">
                    <span className="legend-swatch" style={{ background: 'var(--c3)' }} /> Couldn't read
                  </div>
                  <div className="legend-item">
                    <span className="legend-swatch" style={{ background: 'var(--c4)' }} /> Unknown sender
                  </div>
                  <div className="legend-item">
                    <span className="legend-swatch" style={{ background: 'var(--c5)' }} /> Failed
                  </div>
                </div>
              }
            />
            {tError || !timeline ? (
              <ErrorState />
            ) : (
              <BarChartWidget
                data={timelineData}
                height={260}
                nameKey="date"
                series={[
                  { key: 'parsed', label: 'Parsed', color: 'var(--c1)', stackId: 'stack' },
                  { key: 'unparsed', label: "Couldn't read", color: 'var(--c3)', stackId: 'stack' },
                  { key: 'unknown_sender', label: 'Unknown sender', color: 'var(--c4)', stackId: 'stack' },
                  { key: 'failed', label: 'Failed', color: 'var(--c5)', stackId: 'stack' },
                ]}
              />
            )}
          </div>
        </div>
      </div>

      <div className="section-gap" />

      <div className="card">
        <SectionHeader title="Why transactions needed review" subtitle="Last 30 days. One transaction can have several reasons." />
        {health.review_reasons_30d.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-tertiary)', textAlign: 'center', padding: '20px 0' }}>
            Nothing flagged for review
          </div>
        ) : (
          <div className="col" style={{ gap: 10 }}>
            {health.review_reasons_30d.map((r) => (
              <div key={r.reason} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13 }}>
                <span style={{ flex: 1, color: 'var(--text-secondary)' }}>
                  {REVIEW_REASON_LABELS[r.reason] ?? r.reason}
                  <span className="code dim" style={{ marginLeft: 8 }}>{r.reason}</span>
                </span>
                <span className="mono" style={{ fontSize: 16 }}>{fmt.num(r.count)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
