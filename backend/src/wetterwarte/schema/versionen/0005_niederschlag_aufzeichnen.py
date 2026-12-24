"""Regen wird aufgezeichnet: Orte mit gespeicherter Auswahl bekommen die neue Messgröße dazu.

Ausgenommen sind Orte, die keine Temperatur aufzeichnen; dort ist die Auswahl bewusst schmal."""

from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "UPDATE aufzeichnungort SET variablen = variablen || ',niederschlag' "
        "WHERE variablen LIKE '%temperatur%' AND variablen NOT LIKE '%niederschlag%'"
    )


def downgrade() -> None:
    op.execute("UPDATE aufzeichnungort SET variablen = replace(variablen, ',niederschlag', '')")
