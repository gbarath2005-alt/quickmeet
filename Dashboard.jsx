import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

const Dashboard = () => {
  const [roomName, setRoomName] = useState("");
  const [roomType, setRoomType] = useState("temporary");
  const [roomVisibility, setRoomVisibility] = useState("public");
  const [expiry, setExpiry] = useState("");
  const [roomId, setRoomId] = useState("");
  const [maxMembers, setMaxMembers] = useState("");
  const [joinName, setJoinName] = useState("");
  const [activeRooms, setActiveRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [userName, setUserName] = useState("");
  const navigate = useNavigate();

  // 🔐 Helper
  const getToken = () => localStorage.getItem("token");

  // Redirect if not logged in
  useEffect(() => {
    const token = getToken();
    const storedUserName = localStorage.getItem("user_name");
    
    if (!token) {
      navigate("/login");
    } else {
      setUserName(storedUserName || "User");
      fetchActiveRooms();
    }
  }, []);

  // ✅ Fetch active rooms
  const fetchActiveRooms = async () => {
    try {
      const token = getToken();
      if (!token) return;

      const res = await fetch("http://127.0.0.1:8000/api/v1/rooms", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (res.ok) {
        const data = await res.json();
        setActiveRooms(data);
      } else {
        console.error("Failed to fetch rooms:", res.status, res.statusText);
      }
    } catch (error) {
      console.error("Error fetching rooms:", error);
    }
  };

  // ✅ Create Room
  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    // Validation
    if (!roomName.trim()) {
      setError("Please enter a room name!");
      setLoading(false);
      return;
    }

    if (!maxMembers || isNaN(maxMembers) || maxMembers <= 0) {
      setError("Please enter a valid number of members!");
      setLoading(false);
      return;
    }

    // Validate expiry time for temporary rooms
    if (roomType === "temporary") {
      if (!expiry || isNaN(expiry) || expiry <= 0) {
        setError("Please enter a valid expiry time in minutes!");
        setLoading(false);
        return;
      }
      if (expiry > 10080) { // 7 days in minutes (7 * 24 * 60)
        setError("Expiry time cannot exceed 7 days (10080 minutes)!");
        setLoading(false);
        return;
      }
    }

    try {
      const token = getToken();
      if (!token) {
        setError("Authentication token not found");
        setLoading(false);
        return;
      }

      const bodyData = {
        name: roomName.trim(),
        type: roomType,
        max_members: Number(maxMembers),
        visibility: roomVisibility,
        ...(roomType === "temporary" ? { expiry_minutes: Number(expiry) } : {}),
      };

      console.log("Creating room with data:", bodyData);

      const res = await fetch("http://127.00.1:8000/api/v1/create-room", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bodyData),
      });

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (res.ok) {
        const data = await res.json();
        console.log("Room created successfully:", data);
        setSuccess(`Room "${roomName}" created successfully!`);
        
        // Open room in new tab
        window.open(
          `/room/${data.room_id}?name=${encodeURIComponent(data.user_name)}`,
          "_blank"
        );
        
        // Refresh active rooms list
        fetchActiveRooms();
        
        // Reset form
        setRoomName("");
        setMaxMembers("");
        setExpiry("");
        setRoomVisibility("public");
        setRoomType("temporary");
        
        // Auto-clear success message
        setTimeout(() => setSuccess(""), 3000);
      } else {
        // Better error handling
        try {
          const errorData = await res.json();
          console.error("Room creation error:", errorData);
          setError(errorData.detail || errorData.message || `Failed to create room. Status: ${res.status}`);
        } catch (parseError) {
          console.error("Error parsing error response:", parseError);
          setError(`Server error: ${res.status} ${res.statusText}`);
        }
      }
    } catch (error) {
      console.error("Network error creating room:", error);
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Join Room by ID (for private rooms)
  const handleJoinRoom = async () => {
    if (!joinName.trim()) {
      setError("Please enter your name!");
      return;
    }
    if (!roomId.trim()) {
      setError("Please enter a valid Room ID!");
      return;
    }

    try {
      const token = getToken();
      if (!token) {
        setError("Authentication token not found");
        return;
      }

      const res = await fetch(
        `http://127.0.0.1:8000/api/v1/join-room/${roomId.trim().toUpperCase()}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ user_name: joinName.trim() }),
        }
      );

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (res.ok) {
        const data = await res.json();
        setSuccess(`Joining room successfully!`);
        window.open(
          `/room/${roomId}?name=${encodeURIComponent(joinName)}`,
          "_blank"
        );
        setJoinName("");
        setRoomId("");
        
        // Auto-clear success message
        setTimeout(() => setSuccess(""), 3000);
      } else {
        const errorData = await res.json();
        setError(errorData.detail || "Failed to join room. Please check the Room ID.");
      }
    } catch (error) {
      console.error("Error joining room:", error);
      setError("Server error. Please try later.");
    }
  };

  // ✅ Direct Join Public Room
  const handleDirectJoinPublicRoom = async (roomId, roomName) => {
    const joinUserName = prompt("Enter your name to join:", userName);
    if (!joinUserName || !joinUserName.trim()) return;

    try {
      const token = getToken();
      if (!token) {
        setError("Authentication token not found");
        return;
      }

      const res = await fetch(
        `http://127.0.0.1:8000/api/v1/join-room/${roomId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ user_name: joinUserName.trim() }),
        }
      );

      if (res.ok) {
        setSuccess(`Joining "${roomName}" successfully!`);
        window.open(
          `/room/${roomId}?name=${encodeURIComponent(joinUserName)}`,
          "_blank"
        );
        
        // Auto-clear success message
        setTimeout(() => setSuccess(""), 3000);
      } else {
        const err = await res.json();
        setError(err.detail || "Failed to join room. The room might be full or expired.");
      }
    } catch (err) {
      console.error("Error joining public room:", err);
      setError("Server error while joining room.");
    }
  };

  // ✅ Navigate to About Page
  const handleNavigateToAbout = () => {
    navigate("/about");
  };

  // ✅ Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user_name");
    localStorage.removeItem("user_id");
    navigate("/login");
  };

  return (
    <div className="dashboard-container">
      {/* Topnav */}
      <nav className="topnav">
        <h1 className="logo">QuickMeet</h1>
        <ul className="nav-links">
          <li className="active">Dashboard</li>
          <li onClick={handleNavigateToAbout} style={{cursor: 'pointer'}}>About</li>
        </ul>
        <div className="user-info">
          <span>Welcome, {userName}</span>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      {/* Error/Success Messages */}
      {error && (
        <div className="error-banner">
          <p>{error}</p>
          <button onClick={() => setError("")} className="close-btn">
            ×
          </button>
        </div>
      )}

      {success && (
        <div className="success-banner">
          <p>{success}</p>
          <button onClick={() => setSuccess("")} className="close-btn">
            ×
          </button>
        </div>
      )}

      <div className="dashboard-content">
        {/* Create Room */}
        <div className="create-room">
          <h2>Create a Room</h2>
          <form onSubmit={handleCreateRoom}>
            <input
              type="text"
              placeholder="Enter room name"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              required
            />
            <input
              type="number"
              placeholder="Enter max members"
              value={maxMembers}
              onChange={(e) => setMaxMembers(e.target.value)}
              min="2"
              max="500"
              required
            />

            {/* Room Type Selection */}
            <div className="room-types">
              <label>
                <input
                  type="radio"
                  value="temporary"
                  checked={roomType === "temporary"}
                  onChange={(e) => setRoomType(e.target.value)}
                />
                <span>Temporary</span>
              </label>
              <label>
                <input
                  type="radio"
                  value="unlimited"
                  checked={roomType === "unlimited"}
                  onChange={(e) => setRoomType(e.target.value)}
                />
                <span>Unlimited</span>
              </label>
            </div>

            {/* Expiry Time Input (only for temporary rooms) */}
            {roomType === "temporary" && (
              <div className="expiry-input">
                <input
                  type="number"
                  placeholder="Enter expiry time in minutes (e.g., 60 for 1 hour)"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  min="1"
                  max="10080"
                  required
                />
                <small className="expiry-tip">
                  💡 Maximum 7 days (10080 minutes). Common values: 60 (1 hour), 1440 (1 day), 10080 (1 week)
                </small>
              </div>
            )}

            {/* Room Visibility Selection */}
            <div className="room-visibility">
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151' }}>
                Room Visibility:
              </label>
              <div className="visibility-options">
                <label className={roomVisibility === 'public' ? 'selected' : ''}>
                  <input
                    type="radio"
                    value="public"
                    checked={roomVisibility === "public"}
                    onChange={(e) => setRoomVisibility(e.target.value)}
                  />
                  <span>🌐 Public</span>
                </label>
                <label className={roomVisibility === 'private' ? 'selected' : ''}>
                  <input
                    type="radio"
                    value="private"
                    checked={roomVisibility === "private"}
                    onChange={(e) => setRoomVisibility(e.target.value)}
                  />
                  <span>🔒 Private</span>
                </label>
              </div>
              <small className="visibility-tip">
                {roomVisibility === 'public' 
                  ? 'Public rooms are visible to everyone - users can join directly from the list below' 
                  : 'Private rooms are hidden - users can only join with the Room ID'}
              </small>
            </div>

            <button 
              type="submit" 
              className={`btn-primary ${loading ? 'loading' : ''}`} 
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Room'}
            </button>
          </form>
        </div>

        {/* Join Room - Only for Private Rooms */}
        <div className="join-room">
          <h2>Join Private Room</h2>
          <input
            type="text"
            placeholder="Enter your name"
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Enter Room ID (for private rooms)"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value.toUpperCase())}
            style={{ textTransform: 'uppercase' }}
          />
          <button className="btn-primary" onClick={handleJoinRoom}>
            Join Private Room
          </button>
          
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
            <small style={{ color: '#64748b', fontSize: '0.85rem' }}>
              💡 <strong>Tip:</strong> For public rooms, simply click on the room name in the Active Rooms table below to join instantly!
            </small>
          </div>
        </div>
      </div>

      {/* Active Rooms - Public Rooms Only */}
      <div className="active-rooms">
        <h2>Active Public Rooms</h2>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Room Name</th>
                <th>Type</th>
                <th>Created</th>
                <th>Expires</th>
                <th>Members</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {activeRooms.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center", padding: '2rem' }}>
                    <div style={{ color: '#64748b', fontSize: '1.1rem' }}>
                      🏠 No active public rooms yet. Create one above to get started!
                    </div>
                  </td>
                </tr>
              ) : (
                activeRooms.map((room) => (
                  <tr 
                    key={room.room_id} 
                    className={room.members_count >= room.max_members ? 'room-full' : 'room-available'}
                  >
                    <td data-label="Room Name">
                      <strong>{room.name}</strong>
                      {room.members_count >= room.max_members && (
                        <div style={{ fontSize: '0.8rem', color: '#dc2626', marginTop: '0.2rem' }}>
                          🔒 Full
                        </div>
                      )}
                    </td>
                    <td data-label="Type">
                      <span className={`room-status ${room.type}`}>
                        {room.type === 'temporary' ? '⏳ Temporary' : '∞ Unlimited'}
                      </span>
                    </td>
                    <td data-label="Created">
                      {new Date(room.created_at).toLocaleDateString()}
                      <br />
                      <small style={{ color: '#64748b' }}>
                        {new Date(room.created_at).toLocaleTimeString()}
                      </small>
                    </td>
                    <td data-label="Expires">
                      {room.expires_at
                        ? new Date(room.expires_at).toLocaleString()
                        : "Never"}
                    </td>
                    <td data-label="Members">
                      <span className={`member-count ${room.members_count >= room.max_members ? 'full' : 'available'}`}>
                        {room.members_count} / {room.max_members}
                      </span>
                    </td>
                    <td data-label="Status">
                      {room.members_count >= room.max_members ? (
                        <span style={{ color: '#dc2626', fontWeight: '600' }}>Full</span>
                      ) : (
                        <span style={{ color: '#059669', fontWeight: '600' }}>Available</span>
                      )}
                    </td>
                    <td data-label="Action">
                      <button
                        className={`join-btn ${room.members_count >= room.max_members ? 'full' : 'available'}`}
                        onClick={() => handleDirectJoinPublicRoom(room.room_id, room.name)}
                        disabled={room.members_count >= room.max_members}
                        title={room.members_count >= room.max_members ? "Room is full" : `Join ${room.name}`}
                      >
                        {room.members_count >= room.max_members ? "Full" : "Join"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;