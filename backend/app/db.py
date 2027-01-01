from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(120), default="")
    # free | premium | organization; set server-side only, never from signup input
    plan: Mapped[str] = mapped_column(String(20), default="free")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Session(Base):
    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Allowance(Base):
    """Locked allowance seam (SRS 3.9). Counters and credits only;
    wallet and billing implementation are post-FYP."""

    __tablename__ = "allowance_state"

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    questions_used: Mapped[int] = mapped_column(default=0)
    diagrams_used: Mapped[int] = mapped_column(default=0)
    sandbox_runs_used: Mapped[int] = mapped_column(default=0)
    # Free allowance presented as 100 credits (SRS D.7); hard caps still govern.
    credit_balance: Mapped[int] = mapped_column(default=100)
    rolled_credit_balance: Mapped[int] = mapped_column(default=0)
    rolled_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    daily_spend_credits: Mapped[int] = mapped_column(default=0)
    daily_counter_date: Mapped[str | None] = mapped_column(String(10), nullable=True)


def make_session_factory(database_url: str) -> sessionmaker:
    # Neon URLs arrive as postgresql://; psycopg is the installed driver.
    if database_url.startswith("postgresql://"):
        database_url = "postgresql+psycopg://" + database_url.removeprefix("postgresql://")
    engine = create_engine(database_url, pool_pre_ping=True)
    # ponytail: create_all, no Alembic yet. Ceiling: schema changes on a live DB
    # need migrations; add Alembic before production data exists (Day 30 deploy).
    Base.metadata.create_all(engine)
    return sessionmaker(engine, expire_on_commit=False)
