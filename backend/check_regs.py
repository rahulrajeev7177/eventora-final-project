import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), 'db.sqlite3')
conn = sqlite3.connect(db_path)
cur = conn.cursor()

try:
    cur.execute("SELECT student_id, event_id FROM events_eventregistration")
    rows = cur.fetchall()
    print("Registrations:", rows)
except Exception as e:
    print("Error:", e)

conn.close()
