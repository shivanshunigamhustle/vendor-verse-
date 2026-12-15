CREATE TABLE agent_onboarding_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES sales_leads(id) ON DELETE RESTRICT,
  assigned_agent_user_id uuid NOT NULL REFERENCES sales_agent_profiles(user_id) ON DELETE RESTRICT,
  created_by_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 500),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX agent_onboarding_tasks_agent_idx ON agent_onboarding_tasks(assigned_agent_user_id, created_at DESC);
