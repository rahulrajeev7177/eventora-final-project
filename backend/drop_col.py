import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), 'db.sqlite3')
conn = sqlite3.connect(db_path)
cur = conn.cursor()

try:
    cur.execute("ALTER TABLE users_user DROP COLUMN is_approved;")
    print("Successfully dropped is_approved column.")
except Exception as e:
    print("Error dropping column:", e)
    try:
        cur.execute("ALTER TABLE users_user RENAME COLUMN is_approved TO _is_approved_deprecated;")
        print("Renamed instead.")
    except Exception as e2:
        print("Error renaming:", e2)

conn.commit()
conn.close()
