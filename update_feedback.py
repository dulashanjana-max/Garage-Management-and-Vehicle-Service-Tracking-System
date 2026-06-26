import mysql.connector

conn = mysql.connector.connect(
    host='localhost',
    user='root',
    password='heshan@1235phd',
    database='gvsts_db'
)

cursor = conn.cursor()

# Update all feedback to APPROVED and PUBLIC
cursor.execute("UPDATE feedback SET status='APPROVED', is_public=1 WHERE is_deleted=0")
rows_updated = cursor.rowcount
conn.commit()

# Verify the update
cursor.execute("SELECT feedback_id, title, rating, status, is_public FROM feedback")
rows = cursor.fetchall()

print("✅ UPDATE COMPLETE!")
print(f"Rows updated: {rows_updated}\n")
print("UPDATED FEEDBACK RECORDS:")
print("-" * 60)
for r in rows:
    status_emoji = "✅" if r[3] == "APPROVED" else "⏳"
    public_emoji = "🌍" if r[4] == 1 else "🔒"
    print(f"{status_emoji} ID:{r[0]} | {r[1][:25]:<25} | Rating:{r[2]} | Status:{r[3]} | Public:{public_emoji}")

cursor.close()
conn.close()
