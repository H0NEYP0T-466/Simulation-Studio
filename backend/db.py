import time
import os
import uuid
from sqlalchemy import (
    create_engine,
    Table,
    Column,
    String,
    Integer,
    Float,
    JSON,
    MetaData,
    event,
    select,
    update,
)
from .schema import ROOT

DATA = ROOT / "storage" / os.getenv("STUDIO_PROFILE", "local")
assert DATA.resolve().is_relative_to(ROOT / "storage")
DATA.mkdir(parents=True, exist_ok=True)
engine = create_engine(
    "sqlite:///" + str(DATA / "studio.db"), connect_args={"timeout": 20}
)


@event.listens_for(engine, "connect")
def setup(conn, record):
    conn.execute("PRAGMA journal_mode=WAL")


meta = MetaData()


def ident():
    return uuid.uuid4().hex


def table(name, *fields):
    return Table(
        name,
        meta,
        Column("id", String, primary_key=True, default=ident),
        Column("created", Float, default=time.time, index=True),
        Column("config", JSON, nullable=False),
        *fields,
    )


projects = table(
    "projects", Column("updated", Float, default=time.time, onupdate=time.time)
)
settings = table("settings")
jobs = table(
    "jobs",
    Column("key", String, unique=True),
    Column("status", String, index=True, default="queued"),
    Column("priority", Integer, default=0),
    Column("attempt", Integer, default=0),
    Column("worker", String),
    Column("started", Float),
    Column("heartbeat", Float),
    Column("elapsed", Float, default=0),
    Column("frame", Integer, default=0),
    Column("error", String),
    Column("report", JSON),
    Column("info", JSON),
    Column("file", String),
    Column("size", Integer),
)


def initialize():
    meta.create_all(engine)
    with engine.begin() as db:
        db.execute(
            settings.insert()
            .prefix_with("OR IGNORE")
            .values(
                id="defaults",
                config={
                    "workers": 1,
                    "fps": 30,
                    "duration": 10,
                    "width": 1080,
                    "height": 1920,
                    "audio": True,
                },
            )
        )


def read(t, i):
    with engine.connect() as db:
        return db.execute(select(t).where(t.c.id == i)).mappings().first()


def claim(worker):
    now = time.time()
    with engine.begin() as db:
        stale = (jobs.c.status == "running") & (jobs.c.heartbeat < now - 90)
        db.execute(
            update(jobs)
            .where(stale, jobs.c.attempt >= 3)
            .values(status="failed", error="Worker heartbeat expired")
        )
        db.execute(update(jobs).where(stale).values(status="queued"))
        head = (
            select(jobs.c.id)
            .where(jobs.c.status == "queued")
            .order_by(jobs.c.priority.desc(), jobs.c.created)
            .limit(1)
            .scalar_subquery()
        )
        return (
            db.execute(
                update(jobs)
                .where(jobs.c.id == head, jobs.c.status == "queued")
                .values(
                    status="running",
                    worker=worker,
                    started=now,
                    heartbeat=now,
                    attempt=jobs.c.attempt + 1,
                    error=None,
                    frame=0,
                    elapsed=0,
                )
                .returning(jobs)
            )
            .mappings()
            .first()
        )


def progress(job, **values):
    now = time.time()
    with engine.begin() as db:
        return db.execute(
            update(jobs)
            .where(
                jobs.c.id == job["id"],
                jobs.c.worker == job["worker"],
                jobs.c.attempt == job["attempt"],
                jobs.c.status == "running",
            )
            .values(heartbeat=now, elapsed=now - job["started"], **values)
        ).rowcount
