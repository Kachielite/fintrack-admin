import { RefreshCw, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { MetricCard } from '@/components/ui/MetricCard';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { useOverview } from '@/hooks/use-overview';
import { fmt } from '@/utils/fmt';
import { useState } from 'react';

export function OverviewPage() {
  // The range selector is not wired to useOverview: GET /admin/overview
  // ignores query params entirely server-side (every metric it returns is a
  // fixed window - e.g. count_30d, active_30d - not a caller-supplied
  // range), so passing a dateRange here would be silently dropped rather
  // than actually filtering anything. Wiring it meaningfully needs backend
  // work beyond this ticket's scope - see fintrack-frontend#68.
  const [range, setRange] = useState('30d');
  const { data, isLoading, isError, refetch, isRefetching } = useOverview();

  if (isLoading) return <Spinner />;
  if (isError || !data) return <ErrorState />;

  const ov = data;

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle={`Platform health at a glance · ${new Date().toLocaleDateString('en-GB', {
          weekday: 'long', day: 'numeric', month: 'short',
        })}`}
        actions={
          <>
            <select className="input" value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
            <button className="btn" onClick={() => refetch()} disabled={isRefetching}>
              <RefreshCw size={14} style={isRefetching ? { animation: 'spin 0.7s linear infinite' } : undefined} /> Refresh
            </button>
          </>
        }
      />

      {/* Top metric row */}
      <div className="grid">
        <div className="col-3">
          <MetricCard
            label="Total transactions"
            value={fmt.numK(ov.transactions.total_count)}
            sub={
              <>
                30d: <span className="mono">{fmt.numK(ov.transactions.total_count_30d)}</span>
              </>
            }
          />
        </div>
        <div className="col-3">
          <MetricCard
            label="Auto-save rate (30d)"
            value={ov.parser_30d.auto_save_rate_pct == null ? 'n/a' : fmt.pct(ov.parser_30d.auto_save_rate_pct)}
            sub={<>email transactions saved without a check</>}
          />
        </div>
        <div className="col-3">
          <MetricCard
            label="Active users (30d)"
            value={fmt.numK(ov.users.active_30d)}
          />
        </div>
        <div className="col-3">
          <MetricCard
            label="AI cost this month"
            value={fmt.usd(ov.ai_cost.estimated_cost_30d_usd)}
            sub={
              <>
                cost / tx:{' '}
                <span className="mono" style={{ color: 'var(--text-primary)' }}>
                  {fmt.cpt(ov.ai_cost.cost_per_transaction_30d)}
                </span>
              </>
            }
          />
        </div>
      </div>

      <div className="section-gap" />

      {/* Parser snapshot */}
      <SectionHeader title="Email parser" subtitle="Last 30 days" />
      <div className="grid">
        <div className="col-3">
          <MetricCard
            label="Auto-saved"
            value={fmt.numK(ov.parser_30d.auto_saved)}
            sub={<>transactions the parser was sure about</>}
          />
        </div>
        <div className="col-3">
          <MetricCard
            label="Needs review"
            value={fmt.numK(ov.parser_30d.needs_review)}
            sub={<>saved, flagged for the user to check</>}
          />
        </div>
        <div className="col-3">
          <div className="card metric-card">
            <div className="metric-label">Couldn't read</div>
            <div className="metric-value">
              <span style={{ color: ov.parser_30d.emails_unparsed > 0 ? 'var(--warning)' : 'var(--text-primary)' }}>
                {fmt.numK(ov.parser_30d.emails_unparsed)}
              </span>
            </div>
            <div className="metric-sub">
              {ov.parser_30d.emails_unparsed > 0 ? (
                <Badge kind="candidate">bank emails with no amount found</Badge>
              ) : (
                <span className="dim">every bank email was read</span>
              )}
            </div>
          </div>
        </div>
        <div className="col-3">
          <MetricCard
            label="Unknown senders"
            value={fmt.numK(ov.parser_30d.emails_unknown_sender)}
            sub={<>skipped: sender isn't one of the user's banks</>}
          />
        </div>
      </div>

      <div className="section-gap" />

      {/* Bottom three panels */}
      <div className="grid">
        <div className="col-4">
          <div className="card">
            <SectionHeader title="Ingestion health" />
            <div className="col" style={{ gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="pulse-dot" />
                </span>
                <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>Active connections</span>
                <span className="mono" style={{ fontSize: 18 }}>{fmt.num(ov.ingestion.connections_active)}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}>
                  <AlertTriangle size={14} />
                </span>
                <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>Stale connections</span>
                <span className="mono" style={{ fontSize: 18, color: 'var(--warning)' }}>
                  {ov.ingestion.connections_stale}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--warning)' }}>
                  <AlertTriangle size={14} />
                </span>
                <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>Need reconnect</span>
                <span className="mono" style={{ fontSize: 18, color: ov.ingestion.connections_need_reconnect > 0 ? 'var(--warning)' : undefined }}>
                  {ov.ingestion.connections_need_reconnect}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
                  <Clock size={14} />
                </span>
                <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>Last email read</span>
                <span className="mono" style={{ fontSize: 18 }}>{fmt.ago(ov.ingestion.last_email_at)}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--healthy)' }}>
                  <CheckCircle size={14} />
                </span>
                <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>30d email processed</span>
                <span className="mono" style={{ fontSize: 18, color: 'var(--healthy)' }}>
                  {fmt.numK(ov.ingestion.emails_processed_30d)}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="card">
            <SectionHeader title="Needs attention" />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 8 }}>
              <span className="dim">Transactions waiting for a user check (30d)</span>
              <Badge kind={ov.parser_30d.needs_review > 0 ? 'candidate' : 'healthy'}>
                {ov.parser_30d.needs_review} to review
              </Badge>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              <span className="mono" style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>
                {fmt.numK(ov.transactions.unverified_count)}
              </span>{' '}
              unverified transactions overall
              {ov.parser_30d.emails_unparsed > 0 && (
                <div style={{ marginTop: 8, color: 'var(--warning)' }}>
                  <span className="mono" style={{ fontWeight: 700 }}>{ov.parser_30d.emails_unparsed}</span> bank emails
                  the parser couldn't read
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="card">
            <SectionHeader title="User funnel" subtitle="All-time signup → activation" />
            <div className="col" style={{ gap: 8 }}>
              {[
                { step: 'Signed up', count: ov.users.total },
                { step: 'Email connected', count: ov.users.email_connected },
                { step: 'Onboarding complete', count: ov.users.onboarding_complete },
              ].map((step, i) => {
                const top = ov.users.total;
                return (
                  <div key={i}>
                    <div style={{ display: 'flex', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ flex: 1 }}>{step.step}</span>
                      <span className="mono dim">{fmt.num(step.count)}</span>
                    </div>
                    <div className="progress">
                      <div
                        className="progress-fill healthy"
                        style={{ width: `${(step.count / top) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
