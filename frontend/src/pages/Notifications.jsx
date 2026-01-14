import { useState, useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { Link } from 'react-router-dom';
import { FiBell, FiCheck, FiTrash2, FiX } from 'react-icons/fi';
import './Notifications.css';

const Notifications = () => {
  const { notifications, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const [filter, setFilter] = useState('all');

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread') return !n.is_read;
    return true;
  });

  const handleMarkAsRead = async (id) => {
    await markAsRead(id);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this notification?')) {
      await deleteNotification(id);
    }
  };

  const getNotificationLink = (notification) => {
    if (notification.type === 'case_created' || notification.type === 'status_updated') {
      return `/cases/${notification.related_id}`;
    }
    return null;
  };

  return (
    <div className="notifications-page">
      <div className="page-header">
        {notifications.some(n => !n.is_read) && (
          <button onClick={markAllAsRead} className="btn-secondary">
            <FiCheck /> Mark All as Read
          </button>
        )}
      </div>

      <div className="filter-tabs">
        <button
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          All ({notifications.length})
        </button>
        <button
          className={filter === 'unread' ? 'active' : ''}
          onClick={() => setFilter('unread')}
        >
          Unread ({notifications.filter(n => !n.is_read).length})
        </button>
      </div>

      {filteredNotifications.length === 0 ? (
        <div className="no-notifications">
          <FiBell size={48} />
          <p>No notifications</p>
        </div>
      ) : (
        <div className="notifications-list">
          {filteredNotifications.map((notification) => {
            const link = getNotificationLink(notification);
            const NotificationContent = (
              <div className={`notification-item ${!notification.is_read ? 'unread' : ''}`}>
                <div className="notification-content">
                  <h3>{notification.title}</h3>
                  <p>{notification.message}</p>
                  <span className="notification-date">
                    {new Date(notification.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="notification-actions">
                  {!notification.is_read && (
                    <button
                      onClick={() => handleMarkAsRead(notification.id)}
                      className="btn-icon"
                      title="Mark as read"
                    >
                      <FiCheck />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(notification.id)}
                    className="btn-icon delete"
                    title="Delete"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            );

            return link ? (
              <Link key={notification.id} to={link} className="notification-link">
                {NotificationContent}
              </Link>
            ) : (
              <div key={notification.id}>{NotificationContent}</div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;

