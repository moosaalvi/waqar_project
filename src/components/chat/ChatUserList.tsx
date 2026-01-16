import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle } from 'lucide-react';
import { ChatConversation } from '../../types';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { useAuth } from '../../context/AuthContext';

interface ConversationItemProps {
  conversation: ChatConversation;
  currentUserId: string;
  activeUserId?: string;
  onSelectUser: (userId: string) => void;
}

const ConversationItem: React.FC<ConversationItemProps> = ({ 
  conversation, 
  currentUserId, 
  activeUserId, 
  onSelectUser 
}) => {
  const [otherUser, setOtherUser] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  
  React.useEffect(() => {
    const loadUser = async () => {
      const otherParticipantId = conversation.participants.find(id => id !== currentUserId);
      if (!otherParticipantId) return;
      
      try {
        const userData = await (await import('../../api/api')).users.get(otherParticipantId);
        setOtherUser(userData);
      } catch (error) {
        console.error('Error loading user:', error);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, [conversation.participants, currentUserId]);
  
  if (loading || !otherUser) return null;
  
  const lastMessage = conversation.lastMessage;
  const isActive = activeUserId === otherUser.id;
  
  return (
    <div
      className={`px-4 py-3 flex cursor-pointer transition-colors duration-200 ${
        isActive
          ? 'bg-primary-50 border-l-4 border-primary-600'
          : 'hover:bg-gray-50 border-l-4 border-transparent'
      }`}
      onClick={() => onSelectUser(otherUser.id)}
    >
      <Avatar
        src={otherUser.avatarUrl}
        alt={otherUser.name}
        size="md"
        status={otherUser.isOnline ? 'online' : 'offline'}
        className="mr-3 flex-shrink-0"
      />
      
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline">
          <h3 className="text-sm font-medium text-gray-900 truncate">{otherUser.name}</h3>
          {lastMessage && (
            <span className="text-xs text-gray-500">
              {formatDistanceToNow(new Date(lastMessage.timestamp), { addSuffix: false })}
            </span>
          )}
        </div>
        
        <div className="flex justify-between items-center mt-1">
          {lastMessage && (
            <p className="text-xs text-gray-600 truncate">
              {lastMessage.senderId === currentUserId ? 'You: ' : ''}
              {lastMessage.content}
            </p>
          )}
          
          {lastMessage && !lastMessage.isRead && lastMessage.senderId !== currentUserId && (
            <Badge variant="primary" size="sm" rounded>New</Badge>
          )}
        </div>
      </div>
    </div>
  );
};

export const ChatUserList: React.FC<ChatUserListProps> = ({ conversations }) => {
  const navigate = useNavigate();
  const { userId: activeUserId } = useParams<{ userId: string }>();
  const { user: currentUser } = useAuth();
  
  if (!currentUser) return null;
  
  const handleSelectUser = (userId: string) => {
    navigate(`/chat/${userId}`);
  };

  return (
    <div className="bg-white border-r border-gray-200 w-full md:w-64 overflow-y-auto">
      <div className="py-4">
        <h2 className="px-4 text-lg font-semibold text-gray-800 mb-4">Messages</h2>
        
        <div className="space-y-1">
          {conversations.length > 0 ? (
            conversations.map(conversation => {
              // Get the other participant (not the current user)
              const otherParticipantId = conversation.participants.find(id => id !== currentUser.id);
              if (!otherParticipantId) return null;
              
              const otherUser = findUserById(otherParticipantId);
              if (!otherUser) return null;
              
              const lastMessage = conversation.lastMessage;
              const isActive = activeUserId === otherParticipantId;
              
              return (
                <div
                  key={conversation.id}
                  className={`px-4 py-3 flex cursor-pointer transition-colors duration-200 ${
                    isActive
                      ? 'bg-primary-50 border-l-4 border-primary-600'
                      : 'hover:bg-gray-50 border-l-4 border-transparent'
                  }`}
                  onClick={() => handleSelectUser(otherUser.id)}
                >
                  <Avatar
                    src={otherUser.avatarUrl}
                    alt={otherUser.name}
                    size="md"
                    status={otherUser.isOnline ? 'online' : 'offline'}
                    className="mr-3 flex-shrink-0"
                  />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <h3 className="text-sm font-medium text-gray-900 truncate">
                        {otherUser.name}
                      </h3>
                      
                      {lastMessage && (
                        <span className="text-xs text-gray-500">
                          {formatDistanceToNow(new Date(lastMessage.timestamp), { addSuffix: false })}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex justify-between items-center mt-1">
                      {lastMessage && (
                        <p className="text-xs text-gray-600 truncate">
                          {lastMessage.senderId === currentUser.id ? 'You: ' : ''}
                          {lastMessage.content}
                        </p>
                      )}
                      
                      {lastMessage && !lastMessage.isRead && lastMessage.senderId !== currentUser.id && (
                        <Badge variant="primary" size="sm" rounded>New</Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-gray-500">No conversations yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};