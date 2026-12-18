"""Baseline for new installations and the original unversioned studio."""

from alembic import op

revision = "001"
down_revision = None


def upgrade():
    op.execute("""
CREATE TABLE IF NOT EXISTS jobs (
	id VARCHAR NOT NULL,
	created FLOAT,
	config JSON NOT NULL,
	"key" VARCHAR,
	status VARCHAR,
	priority INTEGER,
	attempt INTEGER,
	worker VARCHAR,
	started FLOAT,
	heartbeat FLOAT,
	elapsed FLOAT,
	frame INTEGER,
	error VARCHAR,
	report JSON,
	info JSON,
	file VARCHAR,
	size INTEGER,
	PRIMARY KEY (id),
	UNIQUE ("key")
)

""")
    op.execute("""CREATE INDEX IF NOT EXISTS ix_jobs_status ON jobs (status)""")
    op.execute("""CREATE INDEX IF NOT EXISTS ix_jobs_created ON jobs (created)""")
    op.execute("""
CREATE TABLE IF NOT EXISTS projects (
	id VARCHAR NOT NULL,
	created FLOAT,
	config JSON NOT NULL,
	updated FLOAT,
	PRIMARY KEY (id)
)

""")
    op.execute(
        """CREATE INDEX IF NOT EXISTS ix_projects_created ON projects (created)"""
    )
    op.execute("""
CREATE TABLE IF NOT EXISTS settings (
	id VARCHAR NOT NULL,
	created FLOAT,
	config JSON NOT NULL,
	PRIMARY KEY (id)
)

""")
    op.execute(
        """CREATE INDEX IF NOT EXISTS ix_settings_created ON settings (created)"""
    )
