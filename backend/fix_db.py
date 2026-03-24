import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), 'db.sqlite3')
conn = sqlite3.connect(db_path)
cur = conn.cursor()

try:
    cur.execute("ALTER TABLE users_user ADD COLUMN department varchar(100);")
    print("Added department column")
except Exception as e:
    print("department:", e)

try:
    cur.execute("ALTER TABLE users_user ADD COLUMN major varchar(100);")
    print("Added major column")
except Exception as e:
    print("major:", e)

# Also delete 0004 from django_migrations if it exists
cur.execute("DELETE FROM django_migrations WHERE app='users' AND name='0004_user_is_approved_alter_user_department'")
print("Deleted 0004 from django_migrations (if existed):", cur.rowcount)

# Drop student_management from django_migrations
cur.execute("DELETE FROM django_migrations WHERE app='student_management'")
print("Deleted student_management migrations from django_migrations (if existed):", cur.rowcount)

conn.commit()
conn.close()
