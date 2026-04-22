-- ABIntel PostgreSQL Schema
-- Run once on fresh DB

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'analyst' CHECK (role IN ('admin', 'analyst', 'viewer')),
    name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- API Keys
CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255),
    key_hash VARCHAR(255) NOT NULL,
    type VARCHAR(20) DEFAULT 'dev' CHECK (type IN ('prod', 'dev')),
    requests_today INT DEFAULT 0,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Experiments
CREATE TABLE IF NOT EXISTS experiments (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    hypothesis TEXT,
    status VARCHAR(50) DEFAULT 'running' CHECK (status IN ('running', 'paused', 'completed')),
    category VARCHAR(100),
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    conversions_a INT DEFAULT 0,
    visitors_a INT DEFAULT 0,
    conversions_b INT DEFAULT 0,
    visitors_b INT DEFAULT 0,
    baseline_rate FLOAT DEFAULT 0.05,
    mde FLOAT DEFAULT 0.005,
    daily_visitors INT DEFAULT 1000,
    baseline_revenue FLOAT DEFAULT 100.0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Events (partitioned by date for scale)
CREATE TABLE IF NOT EXISTS events (
    id UUID DEFAULT uuid_generate_v4(),
    experiment_id VARCHAR(50) REFERENCES experiments(id) ON DELETE CASCADE,
    variant CHAR(1) CHECK (variant IN ('A', 'B')),
    converted BOOLEAN NOT NULL,
    user_id VARCHAR(255),
    session_id VARCHAR(255),
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
) PARTITION BY RANGE (created_at);

-- Create initial partitions
CREATE TABLE IF NOT EXISTS events_2025_q2 
    PARTITION OF events 
    FOR VALUES FROM ('2025-04-01') TO ('2025-07-01');

CREATE TABLE IF NOT EXISTS events_2025_q3 
    PARTITION OF events 
    FOR VALUES FROM ('2025-07-01') TO ('2025-10-01');

-- ML Predictions log
CREATE TABLE IF NOT EXISTS ml_predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    experiment_id VARCHAR(50) REFERENCES experiments(id) ON DELETE CASCADE,
    prob_a_wins FLOAT,
    prob_b_wins FLOAT,
    expected_uplift FLOAT,
    decision VARCHAR(50),
    decision_confidence FLOAT,
    roi_estimate FLOAT,
    model_version VARCHAR(50),
    computed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Model versions
CREATE TABLE IF NOT EXISTS model_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version VARCHAR(50) UNIQUE NOT NULL,
    accuracy FLOAT,
    drift_score FLOAT DEFAULT 0,
    predictions_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT FALSE,
    deployed_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_experiments_status ON experiments(status);
CREATE INDEX IF NOT EXISTS idx_experiments_owner ON experiments(owner_id);
CREATE INDEX IF NOT EXISTS idx_events_experiment ON events(experiment_id);
CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at);
CREATE INDEX IF NOT EXISTS idx_predictions_experiment ON ml_predictions(experiment_id);
CREATE INDEX IF NOT EXISTS idx_predictions_computed ON ml_predictions(computed_at);

-- Seed: default admin user (password: admin123)
INSERT INTO users (email, password_hash, role, name)
VALUES ('admin@abintel.io', 
        'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3',
        'admin', 'Admin User')
ON CONFLICT (email) DO NOTHING;

-- Seed: model version
INSERT INTO model_versions (version, accuracy, drift_score, predictions_count, is_active, notes)
VALUES ('bayesian-v3.2.1', 0.914, 0.043, 284000, TRUE, 'Production model — improved ROPE detection')
ON CONFLICT (version) DO NOTHING;
