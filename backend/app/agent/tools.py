import json
import sqlglot
import sqlglot.expressions as exp
from langchain.tools import tool
from sqlalchemy import inspect, text

from app.config import ALLOWED_TABLES
from app.db.session import engine

if isinstance(ALLOWED_TABLES, str):
    ALLOWED_TABLES = ALLOWED_TABLES.split(",") if ALLOWED_TABLES else []
elif not ALLOWED_TABLES:
    ALLOWED_TABLES = []

from functools import lru_cache
@lru_cache
def schema_text() -> str:
    inspector = inspect(engine)
    return "\n".join(
        f"{t}({', '.join(f'{c['name']} {c['type']}' for c in inspector.get_columns(t))})"
        for t in inspector.get_table_names() if t in ALLOWED_TABLES
    )


def serialize_result(data):
    return json.dumps(data, default=str)


@tool
def list_tables() -> str:
    """List the available allowed tables in the database."""

    inspector = inspect(engine)

    allowed_lower = {t.lower() for t in ALLOWED_TABLES}

    tables = [
        t for t in inspector.get_table_names()
        if t.lower() in allowed_lower
    ]

    return serialize_result(tables)


@tool
def get_tables_schema(table_name: str) -> str:
    """Get column names and data types of an allowed table."""

    allowed = {t.lower(): t for t in ALLOWED_TABLES}

    if table_name.lower() not in allowed:
        return serialize_result({"error": "Table not allowed."})

    table_name = allowed[table_name.lower()]

    inspector = inspect(engine)
    columns = inspector.get_columns(table_name)

    schema = [
        {
            "name": column["name"],
            "type": str(column["type"]),
            "nullable": column["nullable"]
        }
        for column in columns
    ]

    return serialize_result(schema)


@tool
def get_sample_rows(table_name: str, limit: int = 3) -> str:
    """Fetch sample rows from an allowed table."""

    allowed = {t.lower(): t for t in ALLOWED_TABLES}

    if table_name.lower() not in allowed:
        return serialize_result({"error": "Table not allowed."})

    table_name = allowed[table_name.lower()]
    safe_limit = min(max(1, limit), 10)

    preparer = engine.dialect.identifier_preparer
    safe_table = preparer.quote(table_name)

    with engine.connect() as connection:
        result = connection.execute(
            text(f"SELECT * FROM {safe_table} LIMIT :lim"),
            {"lim": safe_limit}
        )

        rows = [dict(row) for row in result.mappings().all()]

    return serialize_result(rows)


@tool
def execute_query(query: str) -> str:
    """Execute a validated read-only SELECT query."""
    is_valid, msg = validate_query(query)
    if not is_valid:
        return serialize_result({"error": msg})
    try:
        with engine.connect() as connection:
            result = connection.execute(text(query.strip().rstrip(";")))
            rows = [dict(r) for r in result.mappings().fetchmany(101)]
        return serialize_result({"rows": rows[:100], "truncated": len(rows) > 100})
    except Exception as e:
        return serialize_result({"error": str(e)[:500]})


def validate_query(query: str) -> tuple[bool, str]:
    """Used by the `sql_guardrail` node to verify read-only SELECT and allowed tables."""
    cleaned = query.strip().rstrip(";")
    try:
        statements = sqlglot.parse(cleaned, read=engine.dialect.name)
    except Exception as e:
        return False, f"SQL syntax error: {e}"

    if len(statements) != 1 or statements[0] is None:
        return False, "Exactly one SQL statement is allowed."

    parsed = statements[0]

    # Block any INSERT, UPDATE, DELETE, DROP, ALTER, or write-CTEs
    forbidden = (exp.Insert, exp.Update, exp.Delete, exp.Drop, exp.Alter, exp.Create)
    if isinstance(parsed, forbidden) or parsed.find(*forbidden):
        return False, "Security Error: Only read-only SELECT queries are allowed."

    # Verify every table in FROM, JOIN, or subqueries is allowed
    allowed_lower = {t.lower() for t in ALLOWED_TABLES}
    tables_used = {t.name.lower() for t in parsed.find_all(exp.Table) if t.name}
    unauthorized = tables_used - allowed_lower
    if unauthorized:
        return False, f"Security Error: Unauthorized tables referenced: {unauthorized}"

    return True, "OK"


DB_TOOLS = [
    list_tables,
    get_tables_schema,
    get_sample_rows,
    execute_query
]

