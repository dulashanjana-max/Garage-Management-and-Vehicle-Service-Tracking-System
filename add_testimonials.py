import mysql.connector

conn = mysql.connector.connect(
    host='localhost',
    user='root',
    password='heshan@1235phd',
    database='gvsts_db'
)

cursor = conn.cursor()

# Insert additional sample testimonials
testimonials_data = [
    (1, 5, "Excellent Service", "Outstanding work on my vehicle. The team was professional, courteous, and finished ahead of schedule. Highly recommended!"),
    (2, 5, "Best Garage in Town", "I've been taking my car here for 3 years. Always reliable, honest pricing, and fantastic customer service. Will never go elsewhere!"),
    (3, 4, "Very Professional", "Great experience with the collision repairs. The final result looks perfect and the communication was excellent throughout the process."),
    (1, 5, "Fantastic Detailing", "My car looks brand new after the detailing service! The attention to detail is remarkable. Worth every penny!"),
    (2, 5, "Quick & Efficient", "Got my oil change and tire rotation done in under an hour. Friendly staff and fair prices. Definitely coming back!"),
    (3, 5, "Trustworthy Mechanics", "Finally found a garage I can trust. No unnecessary repairs, honest assessment, and quality work. Thank you!"),
]

insert_query = """
INSERT INTO feedback (user_id, rating, title, message, status, is_public, is_deleted, created_at, updated_at)
VALUES (%s, %s, %s, %s, 'APPROVED', 1, 0, NOW(), NOW())
"""

cursor.executemany(insert_query, testimonials_data)
conn.commit()

print(f"✅ Added {cursor.rowcount} new testimonials!")

# Show all testimonials
cursor.execute("SELECT feedback_id, title, rating, status, is_public FROM feedback ORDER BY feedback_id")
rows = cursor.fetchall()

print(f"\n📊 TOTAL TESTIMONIALS: {len(rows)}\n")
print("-" * 70)
for r in rows:
    star = "⭐" * r[2]
    status_badge = "✅ PUBLIC" if r[4] == 1 else "🔒 PRIVATE"
    print(f"ID:{r[0]:2} | {r[1][:40]:<40} | {star:<5} | {status_badge}")
print("-" * 70)

cursor.close()
conn.close()
