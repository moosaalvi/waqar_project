import React from 'react';
import { Bell, MessageCircle, UserPlus, DollarSign } from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import * as api from '../../api/api';
import { getSocket } from '../../lib/socket';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth()
  const [notifications, setNotifications] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'message':
        return <MessageCircle size={16} className="text-primary-600" />;
      case 'connection':
        return <UserPlus size={16} className="text-secondary-600" />;
      case 'investment':
        return <DollarSign size={16} className="text-accent-600" />;
      default:
        return <Bell size={16} className="text-gray-600" />;
    }
  };

  React.useEffect(() => {
    const load = async () => {
      if (!user) return setLoading(false)
      try {
        console.log('[NotificationsPage] loading notifications for user:', user.id)
        setError(null)
        const notifs: any = await api.notifications.list(user.id)
        console.log('[NotificationsPage] received notifications:', notifs)
        setNotifications(notifs)
      } catch (err: any) {
        console.error('[NotificationsPage] failed to load notifications', err)
        setError(err.message || 'Failed to load notifications')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user])

  React.useEffect(() => {
    const socket = getSocket()
    if (!socket || !user) return
    const handler = (notif: any) => {
      try {
        if (notif.userId === user.id) {
          setNotifications(prev => [notif, ...prev])
        }
      } catch (e) { console.error(e) }
    }
    socket.on('notification:new', handler)
    return () => { socket.off('notification:new', handler) }
  }, [user])

  if (loading) return <div className="text-center py-12">Loading...</div>

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-600">Stay updated with your network activity</p>
        </div>
        
        <Button variant="outline" size="sm" onClick={async () => {
          // Mark all as read locally for now
          if (!notifications.some(n => !n.read)) return;
          try {
            await Promise.all(notifications.filter(n => !n.read).map(n => api.notifications.markRead(n.id).catch(() => {})));
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
          } catch (err) {
            console.error('[NotificationsPage] failed to mark read', err)
          }
        }}>
          Mark all as read
        </Button>
      </div>
      
      {error && (
        <div className="mt-4">
          <Card className="bg-red-50">
            <CardBody>
              <div className="flex items-center justify-between">
                <div className="text-red-700">{error}</div>
                <Button size="sm" onClick={() => { setLoading(true); setError(null); (async () => { try { const notifs: any = await api.notifications.list(user!.id); setNotifications(notifs) } catch (e: any) { setError(e.message || 'Failed to load notifications') } finally { setLoading(false) } })() }}>Retry</Button>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      <div className="space-y-4">
        {notifications.length === 0 ? (
          <Card className="text-center p-6">
            <CardBody>
              <p className="text-gray-600">You have no notifications yet.</p>
            </CardBody>
          </Card>
        ) : (
          notifications.map(notification => (
            <Card
              key={notification.id}
              className={`transition-colors duration-200 ${
                !notification.read ? 'bg-primary-50' : ''
              }`}
            >
              <CardBody className="flex items-start p-4">
                <Avatar
                  src={notification.avatar || 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg'}
                  alt={notification.title}
                  size="md"
                  className="flex-shrink-0 mr-4"
                />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">
                      {notification.title}
                    </span>
                    {!notification.read && (
                      <Badge variant="primary" size="sm" rounded>New</Badge>
                    )}
                  </div>
                  
                  <p className="text-gray-600 mt-1">
                    {notification.content}
                  </p>
                  
                  <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
                    {getNotificationIcon(notification.type)}
                    <span>{new Date(notification.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};