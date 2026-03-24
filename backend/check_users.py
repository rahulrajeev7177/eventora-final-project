import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), 'db.sqlite3')
conn = sqlite3.connect(db_path)
cur = conn.cursor()

try:
    cur.execute("SELECT username, role, is_active FROM users_user")
    users = cur.fetchall()
    print(f"Total Users: {len(users)}")
    for u in users:
        print(f"User: {u[0]}, Role: {u[1]}, Active: {u[2]}")
except Exception as e:
    print("Error:", e)

conn.close()
