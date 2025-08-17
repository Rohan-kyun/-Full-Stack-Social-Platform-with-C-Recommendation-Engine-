import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';

interface Message {
  message_id: number;
  message_text: string;
  sender_username: string;
  created_at: string;
  is_read: boolean;
  sender_profile: string;
}

interface Conversation {
  username: string;
  profile_picture: string;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}

const MessagingPage = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const { username: selectedUser } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await fetch('http://localhost:3000/conversations', {
          credentials: 'include'
        });
        const data = await res.json();
        setConversations(data.conversations);
      } catch (error) {
        console.error("Error fetching conversations:", error);
      }
    };

    const interval = setInterval(fetchConversations, 5000);
    fetchConversations();
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchMessages = async () => {
      if (!selectedUser) return;
      
      try {
        const res = await fetch(`http://localhost:3000/messages/${selectedUser}`, {
          credentials: 'include'
        });
        const data = await res.json();
        setMessages(data.messages);
        
        await fetch('http://localhost:3000/messages/mark-read', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender_username: selectedUser }),
          credentials: 'include'
        });
      } catch (error) {
        console.error("Error fetching messages:", error);
      } finally {
        setLoading(false);
      }
    };

    const interval = setInterval(fetchMessages, 3000);
    fetchMessages();
    
    return () => clearInterval(interval);
  }, [selectedUser]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    try {
      const res = await fetch('http://localhost:3000/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiver_username: selectedUser,
          message_text: newMessage
        }),
        credentials: 'include'
      });
      
      if (res.ok) {
        setNewMessage('');
        const newMsg = await res.json();
        setMessages(prev => [...prev, newMsg.message]);
        const convosRes = await fetch('http://localhost:3000/conversations', {
          credentials: 'include'
        });
        setConversations((await convosRes.json()).conversations);
      }
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800">
      <Navbar />
      <div className="flex h-[calc(100vh-4rem)]">
        <div className="w-1/3 border-r bg-white dark:bg-gray-700">
          <div className="p-4 border-b dark:border-gray-600">
            <h1 className="text-xl font-bold dark:text-gray-200">Messages</h1>
          </div>
          <div className="overflow-y-auto h-[calc(100vh-6rem)]">
            {conversations.map((convo) => (
              <Link
                key={convo.username}
                to={`/messages/${convo.username}`}
                className={`flex items-center p-4 border-b dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 ${
                  convo.unread_count > 0 ? 'bg-blue-50 dark:bg-blue-900' : ''
                }`}
              >
                <img
                  src={convo.profile_picture || '/default-avatar.png'}
                  className="w-12 h-12 rounded-full mr-4"
                  alt={convo.username}
                />
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <h2 className="font-semibold dark:text-gray-200">{convo.username}</h2>
                    <span className="text-sm text-gray-500 dark:text-gray-300">
                      {new Date(convo.last_message_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                    {convo.last_message}
                  </p>
                  {convo.unread_count > 0 && (
                    <span className="bg-mal-blue text-white rounded-full px-2 py-1 text-xs">
                      {convo.unread_count}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          {selectedUser ? (
            <>
              <div className="p-4 border-b bg-white dark:bg-gray-700 dark:border-gray-600">
                <h2 className="text-xl font-semibold dark:text-gray-200">{selectedUser}</h2>
              </div>
              <div className="flex-1 overflow-y-auto p-4 bg-gray-100 dark:bg-gray-800">
                {messages.map((message) => (
                  <div
                    key={message.message_id}
                    className={`flex ${message.sender_username === selectedUser ? 'justify-start' : 'justify-end'} mb-4`}
                  >
                    <div
                      className={`max-w-md p-3 rounded-lg ${
                        message.sender_username === selectedUser
                          ? 'bg-white dark:bg-gray-700'
                          : 'bg-mal-blue text-white'
                      }`}
                    >
                      <p className="dark:text-gray-200">{message.message_text}</p>
                      <p className="text-xs mt-1 opacity-70 dark:text-gray-300">
                        {new Date(message.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendMessage} className="p-4 border-t bg-white dark:bg-gray-700 dark:border-gray-600">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 p-2 border rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark"
                  >
                    Send
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-800">
              <p className="text-gray-500 dark:text-gray-300">Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagingPage;