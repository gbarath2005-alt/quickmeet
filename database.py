from pymongo import MongoClient, ASCENDING, DESCENDING, errors

client = MongoClient("mongodb://localhost:27017")
db = client["quickmeet_db"]

# Collections
users_collection = db["users"]
rooms_collection = db["rooms"]
messages_collection = db["messages"]

def ensure_index(collection, keys, name=None, unique=False, expireAfterSeconds=None):
    """Helper to create index only if it doesn't exist (avoids duplicate errors)."""
    indexes = list(collection.list_indexes())
    for idx in indexes:
        if list(idx["key"].items()) == keys:
            # Index already exists
            return
    collection.create_index(
        keys,
        name=name,
        unique=unique,
        expireAfterSeconds=expireAfterSeconds,
    )

def init_db():
    try:
        # Unique index for room_id
        ensure_index(rooms_collection, [("room_id", ASCENDING)], name="room_id_unique", unique=True)

        # TTL index for temporary rooms (auto-delete after expiry)
        ensure_index(rooms_collection, [("expires_at", ASCENDING)], name="room_expiry_ttl", expireAfterSeconds=0)

        # Index for messages by room_id and timestamp
        ensure_index(messages_collection, [("room_id", ASCENDING), ("timestamp", DESCENDING)], name="messages_room_timestamp")

        # Unique index for user emails
        ensure_index(users_collection, [("email", ASCENDING)], name="email_unique", unique=True)

        print("✅ MongoDB Connected and Indexes Configured Successfully!")

    except errors.OperationFailure as e:
        print(f"❌ MongoDB Index Error: {e}")
    except Exception as e:
        print(f"❌ Unexpected error: {e}")