
// Room.jsx - Updated to handle visibility
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import "./Room.css";

const Room = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const userName = searchParams.get("name") || "Anonymous";
  const navigate = useNavigate();

  // Enhanced state management
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [members, setMembers] = useState(0);
  const [membersList, setMembersList] = useState([]);
  const [roomInfo, setRoomInfo] = useState(null);
  const [adminName, setAdminName] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [error, setError] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [messageIdCounter, setMessageIdCounter] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(window.innerWidth <= 768);
  const [fileUpload, setFileUpload] = useState(null);
  const [messageReactions, setMessageReactions] = useState({});
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);
  const ws = useRef(null);
  const reconnectTimeout = useRef(null);

  const getToken = () => localStorage.getItem("token");

  // Enhanced scroll functionality
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Online/offline detection
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setError("");
    };
    const handleOffline = () => {
      setIsOnline(false);
      setError("You are offline. Please check your connection.");
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Responsive sidebar
  useEffect(() => {
    const handleResize = () => {
      setSidebarCollapsed(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Enhanced room info fetching with retry logic
  const fetchRoomInfo = useCallback(async (retryCount = 0) => {
    try {
      const token = getToken();
      if (!token) {
        setError("Authentication required");
        navigate("/login");
        return;
      }
      
      const res = await fetch(`http://127.0.0.1:8000/api/v1/rooms/${id}`, {
        headers: { 
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
      });
      
      if (res.ok) {
        const data = await res.json();
        setRoomInfo(data.room || data);
        const formattedMessages = (data.messages || []).map(msg => ({
          id: msg.id || `msg-${Date.now()}-${Math.random()}`,
          sender: msg.sender || msg.user_name || "Unknown",
          content: msg.content,
          timestamp: msg.timestamp || new Date().toISOString(),
          isSystem: false
        }));
        setMessages(formattedMessages);
        setMembers(data.members_count || data.current_members || 0);
        setAdminName(data.room?.admin_name || data.admin_name || "");
        setMembersList(data.room?.members || data.members || []);
      } else if (res.status === 404 && retryCount < 3) {
        setTimeout(() => fetchRoomInfo(retryCount + 1), 2000);
      } else {
        const errorData = await res.json();
        setError(errorData.detail || "Failed to fetch room info");
      }
    } catch (error) {
      console.error("Error fetching room info:", error);
      if (retryCount < 3) {
        setTimeout(() => fetchRoomInfo(retryCount + 1), 2000);
      } else {
        setError("Failed to connect to the room");
      }
    }
  }, [id, navigate]);

  // Initialize room info when component mounts
  useEffect(() => {
    fetchRoomInfo();
  }, [fetchRoomInfo]);

  // Enhanced WebSocket with reconnection and heartbeat
  useEffect(() => {
    let mounted = true;
    let heartbeatInterval;

    const connectWebSocket = () => {
      const token = getToken();
      if (!token) {
        setError("Authentication required");
        navigate("/login");
        return;
      }

      const wsUrl = `ws://127.0.0.1:8000/api/v1/room/${id}/ws?token=${encodeURIComponent(token)}&user=${encodeURIComponent(userName)}`;
      
      console.log("Connecting to WebSocket:", wsUrl);
      setConnectionStatus("Connecting...");
      
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log("WebSocket connected successfully");
        setConnectionStatus("Connected");
        setError("");
        
        // Start heartbeat
        heartbeatInterval = setInterval(() => {
          if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ type: "ping" }));
          }
        }, 25000);
      };

      ws.current.onclose = (event) => {
        console.log("WebSocket disconnected:", event.code, event.reason);
        setConnectionStatus("Disconnected");
        clearInterval(heartbeatInterval);
        
        if (mounted && event.code !== 1000) {
          setError("Connection lost. Reconnecting...");
          reconnectTimeout.current = setTimeout(connectWebSocket, 3000);
        }
      };

      ws.current.onerror = (error) => {
        console.error("WebSocket error:", error);
        setConnectionStatus("Error");
        setError("Connection error occurred");
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log("WebSocket message received:", data);
          
          handleWebSocketMessage(data);
        } catch (err) {
          console.error("WS parse error:", err);
        }
      };
    };

    const handleWebSocketMessage = (data) => {
      switch (data.type) {
        case "room_info":
          setRoomInfo(data.room || data);
          setMembers(data.members_count || data.current_members || 0);
          setMembersList(data.room?.members || data.members || []);
          setAdminName(data.room?.admin_name || data.admin_name || "");
          break;
          
        case "chat_message":
          const newMsg = {
            id: data.message?.id || `msg-${Date.now()}`,
            sender: data.message?.sender || data.user || "Unknown",
            content: data.message?.content || data.content,
            timestamp: data.message?.timestamp || data.timestamp || new Date().toISOString(),
            isSystem: false
          };
          setMessages((prev) => [...prev, newMsg]);
          
          if (newMsg.sender !== userName) {
            setUnreadCount(prev => prev + 1);
          }
          break;
          
        case "user_joined":
          setMembers(data.members_count || data.current_members || 0);
          setMembersList(data.members_list || data.members || []);
          addSystemMessage(`${data.user} joined the room`, data.timestamp);
          break;
          
        case "user_left":
          setMembers(data.members_count || data.current_members || 0);
          setMembersList(data.members_list || data.members || []);
          addSystemMessage(`${data.user} left the room`, data.timestamp);
          break;
          
        case "message_reaction":
          handleMessageReaction(data);
          break;
          
        case "file_uploaded":
          addSystemMessage(`${data.user} shared a file: ${data.filename}`, data.timestamp);
          break;
          
        case "user_typing":
          handleTypingIndicator(data);
          break;
          
        case "error":
          setError(data.message || "An error occurred");
          break;
          
        case "pong":
          break;
          
        default:
          console.log("Unknown message type:", data.type);
      }
    };

    const addSystemMessage = (content, timestamp) => {
      setMessages((prev) => [...prev, {
        id: `system-${Date.now()}`,
        sender: "System",
        content,
        timestamp: timestamp || new Date().toISOString(),
        isSystem: true
      }]);
    };

    connectWebSocket();

    return () => {
      mounted = false;
      clearInterval(heartbeatInterval);
      if (ws.current) {
        ws.current.close(1000, "Component unmounted");
      }
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
    };
  }, [id, userName, navigate]);

  // Enhanced typing indicators
  const handleTypingIndicator = useCallback((data) => {
    if (data.is_typing) {
      setTypingUsers(prev => {
        const newUsers = prev.filter(user => user !== data.user);
        return [...newUsers, data.user];
      });
    } else {
      setTypingUsers(prev => prev.filter(user => user !== data.user));
    }
  }, []);

  const handleTypingStart = useCallback(() => {
    if (!isTyping && ws.current?.readyState === WebSocket.OPEN) {
      setIsTyping(true);
      ws.current.send(JSON.stringify({
        type: "typing",
        is_typing: true
      }));
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      handleTypingStop();
    }, 3000);
  }, [isTyping]);

  const handleTypingStop = useCallback(() => {
    if (isTyping && ws.current?.readyState === WebSocket.OPEN) {
      setIsTyping(false);
      ws.current.send(JSON.stringify({
        type: "typing",
        is_typing: false
      }));
    }
  }, [isTyping]);

  // Enhanced message sending with file support
  const handleSendMessage = () => {
    if (!newMessage.trim() && !fileUpload) {
      return;
    }
    
    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
      setError("Not connected to the room");
      return;
    }

    const messageData = {
      type: "chat_message",
      content: newMessage.trim(),
      message_id: `client-${Date.now()}-${messageIdCounter}`
    };
    
    if (fileUpload) {
      messageData.file = {
        name: fileUpload.name,
        type: fileUpload.type,
        size: fileUpload.size
      };
    }
    
    console.log("Sending message:", messageData);
    ws.current.send(JSON.stringify(messageData));
    setNewMessage("");
    setFileUpload(null);
    handleTypingStop();
    setMessageIdCounter(prev => prev + 1);
  };

  // File handling
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB");
        return;
      }
      setFileUpload(file);
    }
  };

  const removeFile = () => {
    setFileUpload(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Message reactions
  const handleMessageReaction = useCallback((data) => {
    setMessageReactions(prev => ({
      ...prev,
      [data.message_id]: {
        ...prev[data.message_id],
        [data.reaction]: (prev[data.message_id]?.[data.reaction] || 0) + 1
      }
    }));
  }, []);

  const addReaction = (messageId, reaction) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: "message_reaction",
        message_id: messageId,
        reaction: reaction
      }));
    }
  };

  // Enhanced UI handlers
  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = (e) => {
    setNewMessage(e.target.value);
    if (e.target.value.trim()) {
      handleTypingStart();
    } else {
      handleTypingStop();
    }
  };

  const handleCopyRoomId = () => {
    navigator.clipboard.writeText(id);
    const copyBtn = document.querySelector('.copy-btn');
    if (copyBtn) {
      copyBtn.textContent = '✓ Copied';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
        copyBtn.classList.remove('copied');
      }, 2000);
    }
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const handleExitRoom = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.close(1000, "User exited room");
    }
    navigate("/dashboard");
  };

  // Enhanced utilities
  const getStatusColor = () => {
    if (!isOnline) return "#6b7280";
    switch (connectionStatus) {
      case "Connected": return "#10b981";
      case "Connecting...": return "#f59e0b";
      case "Disconnected": return "#ef4444";
      default: return "#6b7280";
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getInitials = (name) => {
    if (!name) return "??";
    return name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);
  };

  // Enhanced render functions
  const renderTypingIndicator = () => {
    if (typingUsers.length === 0) return null;
    
    return (
      <div className="typing-indicators">
        <div className="typing-text">
          {typingUsers.length === 1 
            ? `${typingUsers[0]} is typing...`
            : `${typingUsers.slice(0, 2).join(', ')}${typingUsers.length > 2 ? ` and ${typingUsers.length - 2} others` : ''} are typing...`
          }
        </div>
        <div className="typing-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    );
  };

  const renderMessage = (message) => {
    const isSent = message.sender === userName;
    const reactions = messageReactions[message.id] || {};
    
    return (
      <div key={message.id} className={`message ${isSent ? 'sent' : 'received'} ${message.isSystem ? 'system' : ''}`}>
        {!message.isSystem && !isSent && (
          <div className="message-sender">
            <span>{message.sender}</span>
            {message.sender === adminName && <span className="sender-admin-badge">Admin</span>}
          </div>
        )}
        <div className="message-content">
          {message.content}
        </div>
        <div className="message-time">
          {formatTime(message.timestamp)}
        </div>
        {Object.keys(reactions).length > 0 && (
          <div className="message-reactions">
            {Object.entries(reactions).map(([reaction, count]) => (
              <span key={reaction} className="reaction" onClick={() => addReaction(message.id, reaction)}>
                {reaction} <span className="reaction-count">{count}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderWelcomeMessage = () => {
    if (messages.length > 0) return null;
    
    return (
      <div className="welcome-message">
        <div className="welcome-content">
          <h3>Welcome to {roomInfo?.name || "the room"}! 👋</h3>
          <p>You've joined the conversation as <strong>{userName}</strong>. Start chatting with other members!</p>
          <div className="room-rules">
            <h4>Room Guidelines:</h4>
            <ul>
              <li>Be respectful to other members</li>
              <li>Keep conversations appropriate</li>
              <li>Share files responsibly</li>
              <li>Enjoy your chat!</li>
            </ul>
          </div>
        </div>
      </div>
    );
  };

  const renderFilePreview = () => {
    if (!fileUpload) return null;
    
    return (
      <div className="file-preview">
        <div className="file-info">
          <div className="file-name">{fileUpload.name}</div>
          <div className="file-size">{formatFileSize(fileUpload.size)}</div>
        </div>
        <button className="remove-file" onClick={removeFile}>×</button>
      </div>
    );
  };

  return (
    <div className={`room-container ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Sidebar Toggle */}
      <button className="sidebar-toggle" onClick={toggleSidebar}>
        {sidebarCollapsed ? '→' : '←'}
      </button>

      {/* Enhanced Sidebar */}
      <div className="room-sidebar">
        <div className="sidebar-header">
          <h2>Room Details</h2>
          <div className="room-status-indicator">
            <div className="status-dot" style={{ background: getStatusColor() }}></div>
            <span>{isOnline ? connectionStatus : 'Offline'}</span>
          </div>
        </div>

        <div className="room-details">
          <div className="detail-item">
            <label>Room ID:</label>
            <div className="room-id-container">
              <span className="room-id">{id}</span>
              <button className="copy-btn" onClick={handleCopyRoomId}>
                Copy
              </button>
            </div>
          </div>
          <div className="detail-item">
            <label>Room Type:</label>
            <span className={`room-type ${roomInfo?.type === 'temporary' ? 'temporary' : 'unlimited'}`}>
              {roomInfo?.type === 'temporary' ? 'Temporary' : 'Unlimited'}
            </span>
          </div>
          <div className="detail-item">
            <label>Visibility:</label>
            <span className={`visibility ${roomInfo?.visibility === 'public' ? 'public' : 'private'}`}>
              {roomInfo?.visibility === 'public' ? 'Public' : 'Private'}
            </span>
          </div>
          <div className="detail-item">
            <label>Members:</label>
            <span className="member-count">{members} online</span>
          </div>
          <div className="detail-item">
            <label>You:</label>
            <span className="user-name">{userName}</span>
          </div>
        </div>

        <div className="members-section">
          <h3>👥 Members ({membersList.length})</h3>
          <div className="members-list">
            {membersList.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#6c757d', padding: '1rem' }}>
                No members online
              </div>
            ) : (
              membersList.map((member, index) => (
                <div key={index} className="member-item">
                  <div className="member-name">
                    <div className="member-avatar">
                      {getInitials(member.name || member)}
                    </div>
                    {member.name || member}
                  </div>
                  <div className="member-badges">
                    {(member.name || member) === adminName && <span className="admin-badge">Admin</span>}
                    {(member.name || member) === userName && <span className="you-badge">You</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {renderTypingIndicator()}

        <div className="exit-section">
          <button className="exit-btn" onClick={handleExitRoom}>
            🚪 Exit Room
          </button>
        </div>
      </div>

      {/* Enhanced Chat Area */}
      <div className="room-chat">
        <div className="chat-header">
          <div className="chat-header-info">
            <h1>{roomInfo?.name || "Chat Room"}</h1>
            <div className="members-online">
              <span>{members} members online</span>
              {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </div>
          </div>
          <div className="chat-actions">
            <button className="chat-action-btn" title="Search messages">🔍</button>
            <button className="chat-action-btn" title="Room settings">⚙️</button>
            <button className="chat-action-btn" title="Notifications">🔔</button>
          </div>
        </div>

        <div className="chat-messages" onClick={() => setUnreadCount(0)}>
          {renderWelcomeMessage()}
          {messages.map(renderMessage)}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-container">
          {renderFilePreview()}
          <div className="chat-input">
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleFileSelect}
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
            />
            <button 
              className="file-upload-btn" 
              onClick={() => fileInputRef.current?.click()}
              title="Upload file"
              disabled={!isOnline || connectionStatus !== "Connected"}
            >
              📎
            </button>
            <input
              type="text"
              value={newMessage}
              onChange={handleInputChange}
              onKeyPress={handleKeyPress}
              placeholder={!isOnline || connectionStatus !== "Connected" ? "Connection issues..." : "Type your message..."}
              disabled={!isOnline || connectionStatus !== "Connected"}
            />
            <button 
              className="send-btn"
              onClick={handleSendMessage}
              disabled={(!newMessage.trim() && !fileUpload) || !isOnline || connectionStatus !== "Connected"}
            >
              Send
            </button>
          </div>
        </div>
      </div>

      {/* Enhanced Error Banner */}
      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button className="close-btn" onClick={() => setError("")}>×</button>
        </div>
      )}
    </div>
  );
};

export default Room;
