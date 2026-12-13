"""add event photo attribution

Revision ID: 0002
Revises: 0001
"""
from alembic import op
import sqlalchemy as sa


revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("events", sa.Column("image_credit", sa.String(length=150), nullable=True))
    op.add_column("events", sa.Column("image_source", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("events", "image_source")
    op.drop_column("events", "image_credit")
