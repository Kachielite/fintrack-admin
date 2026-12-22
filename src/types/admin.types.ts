// Auth
export interface AdminLoginResponse {
  access_token: string;
  expires_in: string;
}

// Overview
export interface AdminOverviewResponse {
  snapshot_at: string;
  transactions: {
    total_count: number;
    total_count_30d: number;
    failed_ingestion_count: number;
    unverified_count: number;
  };
  parser_30d: {
    auto_saved: number;
    needs_review: number;
    auto_save_rate_pct: number | null;
    emails_unparsed: number;
    emails_unknown_sender: number;
  };
  users: {
    total: number;
    active_30d: number;
    plan_free: number;
    plan_pro: number;
    plan_premium: number;
    onboarding_complete: number;
    email_connected: number;
  };
  ingestion: {
    connections_active: number;
    connections_stale: number;
    connections_need_reconnect: number;
    last_email_at: string | null;
    emails_processed_30d: number;
    emails_failed_30d: number;
    avg_parse_time_ms: number | null;
  };
  ai_cost: {
    estimated_cost_today_usd: number;
    estimated_cost_30d_usd: number;
    total_tokens_30d: number;
    cost_per_transaction_30d: number;
  };
}

// Ingestion Health
export interface IngestionHealthResponse {
  connections: {
    total: number;
    active: number;
    stale: number;
    revoked: number;
    expired: number;
    push_watching: number;
    no_tracked_senders: number;
    last_email_at: string | null;
    stale_list: Array<{
      connection_id: number;
      gmail_address: string;
      last_synced_at: string | null;
      status: string;
    }>;
  };
  pipeline_30d: {
    emails_processed: number;
    emails_failed: number;
    failure_rate_pct: number;
    non_transaction_classified: number;
    avg_parse_time_ms: number | null;
  };
  outcomes_30d: {
    parsed: number;
    non_transaction: number;
    failed: number;
    unparsed: number;
    unknown_sender: number;
  };
  review_reasons_30d: { reason: string; count: number }[];
}

// Ingestion Timeline
export interface IngestionTimelineResponse {
  from: string;
  to: string;
  buckets: Array<{
    date: string;
    parsed: number;
    failed: number;
    unparsed: number;
    unknown_sender: number;
    auto_saved: number;
    needs_review: number;
  }>;
}

// Transaction Volume
export interface TransactionVolumeResponse {
  from: string;
  to: string;
  totals: {
    count: number;
    debit_count: number;
    credit_count: number;
    total_debit_ref: number;
    total_credit_ref: number;
  };
  by_bank: Array<{
    bank_name: string;
    count: number;
    total_ref: number;
    pct_of_total: number;
  }>;
  by_currency: Array<{
    currency: string;
    count: number;
    total_native: number;
    total_ref: number;
  }>;
  by_category: Array<{
    category: string;
    count: number;
    total_ref: number;
    pct_of_total: number;
  }>;
}

// User Stats
export interface UserStatsResponse {
  total_users: number;
  new_users_30d: number;
  active_30d: number;
  onboarding_funnel: {
    signed_up: number;
    email_connected: number;
    onboarding_complete: number;
    first_transaction_parsed: number;
  };
  by_plan: {
    free: number;
    pro: number;
    premium: number;
  };
  retention: {
    users_with_tx_last_7d: number;
    users_with_tx_last_30d: number;
  };
}

// AI Usage
export interface AiUsageResponse {
  from: string;
  to: string;
  totals: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    estimated_cost_usd: number;
    call_count: number;
  };
  by_operation: Array<{
    operation: string;
    call_count: number;
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    estimated_cost_usd: number;
    pct_of_total_cost: number;
  }>;
  trend: Array<{
    date: string;
    total_tokens: number;
    estimated_cost_usd: number;
    call_count: number;
  }>;
  cost_per_transaction_30d: number;
  cost_per_transaction_trend: Array<{
    date: string;
    cost_per_tx: number;
  }>;
}
